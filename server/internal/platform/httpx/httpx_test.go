package httpx

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func decodeLogLine(t *testing.T, raw string) map[string]interface{} {
	t.Helper()
	lines := strings.Split(strings.TrimSpace(raw), "\n")
	var entry map[string]interface{}
	if err := json.Unmarshal([]byte(lines[len(lines)-1]), &entry); err != nil {
		t.Fatalf("decode log %q: %v", raw, err)
	}
	return entry
}

func TestLoggerMiddlewareCapturesEnvelopeErrorCode(t *testing.T) {
	var logs bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&logs, nil))
	handler := RequestIDMiddleware(LoggerMiddleware(logger)(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		WriteErr(w, Fail(Validation, "bad input"))
	})))
	w := httptest.NewRecorder()

	handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/test", nil))

	entry := decodeLogLine(t, logs.String())
	if entry["msg"] != "http_request" || entry["error_code"] != float64(Validation) {
		t.Fatalf("unexpected access log: %#v", entry)
	}
	if entry["status"] != float64(http.StatusBadRequest) {
		t.Fatalf("status=%v", entry["status"])
	}
}

func TestRecoverWritesInternalCodeAndSingleHeader(t *testing.T) {
	var logs bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&logs, nil))
	handler := RequestIDMiddleware(LoggerMiddleware(logger)(RecoverMiddleware(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {
		panic("boom")
	}))))
	w := httptest.NewRecorder()

	handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/panic", nil))

	var envelope Envelope
	if err := json.Unmarshal(w.Body.Bytes(), &envelope); err != nil {
		t.Fatal(err)
	}
	if envelope.Code != Internal || w.Code != http.StatusInternalServerError {
		t.Fatalf("response code=%d HTTP=%d body=%s", envelope.Code, w.Code, w.Body.String())
	}
	entry := decodeLogLine(t, logs.String())
	if entry["error_code"] != float64(Internal) {
		t.Fatalf("access log: %#v", entry)
	}
}

func TestStatusWriterIgnoresDuplicateWriteHeader(t *testing.T) {
	recorder := httptest.NewRecorder()
	writer := &statusWriter{ResponseWriter: recorder, status: http.StatusOK}
	writer.WriteHeader(http.StatusAccepted)
	writer.WriteHeader(http.StatusInternalServerError)
	if recorder.Code != http.StatusAccepted || writer.status != http.StatusAccepted {
		t.Fatalf("status recorder=%d writer=%d", recorder.Code, writer.status)
	}
}

func TestLocalDevCORSPreflight(t *testing.T) {
	handler := LocalDevCORSMiddleware(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusTeapot)
	}))
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodOptions, "/api/v1/auth/dev", nil)
	req.Header.Set("Origin", "http://localhost:55571")
	req.Header.Set("Access-Control-Request-Method", "POST")
	req.Header.Set("Access-Control-Request-Headers", "content-type")

	handler.ServeHTTP(w, req)

	if w.Code != http.StatusNoContent {
		t.Fatalf("status=%d body=%s", w.Code, w.Body.String())
	}
	if got := w.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:55571" {
		t.Fatalf("allow-origin=%q", got)
	}
	if got := w.Header().Get("Access-Control-Allow-Headers"); !strings.Contains(got, "Content-Type") {
		t.Fatalf("allow-headers=%q", got)
	}
}

func TestLocalDevCORSRejectsUnknownOrigin(t *testing.T) {
	called := false
	handler := LocalDevCORSMiddleware(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		called = true
		w.WriteHeader(http.StatusOK)
	}))
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/dev", nil)
	req.Header.Set("Origin", "https://evil.example")

	handler.ServeHTTP(w, req)

	if called != true {
		t.Fatal("expected handler to run for non-local origin without CORS headers")
	}
	if w.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatalf("unexpected allow-origin=%q", w.Header().Get("Access-Control-Allow-Origin"))
	}
}
