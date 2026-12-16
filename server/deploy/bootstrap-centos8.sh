#!/usr/bin/env bash
# CentOS 8+ / Rocky / Alma / RHEL-family: install Docker → optional git clone → compose smoke.
# 完整文档（git/密钥/三条路径）：deploy/centos8-bootstrap-guide.md
#
# Run from an existing checkout (skip clone):
#   cd /path/to/wechat_fitness/server
#   sudo ./deploy/bootstrap-centos8.sh --skip-clone --mode local
#   sudo ./deploy/bootstrap-centos8.sh --skip-clone --mode prod-smoke
#
# Fresh host (clone then smoke):
#   sudo ./deploy/bootstrap-centos8.sh --repo-url 'https://github.com/YOU/wechat_fitness.git' --mode local
#
# After install, non-root users need `docker` group membership (script adds $SUDO_USER).
set -euo pipefail

MODE="local"
SKIP_DOCKER=0
SKIP_CLONE=0
REPO_URL=""
CLONE_DIR="${ZHIXING_CLONE_DIR:-/opt/wechat_fitness}"
BRANCH="${ZHIXING_BRANCH:-main}"
HEALTH_URL="http://127.0.0.1:8081/healthz"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

usage() {
  sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
  cat <<'EOF'

Options:
  --mode local|prod-smoke   local = server/docker-compose.yml (APP_ENV=local)
                            prod-smoke = deploy/docker-compose.prod.yml + .env.prod.smoke
  --repo-url URL            git clone source (required unless --skip-clone)
  --clone-dir PATH          default /opt/wechat_fitness
  --branch NAME             default main
  --skip-docker-install     assume docker compose plugin already works
  --skip-clone              use this server/ tree (default if go.mod present here)
  -h, --help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode)
      MODE="${2:?}"
      shift 2
      ;;
    --repo-url)
      REPO_URL="${2:?}"
      shift 2
      ;;
    --clone-dir)
      CLONE_DIR="${2:?}"
      shift 2
      ;;
    --branch)
      BRANCH="${2:?}"
      shift 2
      ;;
    --skip-docker-install)
      SKIP_DOCKER=1
      shift
      ;;
    --skip-clone)
      SKIP_CLONE=1
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if [[ "${MODE}" != "local" && "${MODE}" != "prod-smoke" ]]; then
  echo "Invalid --mode ${MODE} (use local or prod-smoke)" >&2
  exit 2
fi

if [[ -f "${SERVER_ROOT}/go.mod" && -z "${REPO_URL}" ]]; then
  SKIP_CLONE=1
elif [[ -n "${REPO_URL}" && "${SKIP_CLONE}" -eq 0 ]]; then
  echo "==> --repo-url set: will clone/update ${CLONE_DIR} (ignores incidental local go.mod unless --skip-clone)."
fi

run_root() {
  if [[ "$(id -u)" -eq 0 ]]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$@"
  else
    echo "Need root or sudo to install packages." >&2
    exit 1
  fi
}

detect_os() {
  if [[ -f /etc/os-release ]]; then
    # shellcheck disable=SC1091
    . /etc/os-release
    echo "${ID:-unknown} ${VERSION_ID:-}"
  else
    echo "unknown"
  fi
}

install_docker_centos() {
  local id ver
  id="$(. /etc/os-release; echo "${ID}")"
  ver="$(. /etc/os-release; echo "${VERSION_ID%%.*}")"
  case "${id}" in
    centos | rocky | almalinux | rhel | ol | alinux | anolis)
      if [[ "${ver}" -lt 8 ]]; then
        echo "Unsupported ${id} ${VERSION_ID}: need 8+" >&2
        exit 1
      fi
      ;;
    *)
      echo "WARN: untested OS (${id}); proceeding with centos Docker CE repo." >&2
      ;;
  esac

  run_root dnf -y install dnf-plugins-core git curl
  if ! run_root dnf repolist | grep -q docker-ce-stable; then
    run_root dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
  fi
  run_root dnf -y install docker-ce docker-ce-cli containerd.io docker-compose-plugin
  run_root systemctl enable --now docker

  local target_user="${SUDO_USER:-${USER}}"
  if [[ -n "${target_user}" && "${target_user}" != root ]]; then
    run_root usermod -aG docker "${target_user}" || true
    echo "Added ${target_user} to group docker (log out/in if docker permission denied)."
  fi
}

