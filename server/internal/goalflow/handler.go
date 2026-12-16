package goalflow

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
	"github.com/go-chi/chi/v5"
)

const ownerHeader = "X-GoalFlow-Owner"

type API struct {
	Store          *Store
	SyncSecret     string
	ProdEnv        bool
}

func (a *API) Routes(r chi.Router) {
	r.Get("/healthz", a.healthz)
	r.Get("/readyz", a.readyz)
	r.Route("/api/v1/goalflow", func(r chi.Router) {
		r.Use(SyncAuthMiddleware(a.SyncSecret, a.ProdEnv))
		r.Get("/state", a.getState)
		r.Put("/state", a.putState)
	})
}

func (a *API) healthz(w http.ResponseWriter, _ *http.Request) {
	httpx.WriteOK(w, map[string]string{"service": "goalflow-api", "status": "ok"})
}

func (a *API) readyz(w http.ResponseWriter, r *http.Request) {
	if a.Store == nil || a.Store.rdb == nil {
		httpx.WriteErr(w, httpx.FailCode(httpx.Internal))
		return
	}
	if err := a.Store.rdb.Ping(r.Context()).Err(); err != nil {
		httpx.Logger(r.Context()).Error("readyz_redis_ping", "err", err.Error())
		httpx.WriteErr(w, httpx.FailCode(httpx.Internal))
		return
	}
	httpx.WriteOK(w, map[string]string{"status": "ready"})
}

type putBody struct {
	IfRevision   *int64          `json:"ifRevision"`
	Workflows    json.RawMessage `json:"workflows"`
	WorkflowsBak json.RawMessage `json:"workflowsBak,omitempty"`
	Meta         json.RawMessage `json:"meta"`
}

func ownerFrom(r *http.Request) string {
	if h := strings.TrimSpace(r.Header.Get(ownerHeader)); h != "" {
		return h
	}
	if q := strings.TrimSpace(r.URL.Query().Get("owner")); q != "" {
		return q
	}
	return ""
}

func parseIfMatchRevision(h string) (int64, error) {
	s := strings.TrimSpace(h)
	if s == "*" {
		return 0, errors.New("invalid If-Match")
	}
	if strings.HasPrefix(s, "W/") {
		s = strings.TrimPrefix(s, "W/")
	}
	s = strings.Trim(s, `"`)
	if s == "" {
		return 0, errors.New("invalid If-Match")
	}
	v, err := strconv.ParseInt(s, 10, 64)
	if err != nil || v < 0 {
		return 0, errors.New("invalid If-Match")
	}
	return v, nil
}

func (a *API) getState(w http.ResponseWriter, r *http.Request) {
	owner := ownerFrom(r)
	if owner == "" {
		httpx.WriteErr(w, httpx.FailValidation("缺少拥有者：请求头 "+ownerHeader+" 或 ?owner="))
		return
	}
	blob, err := a.Store.Get(r.Context(), owner)
	if err != nil {
		httpx.Logger(r.Context()).Error("goalflow_get_state", "err", err.Error())
		httpx.WriteErr(w, httpx.FailCode(httpx.Internal))
		return
	}
	httpx.WriteOK(w, blob)
}

func (a *API) putState(w http.ResponseWriter, r *http.Request) {
	owner := ownerFrom(r)
	if owner == "" {
		httpx.WriteErr(w, httpx.FailValidation("缺少拥有者：请求头 "+ownerHeader+" 或 ?owner="))
		return
	}
	raw, err := io.ReadAll(io.LimitReader(r.Body, 8<<20))
	if err != nil {
		httpx.WriteErr(w, httpx.FailValidation("读取请求体失败"))
		return
	}
	var body putBody
	if err := json.Unmarshal(raw, &body); err != nil {
		httpx.WriteErr(w, httpx.FailValidation("JSON 无效"))
		return
	}
	if body.Workflows == nil {
		httpx.WriteErr(w, httpx.FailValidation("缺少 workflows"))
		return
	}
	if body.Meta == nil {
		httpx.WriteErr(w, httpx.FailValidation("缺少 meta"))
		return
	}
	base := int64(-1)
	if body.IfRevision != nil {
		base = *body.IfRevision
		if base < -1 {
			httpx.WriteErr(w, httpx.FailValidation("ifRevision 无效"))
			return
		}
	} else if h := r.Header.Get("If-Match"); h != "" {
		v, err := parseIfMatchRevision(h)
		if err != nil {
			httpx.WriteErr(w, httpx.FailValidation("If-Match 无效"))
			return
		}
		base = v
	}
	out, err := a.Store.Put(r.Context(), owner, base, ClientBlob{
		Workflows:    body.Workflows,
		WorkflowsBak: body.WorkflowsBak,
		Meta:         body.Meta,
	})
	if err != nil {
		var ce *ConflictError
		if errors.As(err, &ce) {
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			w.WriteHeader(http.StatusConflict)
			_ = json.NewEncoder(w).Encode(map[string]interface{}{
				"code": 40950,
				"msg":  "数据版本冲突，请先拉取再提交",
				"data": map[string]int64{"serverRevision": ce.Current},
			})
			return
		}
		if strings.Contains(err.Error(), "owner exceeds") {
			httpx.WriteErr(w, httpx.FailValidation(err.Error()))
			return
		}
		httpx.Logger(r.Context()).Error("goalflow_put_state", "err", err.Error())
		httpx.WriteErr(w, httpx.FailCode(httpx.Internal))
		return
	}
	httpx.WriteOK(w, map[string]interface{}{
		"serverRevision": out.ServerRevision,
		"updatedAt":      out.UpdatedAt,
	})
}
