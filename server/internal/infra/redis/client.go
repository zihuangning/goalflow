package redisdb

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"time"

	"github.com/redis/go-redis/v9"
)

var ErrNotImplemented = errors.New("redis: auth store not implemented")

// Store is a thin Redis client used by GoalFlow API (not the full 知行仓 ea store).
type Store struct {
	rdb *redis.Client
}

func New(addr, password string, db int) *Store {
	return &Store{rdb: redis.NewClient(&redis.Options{Addr: addr, Password: password, DB: db})}
}

func (s *Store) Client() *redis.Client { return s.rdb }

func (s *Store) Ping(ctx context.Context) error { return s.rdb.Ping(ctx).Err() }

func (s *Store) Close() error { return s.rdb.Close() }

// RandomToken supports auth refresh tokens when identity/auth is wired later.
func RandomToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// RefreshRecord matches 知行仓 auth token store shape (for future login port).
type RefreshRecord struct {
	MemberID string `json:"memberId"`
	FamilyID string `json:"familyId"`
	JTI      string `json:"jti"`
	Expires  int64  `json:"expires"`
}

func (s *Store) SaveRefresh(ctx context.Context, token string, rec RefreshRecord, ttl time.Duration) error {
	_ = token
	_ = rec
	_ = ttl
	return ErrNotImplemented
}

func (s *Store) GetRefresh(ctx context.Context, token string) (*RefreshRecord, error) {
	_ = ctx
	_ = token
	return nil, ErrNotImplemented
}

func (s *Store) DeleteRefresh(ctx context.Context, token string) error {
	_ = ctx
	_ = token
	return ErrNotImplemented
}

func (s *Store) RevokeJTI(ctx context.Context, jti string, ttl time.Duration) error {
	_ = ctx
	_ = jti
	_ = ttl
	return ErrNotImplemented
}

func (s *Store) IsJTIRevoked(ctx context.Context, jti string) (bool, error) {
	_ = ctx
	_ = jti
	return false, ErrNotImplemented
}

func (s *Store) IsBanned(ctx context.Context, scope, id string) (bool, error) {
	_ = ctx
	_ = scope
	_ = id
	return false, ErrNotImplemented
}