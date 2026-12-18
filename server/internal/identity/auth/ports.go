package auth

import (
	"context"
	"time"

	redisdb "github.com/zihuangning/goalflow/server/internal/infra/redis"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
)

// TokenStore persists refresh tokens and revoked JTIs.
type TokenStore interface {
	SaveRefresh(ctx context.Context, token string, rec redisdb.RefreshRecord, ttl time.Duration) error
	GetRefresh(ctx context.Context, token string) (*redisdb.RefreshRecord, error)
	DeleteRefresh(ctx context.Context, token string) error
	RevokeJTI(ctx context.Context, jti string, ttl time.Duration) error
	IsJTIRevoked(ctx context.Context, jti string) (bool, error)
	IsBanned(ctx context.Context, scope, id string) (bool, error)
	GetMember(ctx context.Context, id string) (*domain.MemberAccount, error)
	SaveMember(ctx context.Context, m domain.MemberAccount) error
}
