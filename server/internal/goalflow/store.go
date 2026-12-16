package goalflow

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/redis/go-redis/v9"
)

const (
	keyState      = "gf:v2:state:%s"
	keyRev        = "gf:v2:rev:%s"
	maxOwnerRunes = 128
	putRetryMax   = 8
	defaultTTL    = 180 * 24 * time.Hour
)

// ClientBlob mirrors browser localStorage payloads (goalfocus.workflows.v2 + goalfocus.meta.v1).
type ClientBlob struct {
	Workflows      json.RawMessage `json:"workflows"`
	WorkflowsBak   json.RawMessage `json:"workflowsBak,omitempty"`
	Meta           json.RawMessage `json:"meta"`
	ServerRevision int64           `json:"serverRevision"`
	UpdatedAt      string          `json:"updatedAt"`
}

type Store struct {
	rdb      *redis.Client
	stateTTL time.Duration
}

func NewStore(rdb *redis.Client, stateTTL time.Duration) *Store {
	if stateTTL <= 0 {
		stateTTL = defaultTTL
	}
	return &Store{rdb: rdb, stateTTL: stateTTL}
}

func (s *Store) Get(ctx context.Context, owner string) (*ClientBlob, error) {
	owner, err := normalizeOwner(owner)
	if err != nil {
		return nil, err
	}
	raw, err := s.rdb.Get(ctx, fmt.Sprintf(keyState, owner)).Bytes()
	if errors.Is(err, redis.Nil) {
		rev, err := s.revision(ctx, owner)
		if err != nil {
			return nil, err
		}
		return &ClientBlob{ServerRevision: rev, Workflows: json.RawMessage("[]"), Meta: json.RawMessage("{}")}, nil
	}
	if err != nil {
		return nil, err
	}
	var blob ClientBlob
	if err := json.Unmarshal(raw, &blob); err != nil {
		return nil, err
	}
	if blob.ServerRevision == 0 {
		rev, err := s.revision(ctx, owner)
		if err != nil {
			return nil, err
		}
		blob.ServerRevision = rev
	}
	return &blob, nil
}

// Put applies optimistic concurrency: ifBaseRev < 0 skips check (bootstrap).
func (s *Store) Put(ctx context.Context, owner string, ifBaseRev int64, in ClientBlob) (*ClientBlob, error) {
	owner, err := normalizeOwner(owner)
	if err != nil {
		return nil, err
	}
	stateKey := fmt.Sprintf(keyState, owner)
	revKey := fmt.Sprintf(keyRev, owner)
	ttl := s.stateTTL

	var committed ClientBlob
	var lastWatchFail bool
	for attempt := 0; attempt < putRetryMax; attempt++ {
		var out ClientBlob
		err := s.rdb.Watch(ctx, func(tx *redis.Tx) error {
			curRev, err := readRev(ctx, tx, revKey)
			if err != nil {
				return err
			}
			if ifBaseRev >= 0 && curRev != ifBaseRev {
				return &ConflictError{Current: curRev}
			}
			next := curRev + 1
			out = in
			out.ServerRevision = next
			out.UpdatedAt = time.Now().UTC().Format(time.RFC3339Nano)
			payload, err := json.Marshal(out)
			if err != nil {
				return err
			}
			_, err = tx.TxPipelined(ctx, func(pipe redis.Pipeliner) error {
				pipe.Set(ctx, stateKey, payload, ttl)
				pipe.Set(ctx, revKey, strconv.FormatInt(next, 10), ttl)
				return nil
			})
			return err
		}, revKey)
		if err == nil {
			committed = out
			return &committed, nil
		}
		var ce *ConflictError
		if errors.As(err, &ce) {
			return nil, err
		}
		if errors.Is(err, redis.TxFailedErr) {
			lastWatchFail = true
			continue
		}
		return nil, err
	}
	cur, err := s.revision(ctx, owner)
	if err != nil {
		return nil, err
	}
	if lastWatchFail && cur >= 0 {
		return nil, &ConflictError{Current: cur}
	}
	return nil, &ConflictError{Current: cur}
}

type ConflictError struct{ Current int64 }

func (e *ConflictError) Error() string {
	return fmt.Sprintf("revision conflict (server=%d)", e.Current)
}

func (s *Store) revision(ctx context.Context, owner string) (int64, error) {
	return readRev(ctx, s.rdb, fmt.Sprintf(keyRev, owner))
}

func readRev(ctx context.Context, r redis.Cmdable, revKey string) (int64, error) {
	sv, err := r.Get(ctx, revKey).Result()
	if errors.Is(err, redis.Nil) {
		return 0, nil
	}
	if err != nil {
		return 0, err
	}
	return strconv.ParseInt(sv, 10, 64)
}

func normalizeOwner(owner string) (string, error) {
	owner = strings.TrimSpace(owner)
	if owner == "" {
		return "anonymous", nil
	}
	if utf8.RuneCountInString(owner) > maxOwnerRunes {
		return "", fmt.Errorf("owner exceeds %d characters", maxOwnerRunes)
	}
	return owner, nil
}