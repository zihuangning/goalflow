package login

import (
	"context"

	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

// MemberStore is the persistence port for login registration lookups.
type MemberStore interface {
	FindOrCreateByWeChat(ctx context.Context, openID string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error)
	FindOrCreateByApp(ctx context.Context, provider, subject string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error)
	FindOrCreateByPhone(ctx context.Context, phone string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error)
	SetMemberStatus(ctx context.Context, id string, status domain.MemberStatus) error
}
