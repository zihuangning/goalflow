#!/usr/bin/env bash
# Run on ECS from repo server/ directory:
#   ./deploy/deploy.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.prod.yml"
ENV_FILE="${SCRIPT_DIR}/.env.prod"

cd "${SERVER_ROOT}"

compose_args=(-f "${COMPOSE_FILE}")
if [[ -f "${ENV_FILE}" ]]; then
  compose_args+=(--env-file "${ENV_FILE}")
else
  echo "No ${ENV_FILE}; using /app/config/prod.json in image (secrets may be committed there)."
fi

echo "==> docker compose build"
docker compose "${compose_args[@]}" build

echo "==> docker compose up -d"
docker compose "${compose_args[@]}" up -d

echo "==> health check (local)"
for i in {1..30}; do
  if curl -fsS "http://127.0.0.1:8081/healthz" >/dev/null; then
    echo "OK /healthz"
    exit 0
  fi
  sleep 2
done

echo "FAIL: /healthz not ready after 60s" >&2
docker compose "${compose_args[@]}" logs --tail=80 api
exit 1