ensure_docker() {
  if docker compose version >/dev/null 2>&1; then
    return 0
  fi
  if [[ "${SKIP_DOCKER}" -eq 1 ]]; then
    echo "docker compose not found and --skip-docker-install set." >&2
    exit 1
  fi
  echo "==> installing Docker Engine + compose plugin (dnf)"
  install_docker_centos
  if ! docker compose version >/dev/null 2>&1; then
    echo "docker compose still missing after install." >&2
    exit 1
  fi
}

clone_repo() {
  if [[ "${SKIP_CLONE}" -eq 1 ]]; then
    return 0
  fi
  if [[ -z "${REPO_URL}" ]]; then
    echo "--repo-url is required unless --skip-clone or running inside server/." >&2
    exit 2
  fi
  run_root mkdir -p "$(dirname "${CLONE_DIR}")"
  if [[ -d "${CLONE_DIR}/.git" ]]; then
    echo "==> git pull ${CLONE_DIR}"
    git -C "${CLONE_DIR}" fetch --depth 1 origin "${BRANCH}"
    git -C "${CLONE_DIR}" checkout "${BRANCH}"
    git -C "${CLONE_DIR}" pull --ff-only origin "${BRANCH}" || true
  else
    echo "==> git clone ${REPO_URL} -> ${CLONE_DIR}"
    git clone --depth 1 --branch "${BRANCH}" "${REPO_URL}" "${CLONE_DIR}"
  fi
  SERVER_ROOT="${CLONE_DIR}/server"
  fix_clone_ownership
}

fix_clone_ownership() {
  if [[ "${SKIP_CLONE}" -eq 1 ]]; then
    return 0
  fi
  if [[ "$(id -u)" -eq 0 && -n "${SUDO_USER:-}" && "${SUDO_USER}" != root && -d "${CLONE_DIR}" ]]; then
    echo "==> chown ${SUDO_USER} ${CLONE_DIR}"
    chown -R "${SUDO_USER}:${SUDO_USER}" "${CLONE_DIR}" || true
  fi
}

wait_healthz() {
  local url="${1}"
  echo "==> waiting for ${url}"
  for _ in {1..30}; do
    if curl -fsS "${url}" >/dev/null 2>&1; then
      curl -fsS "${url}"
      echo
      echo "OK ${url}"
      return 0
    fi
    sleep 2
  done
  echo "FAIL: ${url} not ready after 60s" >&2
  return 1
}

compose_up() {
  cd "${SERVER_ROOT}"
  case "${MODE}" in
    local)
      echo "==> docker compose (local dev stack)"
      docker compose -f "${SERVER_ROOT}/deploy/docker-compose.local.yml" up -d --build
      wait_healthz "${HEALTH_URL}" || {
        docker compose logs --tail=80 api
        exit 1
      }
      ;;
    prod-smoke)
      local smoke_env="${SERVER_ROOT}/deploy/.env.prod.smoke"
      local compose_file="${SERVER_ROOT}/deploy/docker-compose.prod.yml"
      if [[ ! -f "${smoke_env}" ]]; then
        echo "Missing ${smoke_env}" >&2
        exit 1
      fi
      echo "==> docker compose prod + smoke overrides (SMS_ALLOW_NO_GATEWAY)"
      docker compose -f "${compose_file}" --env-file "${smoke_env}" up -d --build
      wait_healthz "${HEALTH_URL}" || {
        docker compose -f "${compose_file}" --env-file "${smoke_env}" logs --tail=80 api
        exit 1
      }
      echo "NOTE: prod-smoke uses noop SMS; checks.sms=degraded — not for real users."
      ;;
  esac
}

main() {
  echo "==> OS: $(detect_os)"
  ensure_docker
  clone_repo
  if [[ ! -f "${SERVER_ROOT}/go.mod" ]]; then
    echo "server tree not found at ${SERVER_ROOT}" >&2
    exit 1
  fi
  # Re-anchor deploy paths after clone
  SCRIPT_DIR="${SERVER_ROOT}/deploy"
  compose_up
  echo "==> done (mode=${MODE})"
}

main