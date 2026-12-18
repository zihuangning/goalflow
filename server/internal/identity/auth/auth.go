package auth

import (
	"context"
	"net/http"
	"strings"
	"time"

	redisdb "github.com/zihuangning/goalflow/server/internal/infra/redis"
	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/zihuangning/goalflow/server/internal/platform/validation"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type Claims struct {
	MemberID string `json:"memberId"`
	jwt.RegisteredClaims
}

type Options struct {
	Secret     string
	Issuer     string
	Audience   string
	AccessTTL  time.Duration
	RefreshTTL time.Duration
	Store      TokenStore
}

type Service struct {
	secret     []byte
	issuer     string
	audience   string
	DefaultTTL time.Duration
	RefreshTTL time.Duration
	store      TokenStore
}

type TokenPair struct {
	AccessToken  string
	RefreshToken string
	ExpiresIn    int64
	JTI          string
}

func New(opts Options) *Service {
	ttl := opts.AccessTTL
	if ttl <= 0 {
		ttl = time.Hour
	}
	rt := opts.RefreshTTL
	if rt <= 0 {
		rt = 30 * 24 * time.Hour
	}
	return &Service{
		secret:     []byte(opts.Secret),
		issuer:     opts.Issuer,
		audience:   opts.Audience,
		DefaultTTL: ttl,
		RefreshTTL: rt,
		store:      opts.Store,
	}
}

func (s *Service) IssuePair(ctx context.Context, memberID string) (*TokenPair, error) {
	access, jti, err := s.issueAccess(memberID, s.DefaultTTL)
	if err != nil {
		return nil, err
	}
	refresh, err := redisdb.RandomToken()
	if err != nil {
		return nil, err
	}
	family := uuid.NewString()
	rec := redisdb.RefreshRecord{
		MemberID: memberID,
		FamilyID: family,
		JTI:      jti,
		Expires:  time.Now().Add(s.RefreshTTL).Unix(),
	}
	if s.store != nil {
		if err := s.store.SaveRefresh(ctx, refresh, rec, s.RefreshTTL); err != nil {
			return nil, err
		}
	}
	return &TokenPair{
		AccessToken:  access,
		RefreshToken: refresh,
		ExpiresIn:    int64(s.DefaultTTL.Seconds()),
		JTI:          jti,
	}, nil
}

func (s *Service) Issue(memberID string, ttl time.Duration) (string, error) {
	tok, _, err := s.issueAccess(memberID, ttl)
	return tok, err
}

func (s *Service) issueAccess(memberID string, ttl time.Duration) (string, string, error) {
	now := time.Now()
	jti := uuid.NewString()
	claims := Claims{
		MemberID: memberID,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   memberID,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(ttl)),
			ID:        jti,
		},
	}
	if s.issuer != "" {
		claims.Issuer = s.issuer
	}
	if s.audience != "" {
		claims.Audience = []string{s.audience}
	}
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := t.SignedString(s.secret)
	return signed, jti, err
}

