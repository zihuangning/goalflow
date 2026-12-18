package redisdb

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/zihuangning/goalflow/server/internal/platform/validation"
	"github.com/zihuangning/goalflow/server/internal/sharedkernel/domain"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

func memberKey(id string) string       { return "gf:member:{" + id + "}" }
func memberWXKey(h string) string      { return "gf:member:wx:" + h }
func memberPhoneKey(h string) string   { return "gf:member:phone:" + h }
func memberAppKey(p, h string) string  { return "gf:member:app:" + p + ":" + h }
func memberWXOpenIDKey(id string) string { return "gf:member:wx_openid:{" + id + "}" }
func phoneOTPKey(h string) string      { return "gf:phone:otp:" + h }
func phoneRateKey(h string) string     { return "gf:phone:ratelimit:" + h }
func refreshKey(h string) string       { return "gf:refresh:" + h }
func jtiRevokedKey(jti string) string  { return "gf:jti:revoked:" + jti }
func banMemberKey(id string) string    { return "gf:ban:member:{" + id + "}" }

func HashIdentity(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

func NewMemberID() string {
	return "m_" + strings.ReplaceAll(uuid.NewString(), "-", "")
}

func RandomToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

func (s *Store) SaveMember(ctx context.Context, m domain.MemberAccount) error {
	if err := validation.ID(m.ID, "id"); err != nil {
		return err
	}
	raw, err := json.Marshal(m)
	if err != nil {
		return err
	}
	return s.rdb.Set(ctx, memberKey(m.ID), raw, 0).Err()
}

func (s *Store) GetMember(ctx context.Context, id string) (*domain.MemberAccount, error) {
	raw, err := s.rdb.Get(ctx, memberKey(id)).Bytes()
	if err == redis.Nil {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var m domain.MemberAccount
	if err := json.Unmarshal(raw, &m); err != nil {
		return nil, err
	}
	return &m, nil
}

func (s *Store) SetMemberStatus(ctx context.Context, id string, status domain.MemberStatus) error {
	m, err := s.GetMember(ctx, id)
	if err != nil || m == nil {
		return fmt.Errorf("member not found")
	}
	m.Status = status
	m.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	return s.SaveMember(ctx, *m)
}

func (s *Store) LinkWeChatOpenID(ctx context.Context, memberID, openID string) error {
	if err := validation.ID(memberID, "memberId"); err != nil {
		return err
	}
	if err := validation.String(openID, "openid", 8, 128); err != nil {
		return err
	}
	return s.rdb.Set(ctx, memberWXOpenIDKey(memberID), openID, 0).Err()
}

func (s *Store) FindOrCreateByWeChat(ctx context.Context, openID string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error) {
	h := HashIdentity("wx:" + openID)
	key := memberWXKey(h)
	existing, err := s.rdb.Get(ctx, key).Result()
	if err == nil && existing != "" {
		m, err := s.GetMember(ctx, existing)
		if err != nil {
			return nil, false, err
		}
		if m != nil && m.Status != domain.MemberDeleted {
			_ = s.LinkWeChatOpenID(ctx, m.ID, openID)
			return m, false, nil
		}
		if err := s.rdb.Del(ctx, key).Err(); err != nil {
			return nil, false, err
		}
	} else if err != nil && err != redis.Nil {
		return nil, false, err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	m := domain.MemberAccount{
		ID: NewMemberID(), Status: domain.MemberActive, Tier: defaultTier,
		Entitlements: domain.DefaultEntitlements(defaultTier),
		CreatedAt: now, UpdatedAt: now,
	}
	if err := s.SaveMember(ctx, m); err != nil {
		return nil, false, err
	}
	if err := s.rdb.Set(ctx, key, m.ID, 0).Err(); err != nil {
		return nil, false, err
	}
	if err := s.LinkWeChatOpenID(ctx, m.ID, openID); err != nil {
		return nil, false, err
	}
	return &m, true, nil
}

func (s *Store) FindOrCreateByPhone(ctx context.Context, phone string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error) {
	if err := validation.String(phone, "phone", 11, 11); err != nil {
		return nil, false, fmt.Errorf("phone: %w", err)
	}
	h := HashIdentity("phone:" + phone)
	key := memberPhoneKey(h)
	existing, err := s.rdb.Get(ctx, key).Result()
	if err == nil && existing != "" {
		m, err := s.GetMember(ctx, existing)
		if err != nil {
			return nil, false, err
		}
		if m == nil || m.Status == domain.MemberDeleted {
			if err := s.rdb.Del(ctx, key).Err(); err != nil {
				return nil, false, err
			}
		} else {
			return m, false, nil
		}
	} else if err != nil && err != redis.Nil {
		return nil, false, err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	m := domain.MemberAccount{
		ID: NewMemberID(), Status: domain.MemberActive, Tier: defaultTier,
		Entitlements: domain.DefaultEntitlements(defaultTier),
		CreatedAt: now, UpdatedAt: now,
	}
	if err := s.SaveMember(ctx, m); err != nil {
		return nil, false, err
	}
	if err := s.rdb.Set(ctx, key, m.ID, 0).Err(); err != nil {
		return nil, false, err
	}
	return &m, true, nil
}

func (s *Store) FindOrCreateByApp(ctx context.Context, provider, subject string, defaultTier domain.MemberTier) (*domain.MemberAccount, bool, error) {
	if err := validation.String(provider, "provider", 1, 32); err != nil {
		return nil, false, err
	}
	h := HashIdentity("app:" + provider + ":" + subject)
	key := memberAppKey(provider, h)
	existing, err := s.rdb.Get(ctx, key).Result()
	if err == nil && existing != "" {
		m, err := s.GetMember(ctx, existing)
		return m, false, err
	}
	if err != nil && err != redis.Nil {
		return nil, false, err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	m := domain.MemberAccount{
		ID: NewMemberID(), Status: domain.MemberActive, Tier: defaultTier,
		Entitlements: domain.DefaultEntitlements(defaultTier),
		CreatedAt: now, UpdatedAt: now,
	}
	if err := s.SaveMember(ctx, m); err != nil {
		return nil, false, err
	}
	if err := s.rdb.Set(ctx, key, m.ID, 0).Err(); err != nil {
		return nil, false, err
	}
	return &m, true, nil
}

func (s *Store) SavePhoneOTP(ctx context.Context, phone, code string, ttl time.Duration) error {
	h := HashIdentity("phone:" + phone)
	pipe := s.rdb.TxPipeline()
	pipe.Set(ctx, phoneOTPKey(h), code, ttl)
	pipe.Set(ctx, phoneRateKey(h), "1", 60*time.Second)
	_, err := pipe.Exec(ctx)
	return err
}

func (s *Store) VerifyPhoneOTP(ctx context.Context, phone, code string) (bool, error) {
	stored, err := s.rdb.GetDel(ctx, phoneOTPKey(HashIdentity("phone:"+phone))).Result()
	if err == redis.Nil {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return stored == code, nil
}

func (s *Store) PhoneOTPSendAllowed(ctx context.Context, phone string, _ time.Duration) (bool, error) {
	n, err := s.rdb.Exists(ctx, phoneRateKey(HashIdentity("phone:"+phone))).Result()
	if err != nil {
		return false, err
	}
	return n == 0, nil
}

type RefreshRecord struct {
	MemberID string `json:"memberId"`
	FamilyID string `json:"familyId"`
	JTI      string `json:"jti"`
	Expires  int64  `json:"expires"`
}

func (s *Store) SaveRefresh(ctx context.Context, token string, rec RefreshRecord, ttl time.Duration) error {
	raw, err := json.Marshal(rec)
	if err != nil {
		return err
	}
	return s.rdb.Set(ctx, refreshKey(HashIdentity(token)), raw, ttl).Err()
}

func (s *Store) GetRefresh(ctx context.Context, token string) (*RefreshRecord, error) {
	raw, err := s.rdb.Get(ctx, refreshKey(HashIdentity(token))).Bytes()
	if err == redis.Nil {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var rec RefreshRecord
	if err := json.Unmarshal(raw, &rec); err != nil {
		return nil, err
	}
	return &rec, nil
}

func (s *Store) DeleteRefresh(ctx context.Context, token string) error {
	return s.rdb.Del(ctx, refreshKey(HashIdentity(token))).Err()
}

func (s *Store) RevokeJTI(ctx context.Context, jti string, ttl time.Duration) error {
	if ttl <= 0 {
		ttl = time.Hour
	}
	return s.rdb.Set(ctx, jtiRevokedKey(jti), "1", ttl).Err()
}

func (s *Store) IsJTIRevoked(ctx context.Context, jti string) (bool, error) {
	n, err := s.rdb.Exists(ctx, jtiRevokedKey(jti)).Result()
	return n > 0, err
}

func (s *Store) IsBanned(ctx context.Context, scope, id string) (bool, error) {
	if scope != "member" {
		return false, nil
	}
	n, err := s.rdb.Exists(ctx, banMemberKey(id)).Result()
	return n > 0, err
}
