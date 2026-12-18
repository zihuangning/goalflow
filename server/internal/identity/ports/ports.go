package ports

import (
	"context"

	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

// MemberRepository is the persistence port for accounts. Profile and health catalogs stay out of GoalFlow.
type MemberRepository interface {
	GetMember(ctx context.Context, id string) (*domain.MemberAccount, error)
	SaveMember(ctx context.Context, m domain.MemberAccount) error
	SetMemberStatus(ctx context.Context, id string, status domain.MemberStatus) error
	FindOrCreateByWeChat(ctx context.Context, openID string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error)
	FindOrCreateByApp(ctx context.Context, provider, subject string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error)
	FindOrCreateByPhone(ctx context.Context, phone string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error)
}
