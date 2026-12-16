package httpx

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/zihuangning/goalflow/server/internal/infra/opsalert"
	"github.com/google/uuid"
)

type ctxKey string

const (
	CtxRequestID ctxKey = "request_id"
	CtxMemberID  ctxKey = "member_id"
	CtxLogger    ctxKey = "logger"
)

type Envelope struct {
	Code int         `json:"code"`
	Msg  string      `json:"msg"`
	Data interface{} `json:"data"`
}

type AppError struct {
	Code int
	Msg  string
}

func (e *AppError) Error() string { return e.Msg }

func Fail(code int, msg string) *AppError {
	return &AppError{Code: code, Msg: msg}
}

func FailValidation(msg string) *AppError {
	return Fail(Validation, msg)
}

// FailCode maps a catalog code to a localized AppError message.
func FailCode(code int) *AppError {
	if def, ok := ErrorCodeCatalog[code]; ok && def.DescriptionZH != "" {
		return &AppError{Code: code, Msg: def.DescriptionZH}
	}
	return &AppError{Code: code, Msg: "未知错误"}
}

func WriteOK(w http.ResponseWriter, data interface{}) {
	writeJSON(w, http.StatusOK, Envelope{Code: OK, Msg: "ok", Data: data})
}

func WriteErr(w http.ResponseWriter, err error) {
	var ae *AppError
	if errors.As(err, &ae) {
		status := http.StatusInternalServerError
		if definition, exists := ErrorCodeCatalog[ae.Code]; exists {
			status = definition.HTTPStatus
		}
		writeJSON(w, status, Envelope{Code: ae.Code, Msg: ae.Msg, Data: nil})
		return
	}
	slog.Error("http_write_unhandled_error", "err", err)
	writeJSON(w, http.StatusInternalServerError, Envelope{Code: Internal, Msg: "内部错误", Data: nil})
}

func writeJSON(w http.ResponseWriter, status int, body Envelope) {
	if tracker, ok := w.(interface{ SetEnvelopeCode(int) }); ok {
		tracker.SetEnvelopeCode(body.Code)
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func RequestIDMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rid := r.Header.Get("X-Request-ID")
		if rid == "" {
			rid = uuid.NewString()
		}
		w.Header().Set("X-Request-ID", rid)
		ctx := context.WithValue(r.Context(), CtxRequestID, rid)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// LocalDevCORSMiddleware allows Flutter web / local SPA to call the API from localhost origins.
func LocalDevCORSMiddleware(next http.Handler) http.Handler {
	const allowedHeaders = "Accept, Authorization, Content-Type, X-Request-ID, X-GoalFlow-Owner, If-Match, X-GoalFlow-Sync-Token"
	const allowedMethods = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if origin := r.Header.Get("Origin"); origin != "" && isLocalDevOrigin(origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Add("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Allow-Methods", allowedMethods)
			w.Header().Set("Access-Control-Allow-Headers", allowedHeaders)
			w.Header().Set("Access-Control-Max-Age", "86400")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func isLocalDevOrigin(origin string) bool {
	u, err := url.Parse(origin)
	if err != nil {
		return false
	}
	if u.Scheme != "http" && u.Scheme != "https" {
		return false
	}
	switch strings.ToLower(u.Hostname()) {
	case "localhost", "127.0.0.1", "::1":
		return true
	default:
		return false
	}
}

// AllowedOriginsCORSMiddleware enables browser cross-origin calls in prod when origins are configured.
func AllowedOriginsCORSMiddleware(allowedOrigins []string) func(http.Handler) http.Handler {
	allow := make(map[string]struct{}, len(allowedOrigins))
	for _, o := range allowedOrigins {
		o = strings.TrimSpace(o)
		if o != "" {
			allow[o] = struct{}{}
		}
	}
	const allowedHeaders = "Accept, Authorization, Content-Type, X-Request-ID, X-GoalFlow-Owner, If-Match, X-GoalFlow-Sync-Token"
	const allowedMethods = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			origin := r.Header.Get("Origin")
			if origin != "" {
				if _, ok := allow[origin]; ok {
					w.Header().Set("Access-Control-Allow-Origin", origin)
					w.Header().Add("Vary", "Origin")
					w.Header().Set("Access-Control-Allow-Credentials", "true")
					w.Header().Set("Access-Control-Allow-Methods", allowedMethods)
					w.Header().Set("Access-Control-Allow-Headers", allowedHeaders)
					w.Header().Set("Access-Control-Max-Age", "86400")
				}
			}
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func LoggerMiddleware(base *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			rid, _ := r.Context().Value(CtxRequestID).(string)
			logger := base.With("request_id", rid)
			reqQuery, reqBody := captureRequestLog(r)
			rw := &statusWriter{ResponseWriter: w, status: http.StatusOK}
			ctx := context.WithValue(r.Context(), CtxLogger, logger)
			req := r.WithContext(ctx)
			defer func() {
				member, _ := req.Context().Value(CtxMemberID).(string)
				logger.Info("http_request",
					"method", req.Method,
					"path", req.URL.Path,
					"status", rw.status,
					"latency_ms", time.Since(start).Milliseconds(),
					"member_id_hash", HashMember(member),
					"error_code", rw.errorCode,
					"req_query", reqQuery,
					"req_body", reqBody,
					"resp", summarizeResponseBody(rw.body.Bytes()),
				)
			}()
			next.ServeHTTP(rw, req)
		})
	}
}

func RecoverMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				logger, _ := r.Context().Value(CtxLogger).(*slog.Logger)
				if logger == nil {
					logger = slog.Default()
				}
				logger.Error("panic", "recover", rec)
				body := fmt.Sprintf("%s %s\npanic: %v", r.Method, r.URL.Path, rec)
				_ = opsalert.Default().Notify(r.Context(), "http_panic", "Go HTTP panic", body)
				WriteErr(w, Fail(Internal, "内部错误"))
			}
		}()
		next.ServeHTTP(w, r)
	})
}

