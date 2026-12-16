package goalflow

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestSyncAuthMiddlewareRejectsMissingTokenInProd(t *testing.T) {
	called := false
	h := SyncAuthMiddleware("secret-value-123456", true)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
		w.WriteHeader(http.StatusOK)
	}))
	req := httptest.NewRequest(http.MethodGet, "/state", nil)
	rr := httptest.NewRecorder()
	h.ServeHTTP(rr, req)
	if called {
		t.Fatal("handler should not run without token")
	}
	if rr.Code == http.StatusOK {
		t.Fatalf("expected error status, got %d", rr.Code)
	}
}

func TestSyncAuthMiddlewareAllowsValidToken(t *testing.T) {
	called := false
	h := SyncAuthMiddleware("secret-value-123456", true)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
		w.WriteHeader(http.StatusOK)
	}))
	req := httptest.NewRequest(http.MethodGet, "/state", nil)
	req.Header.Set("X-GoalFlow-Sync-Token", "secret-value-123456")
	rr := httptest.NewRecorder()
	h.ServeHTTP(rr, req)
	if !called || rr.Code != http.StatusOK {
		t.Fatalf("expected pass, called=%v code=%d", called, rr.Code)
	}
}