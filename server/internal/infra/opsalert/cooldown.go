package opsalert

import (
	"sync"
	"time"
)

// ponytail: in-process cooldown only; multi-instance may duplicate alerts — upgrade via Redis if needed.
type cooldown struct {
	window time.Duration
	mu     sync.Mutex
	last   map[string]time.Time
}

func newCooldown(window time.Duration) *cooldown {
	if window <= 0 {
		window = 15 * time.Minute
	}
	return &cooldown{window: window, last: make(map[string]time.Time)}
}

func (c *cooldown) peek(key string) bool {
	if c == nil || key == "" {
		return true
	}
	now := time.Now()
	c.mu.Lock()
	defer c.mu.Unlock()
	if prev, ok := c.last[key]; ok && now.Sub(prev) < c.window {
		return false
	}
	return true
}

func (c *cooldown) commit(key string) {
	if c == nil || key == "" {
		return
	}
	now := time.Now()
	c.mu.Lock()
	c.last[key] = now
	c.mu.Unlock()
}
