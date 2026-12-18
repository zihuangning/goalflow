package httpapi

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"github.com/zihuangning/goalflow/server/internal/identity/app"
	"github.com/zihuangning/goalflow/server/internal/identity/auth"
	"github.com/zihuangning/goalflow/server/internal/identity/login"
	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/zihuangning/goalflow/server/internal/platform/validation"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
	"github.com/go-chi/chi/v5"
)

// API mounts login and session routes. GoalFlow state sync stays on its own router.
type API struct {
	Auth    *auth.Service
	Login   *login.Service
	Members *app.Service
	DevAuth bool
}

func (a *API) Routes(r chi.Router) {
	r.Route("/api/v1/auth", func(r chi.Router) {
		r.Post("/phone/send-code", a.sendCode)
		r.Post("/phone/login", a.phoneLogin)
		r.Post("/wechat", a.wechat)
		r.Post("/refresh", a.refresh)
		r.Post("/logout", a.logout)
		if a.DevAuth {
			r.Post("/dev", a.dev)
		}
		r.Group(func(r chi.Router) {
			r.Use(a.Auth.Middleware)
			r.Get("/me", a.me)
		})
	})
}

func readMap(r *http.Request) (map[string]interface{}, error) {
	raw, err := io.ReadAll(io.LimitReader(r.Body, 64<<10))
	if err != nil {
		return nil, httpx.Fail(httpx.Validation, "读取请求体失败")
	}
	if len(strings.TrimSpace(string(raw))) == 0 {
		return map[string]interface{}{}, nil
	}
	var body map[string]interface{}
	if err := json.Unmarshal(raw, &body); err != nil {
		return nil, httpx.Fail(httpx.Validation, "JSON 无效")
	}
	return body, nil
}

func (a *API) writeSession(w http.ResponseWriter, r *http.Request, m *domain.MemberAccount) {
	pair, err := a.Auth.IssuePair(r.Context(), m.ID)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	httpx.WriteOK(w, domain.AuthSession{
		AccessToken: pair.AccessToken, RefreshToken: pair.RefreshToken,
		ExpiresIn: pair.ExpiresIn, MemberID: m.ID, Tier: m.Tier,
	})
}

func (a *API) sendCode(w http.ResponseWriter, r *http.Request) {
	body, err := readMap(r)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	phone, _ := body["phone"].(string)
	expiresIn, debugCode, smsDelivered, err := a.Login.SendPhoneCode(r.Context(), phone)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	resp := map[string]interface{}{"ok": true, "expiresIn": expiresIn, "smsDelivered": smsDelivered}
	if debugCode != "" {
		resp["debugCode"] = debugCode
	}
	httpx.WriteOK(w, resp)
}

func (a *API) phoneLogin(w http.ResponseWriter, r *http.Request) {
	body, err := readMap(r)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	phone, _ := body["phone"].(string)
	code, _ := body["code"].(string)
	m, err := a.Login.ResolvePhone(r.Context(), phone, code)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	a.writeSession(w, r, m)
}

func (a *API) wechat(w http.ResponseWriter, r *http.Request) {
	body, err := readMap(r)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	code, _ := body["code"].(string)
	m, err := a.Login.ResolveWeChat(r.Context(), code)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	a.writeSession(w, r, m)
}

func (a *API) refresh(w http.ResponseWriter, r *http.Request) {
	body, err := readMap(r)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	rt, _ := body["refreshToken"].(string)
	if err := validation.String(rt, "refreshToken", 16, 128); err != nil {
		httpx.WriteErr(w, httpx.Fail(httpx.Validation, err.Error()))
		return
	}
	pair, err := a.Auth.Refresh(r.Context(), rt)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	memberID, _, err := a.Auth.Parse(r.Context(), pair.AccessToken)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	tier := domain.TierFree
	if a.Members != nil {
		acc, err := a.Members.GetMember(r.Context(), memberID)
		if err != nil {
			httpx.WriteErr(w, err)
			return
		}
		if acc != nil {
			if !acc.IsActive() {
				httpx.WriteErr(w, httpx.Fail(httpx.AccountFrozen, "账号已冻结"))
				return
			}
			tier = acc.Tier
		}
	}
	httpx.WriteOK(w, domain.AuthSession{
		AccessToken: pair.AccessToken, RefreshToken: pair.RefreshToken,
		ExpiresIn: pair.ExpiresIn, MemberID: memberID, Tier: tier,
	})
}

func (a *API) logout(w http.ResponseWriter, r *http.Request) {
	body, err := readMap(r)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	rt, _ := body["refreshToken"].(string)
	access := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	if err := a.Auth.Logout(r.Context(), strings.TrimSpace(access), rt); err != nil {
		httpx.WriteErr(w, err)
		return
	}
	httpx.WriteOK(w, map[string]bool{"ok": true})
}

func (a *API) dev(w http.ResponseWriter, r *http.Request) {
	if !a.DevAuth {
		httpx.WriteErr(w, httpx.Fail(httpx.Forbidden, "dev 登录未开启"))
		return
	}
	body, err := readMap(r)
	if err != nil {
		httpx.WriteErr(w, err)
		return
	}
	memberID, _ := body["memberId"].(string)
	memberID = strings.TrimSpace(memberID)
	if memberID == "" {
		memberID = "dev-member"
	}
	if err := validation.ID(memberID, "memberId"); err != nil {
		httpx.WriteErr(w, httpx.Fail(httpx.Validation, err.Error()))
		return
	}
	if err := a.Auth.EnsureDevMember(r.Context(), memberID, domain.TierPlus); err != nil {
		httpx.WriteErr(w, err)
		return
	}
	a.writeSession(w, r, &domain.MemberAccount{ID: memberID, Status: domain.MemberActive, Tier: domain.TierPlus})
}

func (a *API) me(w http.ResponseWriter, r *http.Request) {
	memberID, _ := r.Context().Value(httpx.CtxMemberID).(string)
	var acc *domain.MemberAccount
	if a.Members != nil {
		m, err := a.Members.GetMember(r.Context(), memberID)
		if err != nil {
			httpx.WriteErr(w, err)
			return
		}
		acc = m
	}
	httpx.WriteOK(w, map[string]interface{}{"memberId": memberID, "member": acc})
}