func BodyLimitMiddleware(defaultMax int64, pathOverrides map[string]int64) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			maxBytes := defaultMax
			if pathOverrides != nil {
				if override, ok := pathOverrides[r.URL.Path]; ok && override > 0 {
					maxBytes = override
				}
			}
			if r.Body != nil && maxBytes > 0 {
				r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
			}
			next.ServeHTTP(w, r)
		})
	}
}

type statusWriter struct {
	http.ResponseWriter
	status      int
	errorCode   int
	wroteHeader bool
	body        bytes.Buffer
}

func (w *statusWriter) WriteHeader(code int) {
	if w.wroteHeader {
		return
	}
	w.wroteHeader = true
	w.status = code
	w.ResponseWriter.WriteHeader(code)
}

func (w *statusWriter) Write(body []byte) (int, error) {
	if !w.wroteHeader {
		w.WriteHeader(http.StatusOK)
	}
	if w.body.Len() < maxLogBodyRead {
		remaining := maxLogBodyRead - w.body.Len()
		if len(body) > remaining {
			_, _ = w.body.Write(body[:remaining])
		} else {
			_, _ = w.body.Write(body)
		}
	}
	return w.ResponseWriter.Write(body)
}

func (w *statusWriter) SetEnvelopeCode(code int) {
	w.errorCode = code
}

func WithLogger(ctx context.Context, logger *slog.Logger) context.Context {
	return context.WithValue(ctx, CtxLogger, logger)
}

func Logger(ctx context.Context) *slog.Logger {
	if logger, ok := ctx.Value(CtxLogger).(*slog.Logger); ok && logger != nil {
		return logger
	}
	return slog.Default()
}

func LogOp(ctx context.Context, op string, input interface{}, errorCode int, result interface{}, started time.Time) {
	Logger(ctx).InfoContext(ctx, "op_result",
		"op", op,
		"input", input,
		"error_code", errorCode,
		"result", result,
		"latency_ms", time.Since(started).Milliseconds(),
	)
}

func HashMember(id string) string {
	if id == "" {
		return ""
	}
	sum := sha256.Sum256([]byte(id))
	return "sha256:" + hex.EncodeToString(sum[:])[:8]
}

func MemberID(ctx context.Context) (string, error) {
	id, _ := ctx.Value(CtxMemberID).(string)
	if id == "" {
		return "", Fail(Unauthorized, "未授权")
	}
	return id, nil
}

func DecodeJSON(r *http.Request, dst interface{}) error {
	defer r.Body.Close()
	dec := json.NewDecoder(r.Body)
	if err := dec.Decode(dst); err != nil {
		return Fail(Validation, "请求体无效")
	}
	return nil
}

func DecodeStrictJSON(r *http.Request, dst interface{}) error {
	defer r.Body.Close()
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return Fail(Validation, "请求体无效")
	}
	var extra interface{}
	if err := dec.Decode(&extra); !errors.Is(err, io.EOF) {
		return Fail(Validation, "请求体只能包含一个 JSON 对象")
	}
	return nil
}
