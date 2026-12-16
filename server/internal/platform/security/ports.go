package security

import (
	"context"
	"time"

	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

// Store is the persistence port for rate limits, bans, quotas and abuse counters.
type Store interface {
	IsBanned(ctx context.Context, scope, id string) (bool, error)
	Ban(ctx context.Context, scope, id string, until time.Time) error
	AllowRate(ctx context.Context, kind, id string, limit int, window time.Duration) (bool, error)
	ConsumeQuota(ctx context.Context, memberID, action string, limit int) (bool, error)
	IncrAbuse(ctx context.Context, scope, id, kind string, window time.Duration) (int64, error)
	GetMember(ctx context.Context, id string) (*domain.MemberAccount, error)
}
