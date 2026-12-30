package goalflow

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"testing"

	"pgregory.net/rapid"
)

func TestStoreRevisionModel(t *testing.T) {
	rdb := testRedis(t)
	defer rdb.Close()
	ctx := context.Background()
	store := NewStore(rdb, 0)
	rapid.Check(t, func(t *rapid.T) {
		// testRedis creates a private, disposable miniredis instance.
		if err := rdb.FlushDB(ctx).Err(); err != nil {
			t.Fatal(err)
		}
		owners := []string{"a", "乙"}
		var rev [2]int64
		meta := [2]string{"{}", "{}"}
		steps := rapid.IntRange(1, 20).Draw(t, "steps")
		for i := 0; i < steps; i++ {
			k := rapid.IntRange(0, 1).Draw(t, "owner")
			base := rapid.SampledFrom([]int64{rev[k], -1, 0, rev[k] + 1}).Draw(t, "base")
			payload := fmt.Sprintf(`{"step":%d}`, i)
			out, err := store.Put(ctx, owners[k], base, ClientBlob{
				Workflows: json.RawMessage("[]"), Meta: json.RawMessage(payload),
			})
			if base == -1 || base == rev[k] {
				rev[k]++
				meta[k] = payload
				if err != nil || out == nil || out.ServerRevision != rev[k] {
					t.Fatalf("step %d commit: %+v %v", i, out, err)
				}
			} else {
				var conflict *ConflictError
				if !errors.As(err, &conflict) || conflict.Current != rev[k] {
					t.Fatalf("step %d expected conflict at %d, got %v", i, rev[k], err)
				}
			}
			for j, owner := range owners {
				got, err := store.Get(ctx, owner)
				if err != nil || got == nil || got.ServerRevision != rev[j] || string(got.Meta) != meta[j] {
					t.Fatalf("step %d owner %s expected %d/%s got %+v %v", i, owner, rev[j], meta[j], got, err)
				}
			}
		}
	})
}
