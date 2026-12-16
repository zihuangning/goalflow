package httpx

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"strings"
)

const (
	maxLogBodyRead = 8192
	maxLogFieldLen = 128
	maxLogJSONLen  = 2048
	maxLogListPrev = 3
)

var sensitiveLogKeys = map[string]struct{}{
	"authorization": {},
	"token":         {},
	"refreshtoken":  {},
	"refresh_token": {},
	"password":      {},
	"secret":        {},
	"session_key":   {},
	"sessionkey":    {},
	"openid":        {},
	"phone":         {},
	"accesstoken":   {},
	"access_token":  {},
}

func captureRequestLog(r *http.Request) (query interface{}, body interface{}) {
	query = sanitizeQuery(r.URL.Query())
	if r.Body == nil || r.Method == http.MethodGet || r.Method == http.MethodHead {
		return query, nil
	}
	raw, err := io.ReadAll(io.LimitReader(r.Body, maxLogBodyRead))
	if err != nil {
		body = map[string]interface{}{"read_error": err.Error()}
	} else {
		body = sanitizeJSONValue(raw)
	}
	r.Body = io.NopCloser(io.MultiReader(bytes.NewReader(raw), r.Body))
	return query, body
}

func sanitizeQuery(values map[string][]string) interface{} {
	if len(values) == 0 {
		return nil
	}
	out := make(map[string]interface{}, len(values))
	for k, vs := range values {
		if isSensitiveKey(k) {
			out[k] = "<redacted>"
			continue
		}
		if len(vs) == 1 {
			out[k] = truncateString(vs[0], maxLogFieldLen)
			continue
		}
		items := make([]string, 0, len(vs))
		for _, v := range vs {
			items = append(items, truncateString(v, maxLogFieldLen))
		}
		out[k] = items
	}
	return out
}

func sanitizeJSONValue(raw []byte) interface{} {
	raw = bytes.TrimSpace(raw)
	if len(raw) == 0 {
		return nil
	}
	var parsed interface{}
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return map[string]interface{}{"unparsed": true, "bytes": len(raw)}
	}
	return redactValue(parsed)
}

func summarizeResponseBody(raw []byte) interface{} {
	raw = bytes.TrimSpace(raw)
	if len(raw) == 0 {
		return nil
	}
	var env Envelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return truncateString(string(raw), maxLogJSONLen)
	}
	return map[string]interface{}{
		"code": env.Code,
		"msg":  truncateString(env.Msg, maxLogFieldLen),
		"data": redactValue(env.Data),
	}
}

func redactValue(v interface{}) interface{} {
	switch t := v.(type) {
	case map[string]interface{}:
		out := make(map[string]interface{}, len(t))
		for k, val := range t {
			if isSensitiveKey(k) {
				out[k] = "<redacted>"
				continue
			}
			out[k] = redactValue(val)
		}
		return out
	case []interface{}:
		preview := make([]interface{}, 0, min(len(t), maxLogListPrev))
		for i := 0; i < len(t) && i < maxLogListPrev; i++ {
			preview = append(preview, redactValue(t[i]))
		}
		if len(t) <= maxLogListPrev {
			return preview
		}
		return map[string]interface{}{
			"count":   len(t),
			"preview": preview,
		}
	case string:
		return truncateString(t, maxLogFieldLen)
	default:
		return t
	}
}

func isSensitiveKey(key string) bool {
	_, ok := sensitiveLogKeys[strings.ToLower(strings.TrimSpace(key))]
	return ok
}

func truncateString(s string, max int) string {
	if max <= 0 || len(s) <= max {
		return s
	}
	return s[:max] + "…"
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
