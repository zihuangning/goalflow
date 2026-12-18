package login

import (
	"context"
	"crypto/rand"
	"fmt"
	"log/slog"
	"math/big"
	"regexp"
	"strings"
	"time"

	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

var cnMobilePattern = regexp.MustCompile(`^1[3-9]\d{9}$`)

const (
	phoneOTPTTL      = 5 * time.Minute
	phoneSendCooldown = 60 * time.Second
)

// PhoneOTPStore persists SMS codes and send-rate limits.
type PhoneOTPStore interface {
	SavePhoneOTP(ctx context.Context, phone, code string, ttl time.Duration) error
	VerifyPhoneOTP(ctx context.Context, phone, code string) (bool, error)
	PhoneOTPSendAllowed(ctx context.Context, phone string, cooldown time.Duration) (bool, error)
}

func normalizePhone(raw string) (string, error) {
	digits := strings.Builder{}
	for _, r := range raw {
		if r >= '0' && r <= '9' {
			digits.WriteRune(r)
		}
	}
	phone := digits.String()
	if !cnMobilePattern.MatchString(phone) {
		return "", httpx.Fail(httpx.Validation, "手机号格式无效")
	}
	return phone, nil
}

func randomOTP6() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1_000_000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

// SendPhoneCode stores an OTP for [phone]. SMS delivery is best-effort: missing gateway must not fail the request.
func (s *Service) SendPhoneCode(ctx context.Context, phoneRaw string) (expiresIn int, debugCode string, smsDelivered bool, err error) {
	phone, err := normalizePhone(phoneRaw)
	if err != nil {
		return 0, "", false, err
	}
	otpStore, ok := s.Store.(PhoneOTPStore)
	if !ok {
		return 0, "", false, httpx.Fail(httpx.Internal, "手机验证码未配置")
	}
	allowed, err := otpStore.PhoneOTPSendAllowed(ctx, phone, phoneSendCooldown)
	if err != nil {
		return 0, "", false, err
	}
	if !allowed {
		return 0, "", false, httpx.Fail(httpx.RateLimited, "请求过于频繁，请稍后再试")
	}
	code, err := randomOTP6()
	if err != nil {
		return 0, "", false, httpx.Fail(httpx.Internal, "验证码生成失败")
	}
	if err := otpStore.SavePhoneOTP(ctx, phone, code, phoneOTPTTL); err != nil {
		return 0, "", false, err
	}
	if s.SMS != nil {
		if err := s.SMS.SendOTP(ctx, phone, code); err != nil {
			slog.Warn("sms.send_failed", "phone", phone, "err", err.Error())
		} else {
			smsDelivered = true
		}
	}
	// Prod must never hand the real OTP back to the client just because delivery
	// failed — that would let anyone log in with any phone number. Only the
	// operator-approved test phones may receive a debugCode in prod; a failed send
	// for a real phone surfaces as a delivery error the client can retry.
	isProd := strings.EqualFold(s.Config.AppEnv, "prod")
	if !smsDelivered && isProd && !s.isOTPTestPhone(phone) {
		return 0, "", false, httpx.Fail(httpx.Internal, "验证码发送失败，请稍后再试")
	}
	if !isProd || s.isOTPTestPhone(phone) {
		debugCode = code
	}
	return int(phoneOTPTTL.Seconds()), debugCode, smsDelivered, nil
}

func (s *Service) ResolvePhone(ctx context.Context, phoneRaw, code string) (*domain.MemberAccount, error) {
	phone, err := normalizePhone(phoneRaw)
	if err != nil {
		return nil, err
	}
	code = strings.TrimSpace(code)
	// APP_ENV=local: phone is the account; skip SMS OTP. prod always verifies code.
	if strings.EqualFold(s.Config.AppEnv, "local") {
		return s.resolvePhoneAccount(ctx, phone)
	}
	otpStore, ok := s.Store.(PhoneOTPStore)
	if !ok {
		return nil, httpx.Fail(httpx.Internal, "手机验证码未配置")
	}
	if len(code) != 6 {
		return nil, httpx.Fail(httpx.Validation, "验证码格式无效")
	}
	okCode, err := otpStore.VerifyPhoneOTP(ctx, phone, code)
	if err != nil {
		return nil, err
	}
	if !okCode {
		return nil, httpx.Fail(httpx.Unauthorized, "验证码无效或已过期")
	}
	return s.resolvePhoneAccount(ctx, phone)
}

func (s *Service) isOTPTestPhone(phone string) bool {
	for _, p := range s.Config.OTPTestPhones {
		if p == phone {
			return true
		}
	}
	return false
}

func (s *Service) resolvePhoneAccount(ctx context.Context, phone string) (*domain.MemberAccount, error) {
	m, _, err := s.Store.FindOrCreateByPhone(ctx, phone, s.defaultTier())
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
