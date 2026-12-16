package opsalert

import (
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"
)

// SpikeMiddleware alerts when 5xx responses exceed threshold within a sliding window.
func SpikeMiddleware(a Alerter, window time.Duration, threshold int) func(http.Handler) http.Handler {
	if a == nil || !a.Enabled() || threshold <= 0 {
		return func(next http.Handler) http.Handler { return next }
	}
	if window <= 0 {
		window = 5 * time.Minute
	}
	cap := threshold * 4
	if cap < threshold+8 {
		cap = threshold + 8
	}
	tracker := &spikeTracker{window: window, threshold: threshold, cap: cap, a: a}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			rw := &spikeWriter{ResponseWriter: w, status: http.StatusOK}
			next.ServeHTTP(rw, r)
			if rw.status >= 500 {
				tracker.record(r.Method, r.URL.Path, rw.status)
			}
		})
	}
}

type spikeWriter struct {
	http.ResponseWriter
	status      int
	wroteHeader bool
}

func (w *spikeWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }

func (w *spikeWriter) WriteHeader(code int) {
	if w.wroteHeader {
		return
	}
	w.wroteHeader = true
	w.status = code
	w.ResponseWriter.WriteHeader(code)
}

type spikeTracker struct {
	window    time.Duration
	threshold int
	cap       int
	a         Alerter
	mu        sync.Mutex
	times     []time.Time
}

func (t *spikeTracker) record(method, path string, status int) {
	now := time.Now()
	t.mu.Lock()
	cutoff := now.Add(-t.window)
	kept := t.times[:0]
	for _, ts := range t.times {
		if ts.After(cutoff) {
			kept = append(kept, ts)
		}
	}
	kept = append(kept, now)
	if len(kept) > t.cap {
		kept = kept[len(kept)-t.cap:]
	}
	count := len(kept)
	t.times = kept
	t.mu.Unlock()
	if count < t.threshold {
		return
	}
	body := fmt.Sprintf("%d server errors in %s\nlatest: %s %s → %d", count, t.window, method, path, status)
	_ = t.a.Notify(context.Background(), "http_5xx_spike", "HTTP 5xx spike", body)
}