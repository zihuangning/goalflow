package security

import (
	"context"
	"net"
	"net/http"
	"slices"
	"time"

	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
	"github.com/go-chi/chi/v5"
)

type Limits struct {
	IPPerMin       int
	MemberPerMin   int
	EndpointPerMin int
	Window         time.Duration
	Abuse404Limit  int64
	AbuseDeepLimit int64
	BanDuration    time.Duration
	DisableAutoBan bool // ponytail: local E2E — rate-limit without 15m IP ban
	QuotaAdvice    int
	QuotaDailyCard int
	QuotaReport    int
}

func DefaultLimits() Limits {
	return Limits{
		IPPerMin:       120,
		MemberPerMin:   60,
		EndpointPerMin: 30,
		Window:         time.Minute,
		Abuse404Limit:  30,
		AbuseDeepLimit: 10,
		BanDuration:    15 * time.Minute,
		QuotaAdvice:    20,
		QuotaDailyCard: 60,
		QuotaReport:    10,
	}
}

// LocalDevLimits relaxes throttles for APP_ENV=local (Playwright / e2e monkey).
func LocalDevLimits() Limits {
	return Limits{
		IPPerMin:       6000,
		MemberPerMin:   3000,
		EndpointPerMin: 3000,
		Window:         time.Minute,
		Abuse404Limit:  100_000,
		AbuseDeepLimit: 100_000,
		BanDuration:    15 * time.Minute,
		DisableAutoBan: true,
		QuotaAdvice:    20,
		QuotaDailyCard: 60,
		QuotaReport:    10,
	}
}

type Guard struct {
	Store  Store
	Limits Limits
}

func ClientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func RouteKey(r *http.Request) string {
	pattern := r.URL.Path
	if rc := chi.RouteContext(r.Context()); rc != nil && rc.RoutePattern() != "" {
		pattern = rc.RoutePattern()
	} else if pattern == "" {
		pattern = "<unmatched>"
	}
	if len(pattern) > 256 {
		pattern = pattern[:256]
	}
	return r.Method + ":" + pattern
}

func (g *Guard) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ip := ClientIP(r)
		ctx := r.Context()
		if banned, err := g.Store.IsBanned(ctx, "ip", ip); err != nil {
			httpx.WriteErr(w, err)
			return
		} else if banned {
			httpx.WriteErr(w, httpx.Fail(httpx.Banned, "访问暂时受限"))
			return
		}
		ok, err := g.Store.AllowRate(ctx, "ip", ip, g.Limits.IPPerMin, g.Limits.Window)
		if err != nil {
			httpx.WriteErr(w, err)
			return
		}
		if !ok {
			httpx.WriteErr(w, httpx.Fail(httpx.RateLimited, "请求过于频繁"))
			return
		}
		ep := ip + ":" + RouteKey(r)
		ok, err = g.Store.AllowRate(ctx, "ep", ep, g.Limits.EndpointPerMin, g.Limits.Window)
		if err != nil {
			httpx.WriteErr(w, err)
			return
		}
		if !ok {
			if !g.Limits.DisableAutoBan {
				_ = g.Store.Ban(ctx, "ip", ip, time.Now().Add(g.Limits.BanDuration))
			}
			httpx.WriteErr(w, httpx.Fail(httpx.RateLimited, "接口请求过于频繁"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (g *Guard) MemberRateMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		memberID, err := httpx.MemberID(r.Context())
		if err != nil || memberID == "" {
			next.ServeHTTP(w, r)
			return
		}
		if banned, err := g.Store.IsBanned(r.Context(), "member", memberID); err != nil {
			httpx.WriteErr(w, err)
			return
		} else if banned {
			httpx.WriteErr(w, httpx.Fail(httpx.Banned, "访问暂时受限"))
			return
		}
		ok, err := g.Store.AllowRate(r.Context(), "member", memberID, g.Limits.MemberPerMin, g.Limits.Window)
		if err != nil {
			httpx.WriteErr(w, err)
			return
		}
		if !ok {
			httpx.WriteErr(w, httpx.Fail(httpx.RateLimited, "账号请求过于频繁"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (g *Guard) RequireEntitlement(ctx context.Context, memberID string, e domain.Entitlement) error {
	m, err := g.Store.GetMember(ctx, memberID)
	if err != nil {
		return err
	}
	if m == nil {
		if slices.Contains(domain.DefaultEntitlements(domain.TierFree), e) {
			return nil
		}
		return httpx.Fail(httpx.Forbidden, "无权访问该资源")
	}
	if !m.HasEntitlement(e) {
		return httpx.Fail(httpx.Forbidden, "无权访问该资源")
	}
	return nil
}

func (g *Guard) ConsumeQuota(ctx context.Context, memberID, action string) error {
	limit := 0
	switch action {
	case "advice":
		limit = g.Limits.QuotaAdvice
	case "daily_card":
		limit = g.Limits.QuotaDailyCard
	case "report":
		limit = g.Limits.QuotaReport
	default:
		return httpx.Fail(httpx.Internal, "未知配额动作")
	}
	ok, err := g.Store.ConsumeQuota(ctx, memberID, action, limit)
	if err != nil {
		return err
	}
	if !ok {
		return httpx.Fail(httpx.QuotaExceeded, "今日调用额度已用尽")
	}
	return nil
}

func (g *Guard) NoteDeepPage(ctx context.Context, ip, memberID string) {
	if g.Limits.DisableAutoBan {
		return
	}
	n, err := g.Store.IncrAbuse(ctx, "ip", ip, "deep_page", time.Hour)
	if err == nil && n >= g.Limits.AbuseDeepLimit {
		_ = g.Store.Ban(ctx, "ip", ip, time.Now().Add(g.Limits.BanDuration))
	}
	if memberID != "" {
		n, err = g.Store.IncrAbuse(ctx, "member", memberID, "deep_page", time.Hour)
		if err == nil && n >= g.Limits.AbuseDeepLimit {
			_ = g.Store.Ban(ctx, "member", memberID, time.Now().Add(g.Limits.BanDuration))
		}
	}
}

func (g *Guard) NoteNotFound(ctx context.Context, ip, memberID string) {
	if g.Limits.DisableAutoBan {
		return
	}
	n, err := g.Store.IncrAbuse(ctx, "ip", ip, "404", time.Hour)
	if err == nil && n >= g.Limits.Abuse404Limit {
		_ = g.Store.Ban(ctx, "ip", ip, time.Now().Add(g.Limits.BanDuration))
	}
	if memberID != "" {
		n, err = g.Store.IncrAbuse(ctx, "member", memberID, "404", time.Hour)
		if err == nil && n >= g.Limits.Abuse404Limit {
			_ = g.Store.Ban(ctx, "member", memberID, time.Now().Add(g.Limits.BanDuration))
		}
	}
}
