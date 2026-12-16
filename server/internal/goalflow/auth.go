package goalflow

import (
	"crypto/subtle"
	"net/http"
	"strings"

	"github.com/zihuangning/goalflow/server/internal/platform/httpx"
)

// SyncAuthMiddleware gates /state when prodSyncSecret is set (prod deployments).
func SyncAuthMiddleware(prodSyncSecret string, prod bool) func(http.Handler) http.Handler {
	secret := strings.TrimSpace(prodSyncSecret)
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if !prod || secret == "" {
				next.ServeHTTP(w, r)
				return
			}
			tok := strings.TrimSpace(r.Header.Get("X-GoalFlow-Sync-Token"))
			if subtle.ConstantTimeCompare([]byte(tok), []byte(secret)) != 1 {
				httpx.WriteErr(w, httpx.Fail(httpx.Unauthorized, "同步凭证无效或未提供"))
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}