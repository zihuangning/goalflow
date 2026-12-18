package login_test

import (
	"context"
	"fmt"
	"strings"
	"testing"

	"github.com/zihuangning/goalflow/server/internal/identity/login"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

func TestProdAppLoginRequiresSecret(t *testing.T) {
	svc := &login.Service{Config: login.Config{AppEnv: "prod"}}
	_, err := svc.ResolveApp(nil, "local", "dev-local-assertionxxxxxxxx")
	if err == nil {
		t.Fatal("prod without APP_OAUTH_SECRET should fail")
	}
	if !strings.Contains(err.Error(), "App 登录未配置") && !strings.Contains(err.Error(), "未配置") {
		t.Fatalf("unexpected err: %v", err)
	}
}

type phoneMemberStore struct {
	phone string
}

func (s *phoneMemberStore) FindOrCreateByPhone(_ context.Context, phone string, _ domain.MemberTier) (*domain.MemberAccount, bool, error) {
	s.phone = phone
	now := "2026-01-01T00:00:00Z"
	return &domain.MemberAccount{
		ID: "mem_test", Status: domain.MemberActive, Tier: domain.TierFree,
		CreatedAt: now, UpdatedAt: now,
	}, true, nil
}

func (s *phoneMemberStore) FindOrCreateByWeChat(context.Context, string, domain.MemberTier) (*domain.MemberAccount, bool, error) {
	return nil, false, fmt.Errorf("not implemented")
}
func (s *phoneMemberStore) FindOrCreateByApp(context.Context, string, string, domain.MemberTier) (*domain.MemberAccount, bool, error) {
	return nil, false, fmt.Errorf("not implemented")
}
func (s *phoneMemberStore) SetMemberStatus(context.Context, string, domain.MemberStatus) error {
	return nil
}

func TestResolvePhoneLocalSkipsOTP(t *testing.T) {
	store := &phoneMemberStore{}
	svc := &login.Service{Store: store, Config: login.Config{AppEnv: "local"}}
	m, err := svc.ResolvePhone(context.Background(), "13800138000", "")
	if err != nil {
		t.Fatal(err)
	}
	if m == nil || store.phone != "13800138000" {
		t.Fatalf("phone=%q member=%v", store.phone, m)
	}
}

func TestSendPhoneCodeRejectsInvalidPhone(t *testing.T) {
	svc := &login.Service{Config: login.Config{AppEnv: "local"}}
	_, _, _, err := svc.SendPhoneCode(nil, "123")
	if err == nil {
		t.Fatal("expected validation error")
	}
	if !strings.Contains(err.Error(), "手机号") {
		t.Fatalf("unexpected err: %v", err)
	}
}
