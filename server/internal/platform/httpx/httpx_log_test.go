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

func TestLoggerMiddlewareLogsRequestAndResponse(t *testing.T) {
	var logs bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&logs, nil))
	handler := RequestIDMiddleware(LoggerMiddleware(logger)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var in map[string]interface{}
		_ = DecodeJSON(r, &in)
		WriteOK(w, map[string]interface{}{"echo": in["name"]})
	})))
	body := `{"name":"demo","token":"secret"}`
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/test?q=1", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")

	handler.ServeHTTP(w, req)

	entry := decodeLogLine(t, logs.String())
	if entry["msg"] != "http_request" {
		t.Fatalf("msg=%v", entry["msg"])
	}
	reqBody, ok := entry["req_body"].(map[string]interface{})
	if !ok {
		t.Fatalf("req_body=%#v", entry["req_body"])
	}
	if reqBody["name"] != "demo" || reqBody["token"] != "<redacted>" {
		t.Fatalf("req_body=%#v", reqBody)
	}
	resp, ok := entry["resp"].(map[string]interface{})
	if !ok {
		t.Fatalf("resp=%#v", entry["resp"])
	}
	if resp["code"] != float64(OK) {
		t.Fatalf("resp=%#v", resp)
	}
	data, ok := resp["data"].(map[string]interface{})
	if !ok || data["echo"] != "demo" {
		t.Fatalf("resp data=%#v", resp["data"])
	}
}

func TestSanitizeQueryRedactsSensitiveKeys(t *testing.T) {
	out := sanitizeQuery(map[string][]string{
		"page":  {"1"},
		"token": {"abc"},
	}).(map[string]interface{})
	if out["page"] != "1" || out["token"] != "<redacted>" {
		t.Fatalf("out=%#v", out)
	}
}

func TestSummarizeResponseBodyInvalidJSON(t *testing.T) {
	got := summarizeResponseBody([]byte("not-json"))
	if got != "not-json" {
		t.Fatalf("got=%v", got)
	}
}

func TestCaptureRequestLogRestoresBody(t *testing.T) {
	payload := `{"ok":true}`
	req := httptest.NewRequest(http.MethodPost, "/x", strings.NewReader(payload))
	_, body := captureRequestLog(req)
	if body.(map[string]interface{})["ok"] != true {
		t.Fatalf("body=%#v", body)
	}
	var dst map[string]bool
	if err := json.NewDecoder(req.Body).Decode(&dst); err != nil || !dst["ok"] {
		t.Fatalf("restored body err=%v dst=%#v", err, dst)
	}
}