func (s *Service) Parse(ctx context.Context, token string) (string, string, error) {
	parsed, err := jwt.ParseWithClaims(token, &Claims{}, func(t *jwt.Token) (interface{}, error) {
		if t.Method == nil || t.Method.Alg() != jwt.SigningMethodHS256.Alg() {
			return nil, httpx.Fail(httpx.Unauthorized, "不支持的令牌算法")
		}
		return s.secret, nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
	if err != nil || !parsed.Valid {
		return "", "", httpx.Fail(httpx.Unauthorized, "无效令牌")
	}
	claims, ok := parsed.Claims.(*Claims)
	if !ok || claims.MemberID == "" {
		return "", "", httpx.Fail(httpx.Unauthorized, "无效令牌")
	}
	if s.issuer != "" && claims.Issuer != s.issuer {
		return "", "", httpx.Fail(httpx.Unauthorized, "无效令牌发行方")
	}
	if s.audience != "" {
		okAud := false
		for _, a := range claims.Audience {
			if a == s.audience {
				okAud = true
				break
			}
		}
		if !okAud {
			return "", "", httpx.Fail(httpx.Unauthorized, "无效令牌受众")
		}
	}
	if s.store != nil && claims.ID != "" {
		revoked, err := s.store.IsJTIRevoked(ctx, claims.ID)
		if err != nil {
			return "", "", err
		}
		if revoked {
			return "", "", httpx.Fail(httpx.TokenRevoked, "令牌已撤销")
		}
	}
	return claims.MemberID, claims.ID, nil
}

func (s *Service) Refresh(ctx context.Context, refreshToken string) (*TokenPair, error) {
	if s.store == nil {
		return nil, httpx.Fail(httpx.Internal, "refresh 未配置")
	}
	rec, err := s.store.GetRefresh(ctx, refreshToken)
	if err != nil {
		return nil, err
	}
	if rec == nil || rec.Expires < time.Now().Unix() {
		return nil, httpx.Fail(httpx.TokenRevoked, "刷新令牌无效")
	}
	_ = s.store.DeleteRefresh(ctx, refreshToken)
	if rec.JTI != "" {
		_ = s.store.RevokeJTI(ctx, rec.JTI, s.DefaultTTL)
	}
	return s.IssuePair(ctx, rec.MemberID)
}

func (s *Service) Logout(ctx context.Context, accessToken, refreshToken string) error {
	if refreshToken != "" && s.store != nil {
		if rec, err := s.store.GetRefresh(ctx, refreshToken); err == nil && rec != nil && rec.JTI != "" {
			_ = s.store.RevokeJTI(ctx, rec.JTI, s.DefaultTTL)
		}
		_ = s.store.DeleteRefresh(ctx, refreshToken)
	}
	if accessToken != "" && s.store != nil {
		_, jti, err := s.Parse(ctx, accessToken)
		if err == nil && jti != "" {
			_ = s.store.RevokeJTI(ctx, jti, s.DefaultTTL)
		}
	}
	return nil
}

func (s *Service) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := r.Header.Get("Authorization")
		if !strings.HasPrefix(h, "Bearer ") {
			httpx.WriteErr(w, httpx.Fail(httpx.Unauthorized, "未授权"))
			return
		}
		token := strings.TrimPrefix(h, "Bearer ")
		memberID, _, err := s.Parse(r.Context(), token)
		if err != nil {
			httpx.WriteErr(w, err)
			return
		}
		if err := validation.ID(memberID, "memberId"); err != nil {
			httpx.WriteErr(w, httpx.Fail(httpx.Unauthorized, "无效令牌身份"))
			return
		}
		if s.store != nil {
			banned, err := s.store.IsBanned(r.Context(), "member", memberID)
			if err != nil {
				httpx.WriteErr(w, err)
				return
			}
			if banned {
				httpx.WriteErr(w, httpx.Fail(httpx.Banned, "账号暂时封禁"))
				return
			}
			m, err := s.store.GetMember(r.Context(), memberID)
			if err != nil {
				httpx.WriteErr(w, err)
				return
			}
			if m != nil && !m.IsActive() {
				httpx.WriteErr(w, httpx.Fail(httpx.AccountFrozen, "账号已冻结"))
				return
			}
		}
		ctx := context.WithValue(r.Context(), httpx.CtxMemberID, memberID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (s *Service) EnsureDevMember(ctx context.Context, memberID string, tier domain.MemberTier) error {
	if s.store == nil {
		return nil
	}
	existing, err := s.store.GetMember(ctx, memberID)
	if err != nil {
		return err
	}
	if existing != nil {
		return nil
	}
	if tier == "" {
		tier = domain.TierPlus
	}
	now := time.Now().UTC().Format(time.RFC3339)
	m := domain.MemberAccount{
		ID: memberID, Status: domain.MemberActive, Tier: tier,
		Entitlements: domain.DefaultEntitlements(tier),
		CreatedAt:    now, UpdatedAt: now,
	}
	return s.store.SaveMember(ctx, m)
}
