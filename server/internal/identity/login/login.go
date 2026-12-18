package login

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	redisdb "github.com/zihuangning/goalflow/server/internal/infra/redis"
	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/zihuangning/goalflow/server/internal/platform/validation"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

type Config struct {
	AppEnv           string
	WeChatAppID      string
	WeChatAppSecret  string
	AppOAuthSecret   string
	DefaultLocalTier domain.MemberTier
	DefaultProdTier  domain.MemberTier
	HTTPClient       *http.Client
	// OTPTestPhones: staging/CI phones that always receive debugCode in send-code response.
	OTPTestPhones []string
}

type SMSSender interface {
	SendOTP(ctx context.Context, phone, code string) error
}

type Service struct {
	Store  MemberStore
	SMS    SMSSender
	Config Config
}

func (s *Service) defaultTier() domain.MemberTier {
	if strings.EqualFold(s.Config.AppEnv, "prod") {
		if s.Config.DefaultProdTier != "" {
			return s.Config.DefaultProdTier
		}
		return domain.TierFree
	}
	if s.Config.DefaultLocalTier != "" {
		return s.Config.DefaultLocalTier
	}
	return domain.TierPlus
}

func (s *Service) ResolveWeChat(ctx context.Context, code string) (*domain.MemberAccount, error) {
	if err := validation.String(code, "code", 1, 128); err != nil {
		return nil, httpx.Fail(httpx.Validation, err.Error())
	}
	openID, err := s.exchangeWeChatCode(ctx, code)
	if err != nil {
		return nil, err
	}
	m, _, err := s.Store.FindOrCreateByWeChat(ctx, openID, s.defaultTier())
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, httpx.Fail(httpx.Internal, "注册失败")
	}
	if !m.IsActive() {
		return nil, httpx.Fail(httpx.AccountFrozen, "账号已冻结")
	}
	return m, nil
}

func (s *Service) exchangeWeChatCode(ctx context.Context, code string) (string, error) {
	if strings.TrimSpace(code) == "" {
		return "", httpx.Fail(httpx.Validation, "js_code 不能为空")
	}
	if s.Config.WeChatAppID == "" || s.Config.WeChatAppSecret == "" {
		if strings.EqualFold(s.Config.AppEnv, "prod") {
			return "", httpx.Fail(httpx.Internal, "微信登录未配置")
		}
		// local stub: deterministic openid from code
		return "stub_wx_" + redisdb.HashIdentity(code)[:24], nil
	}
	client := s.Config.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 8 * time.Second}
	}
	q := url.Values{}
	q.Set("appid", s.Config.WeChatAppID)
	q.Set("secret", s.Config.WeChatAppSecret)
	q.Set("js_code", code)
	q.Set("grant_type", "authorization_code")
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://api.weixin.qq.com/sns/jscode2session?"+q.Encode(), nil)
	if err != nil {
		return "", err
	}
	res, err := client.Do(req)
	if err != nil {
		return "", httpx.Fail(httpx.Internal, "微信登录网络失败")
	}
	defer res.Body.Close()
	body, err := io.ReadAll(io.LimitReader(res.Body, 4096))
	if err != nil {
		return "", httpx.Fail(httpx.Internal, "微信登录读响应失败")
	}
	var parsed struct {
		OpenID     string `json:"openid"`
		SessionKey string `json:"session_key"`
		ErrCode    int    `json:"errcode"`
		ErrMsg     string `json:"errmsg"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", httpx.Fail(httpx.Internal, "微信登录响应无效")
	}
	_ = parsed.SessionKey // never persist or log
	if parsed.ErrCode != 0 {
		return "", httpx.Fail(httpx.Unauthorized, fmt.Sprintf("微信登录凭证无效(errcode=%d)", parsed.ErrCode))
	}
	if parsed.OpenID == "" {
		return "", httpx.Fail(httpx.Unauthorized, "微信登录响应缺少 openid")
	}
	return parsed.OpenID, nil
}

func (s *Service) ResolveApp(ctx context.Context, provider, assertion string) (*domain.MemberAccount, error) {
	if err := validation.String(provider, "provider", 1, 32); err != nil {
		return nil, httpx.Fail(httpx.Validation, err.Error())
	}
	if err := validation.String(assertion, "assertion", 8, 512); err != nil {
		return nil, httpx.Fail(httpx.Validation, err.Error())
	}
	subject, err := s.verifyAppAssertion(provider, assertion)
	if err != nil {
		return nil, err
	}
	m, _, err := s.Store.FindOrCreateByApp(ctx, provider, subject, s.defaultTier())
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, httpx.Fail(httpx.Internal, "注册失败")
	}
	if !m.IsActive() {
		return nil, httpx.Fail(httpx.AccountFrozen, "账号已冻结")
	}
	return m, nil
}

func (s *Service) verifyAppAssertion(provider, assertion string) (string, error) {
	secret := s.Config.AppOAuthSecret
	if secret == "" {
		if strings.EqualFold(s.Config.AppEnv, "prod") {
			return "", httpx.Fail(httpx.Internal, "App 登录未配置")
		}
		return "stub_app_" + redisdb.HashIdentity(provider + ":" + assertion)[:24], nil
	}
	parts := strings.SplitN(assertion, ".", 2)
	if len(parts) != 2 {
		return "", httpx.Fail(httpx.Unauthorized, "assertion 无效")
	}
	subject, sig := parts[0], parts[1]
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(provider + ":" + subject))
	expected := hex.EncodeToString(mac.Sum(nil))
	if !hmac.Equal([]byte(expected), []byte(sig)) {
		return "", httpx.Fail(httpx.Unauthorized, "assertion 校验失败")
	}
	return subject, nil
}

func FreezeMember(ctx context.Context, st MemberStore, memberID string) error {
	if err := validation.ID(memberID, "memberId"); err != nil {
		return httpx.Fail(httpx.Validation, err.Error())
	}
	if err := st.SetMemberStatus(ctx, memberID, domain.MemberFrozen); err != nil {
		return httpx.Fail(httpx.Validation, fmt.Sprintf("冻结失败: %v", err))
	}
	return nil
}
