#!/usr/bin/env bash
# Redis daily backup — run from repo server/ directory (same cwd as deploy.sh):
#   ./deploy/redis-backup.sh
# Cron example (03:20 Asia/Shanghai, host crontab of a user with docker access):
#   20 3 * * * cd /path/to/wechat_fitness/server && ./deploy/redis-backup.sh >> /var/log/zhixing-redis-backup.log 2>&1
#
# Strategy: BGSAVE into dump.rdb (redis:7-alpine, appendonly yes), wait until
# rdb_bgsave_in_progress=0 and LASTSAVE advances, docker cp the snapshot out,
# verify the RDB magic header, then prune copies older than RETENTION_DAYS.
# The ea_redis volume survives rebuilds; this script is the off-container backup.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.prod.yml"
ENV_FILE="${SCRIPT_DIR}/.env.prod"
BACKUP_DIR="${REDIS_BACKUP_DIR:-${SERVER_ROOT}/backups/redis}"
RETENTION_DAYS="${REDIS_BACKUP_RETENTION_DAYS:-14}"
REDIS_SERVICE="${REDIS_SERVICE:-redis}"

compose_args=(-f "${COMPOSE_FILE}")
if [[ -f "${ENV_FILE}" ]]; then
  compose_args+=(--env-file "${ENV_FILE}")
fi

redis_cli() {
  docker compose "${compose_args[@]}" exec -T "${REDIS_SERVICE}" redis-cli "$@"
}

umask 077
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"
cd "${SERVER_ROOT}"

STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="${BACKUP_DIR}/redis-${STAMP}.rdb"

exec 9>"${BACKUP_DIR}/.redis-backup.lock"
flock -n 9 || { echo "another backup is running; skip"; exit 0; }

echo "==> BGSAVE"
LAST_BEFORE="$(redis_cli LASTSAVE)"
redis_cli BGSAVE

echo "==> waiting for snapshot to finish"
for _ in {1..60}; do
  sleep 2
  IN_PROGRESS="$(redis_cli INFO persistence | tr -d '\r' | awk -F: '/^rdb_bgsave_in_progress/ {print $2}')"
  LAST_NOW="$(redis_cli LASTSAVE)"
  if [[ "${IN_PROGRESS}" == "0" && "${LAST_NOW}" != "${LAST_BEFORE}" ]]; then
    break
  fi
done
if [[ "${IN_PROGRESS:-1}" != "0" || "${LAST_NOW:-${LAST_BEFORE}}" == "${LAST_BEFORE}" ]]; then
  echo "FAIL: BGSAVE did not complete/advance LASTSAVE within 120s" >&2
  exit 1
fi

CONTAINER_ID="$(docker compose "${compose_args[@]}" ps -q "${REDIS_SERVICE}")"
docker cp "${CONTAINER_ID}:/data/dump.rdb" "${DEST}"
chmod 600 "${DEST}"

# Minimal RDB sanity: header must start with the REDIS magic.
if ! head -c 5 "${DEST}" | grep -q '^REDIS'; then
  echo "FAIL: ${DEST} is not a valid RDB (no REDIS magic header)" >&2
  rm -f "${DEST}"
  exit 1
fi
echo "OK  ${DEST} ($(stat -c%s "${DEST}" 2>/dev/null || echo '?') bytes)"

echo "==> pruning backups older than ${RETENTION_DAYS} days"
find "${BACKUP_DIR}" -name 'redis-*.rdb' -mtime +"${RETENTION_DAYS}" -delete
ls -1t "${BACKUP_DIR}"/redis-*.rdb 2>/dev/null | head -n 5 || true
echo "done."
