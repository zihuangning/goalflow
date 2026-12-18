package redis

import redisdb "github.com/zihuangning/goalflow/server/internal/infra/redis"

// Adapter exposes the Redis store to identity ports without leaking the concrete client into HTTP handlers.
type Adapter struct {
	*redisdb.Store
}

func NewAdapter(st *redisdb.Store) *Adapter {
	return &Adapter{Store: st}
}
