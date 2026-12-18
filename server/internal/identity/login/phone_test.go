package login_test

import (
	"context"
	"fmt"
	"testing"
	"time"

	"github.com/zihuangning/goalflow/server/internal/identity/login"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

type otpTestStore struct {
	phone string
	codes map[string]string
}

func (s *otpTestStore) FindOrCreateByPhone(_ context.Context, phone string, _ domain.MemberTier) (*domain.MemberAccount, bool, error) {
	s.phone = phone
	now := "2026-01-01T00:00:00Z"
	return &domain.MemberAccount{
		ID: "mem_otp_test", Status: domain.MemberActive, Tier: domain.TierFree,
		CreatedAt: now, UpdatedAt: now,
	}, true, nil
}

func (s *otpTestStore) FindOrCreateByWeChat(context.Context, string, domain.MemberTier) (*domain.MemberAccount, bool, error) {
	return nil, false, fmt.Errorf("not implemented")
}

func (s *otpTestStore) FindOrCreateByApp(context.Context, string, string, domain.MemberTier) (*domain.MemberAccount, bool, error) {
	return nil, false, fmt.Errorf("not implemented")
}

func (s *otpTestStore) SetMemberStatus(context.Context, string, domain.MemberStatus) error {
	return nil
}

func (s *otpTestStore) SavePhoneOTP(_ context.Context, phone, code string, _ time.Duration) error {
	if s.codes == nil {
		s.codes = map[string]string{}
	}
	s.codes[phone] = code
	return nil
}

func (s *otpTestStore) VerifyPhoneOTP(_ context.Context, phone, code string) (bool, error) {
	stored, ok := s.codes[phone]
	if !ok {
		return false, nil
	}
	if stored != code {
		return false, nil
	}
	delete(s.codes, phone)
	return true, nil
}

func (s *otpTestStore) PhoneOTPSendAllowed(context.Context, string, time.Duration) (bool, error) {
	return true, nil
}

type deliveringSMS struct{}

func (deliveringSMS) SendOTP(context.Context, string, string) error { return nil }

func TestSendPhoneCodeProdWhitelistReturnsDebugCode(t *testing.T) {
	store := &otpTestStore{}
	svc := &login.Service{
		Store: store,
		SMS:   deliveringSMS{},
		Config: login.Config{
			AppEnv:        "prod",
			OTPTestPhones: []string{"13800009999"},
		},
	}
	_, debugCode, _, err := svc.SendPhoneCode(context.Background(), "13800009999")
	if err != nil {
		t.Fatal(err)
	}
	if debugCode == "" {
		t.Fatal("whitelist phone should receive debugCode in prod even when SMS succeeds")
	}
}

func TestSendPhoneCodeProdNonWhitelistHidesDebugWhenSMSDelivered(t *testing.T) {
	store := &otpTestStore{}
	svc := &login.Service{
		Store: store,
		SMS:   deliveringSMS{},
		Config: login.Config{
			AppEnv:        "prod",
			OTPTestPhones: []string{"13800009999"},
		},
	}
	_, debugCode, smsDelivered, err := svc.SendPhoneCode(context.Background(), "13800138000")
	if err != nil {
		t.Fatal(err)
	}
	if !smsDelivered {
		t.Fatal("expected sms delivered")
	}
	if debugCode != "" {
		t.Fatalf("non-whitelist prod phone should not expose debugCode, got %q", debugCode)
	}
}
