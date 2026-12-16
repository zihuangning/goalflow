package goalflow

import (
	"context"
	"encoding/json"
	"errors"
	"testing"

	"github.com/alicebob/miniredis/v2"
	"github.com/redis/go-redis/v9"
)

func testRedis(t *testing.T) *redis.Client {
	t.Helper()
	mr, err := miniredis.Run()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(mr.Close)
	return redis.NewClient(&redis.Options{Addr: mr.Addr()})
}

func TestPutConflict(t *testing.T) {
	rdb := testRedis(t)
	s := NewStore(rdb, 0)
	ctx := context.Background()
	wf := json.RawMessage(`[{"id":"wf1","nodes":[]}]`)
	meta := json.RawMessage(`{"onboarded":true}`)
	_, err := s.Put(ctx, "u1", -1, ClientBlob{Workflows: wf, Meta: meta})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.Put(ctx, "u1", 0, ClientBlob{Workflows: wf, Meta: meta})
	if err == nil {
		t.Fatal("expected conflict")
	}
	var ce *ConflictError
	if !errors.As(err, &ce) || ce.Current != 1 {
		t.Fatalf("conflict: %v", err)
	}
}