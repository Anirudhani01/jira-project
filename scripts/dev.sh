#!/usr/bin/env bash
# Start (or stop) the whole local stack: Docker (Colima), PostgreSQL, Redis, Mailpit,
# migrations, the API, the outbox worker and the frontend.
#
#   scripts/dev.sh            start everything (in the background) and print the URLs
#   scripts/dev.sh stop       stop the API, worker and frontend, then the containers
#   scripts/dev.sh status     show what is running
#   scripts/dev.sh logs       follow the API, worker and frontend logs
#
# Options (environment variables):
#   BACKEND_PORT=7001   API port (7000 is taken by macOS Control Center)
#   FRONTEND_PORT=5174  frontend port (must match APP_BASE_URL in .env)
#   SKIP_MIGRATE=1      do not run `alembic upgrade head`
#   KEEP_DOCKER=1       with `stop`: leave the containers running
#
# Always uses the LOCAL database, even though .env may point DATABASE_URL at a hosted one.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT/.tmp/dev"
CONTAINERS=(jira-project-postgres-1 jira-project-redis-1 jira-project-mailpit-1)
SERVICES=(backend worker frontend)

say() { printf '\033[36m==>\033[0m %s\n' "$*"; }
die() { printf '\033[31mError:\033[0m %s\n' "$*" >&2; exit 1; }

kill_tree() {  # kill_tree <pid>: the process and all its descendants
  local child
  for child in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$child"; done
  kill -TERM "$1" 2>/dev/null || true
}

pid_of() { cat "$RUN_DIR/$1.pid" 2>/dev/null || true; }
is_running() { local pid; pid="$(pid_of "$1")"; [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; }

stop_services() {
  for name in "${SERVICES[@]}"; do
    if is_running "$name"; then
      say "Stopping $name"
      kill_tree "$(pid_of "$name")"
    fi
    rm -f "$RUN_DIR/$name.pid"
  done
}

cmd_stop() {
  stop_services
  if [[ "${KEEP_DOCKER:-0}" != 1 ]] && command -v docker >/dev/null && docker info >/dev/null 2>&1; then
    say "Stopping containers"
    docker stop "${CONTAINERS[@]}" >/dev/null 2>&1 || true
  fi
  say "Stopped."
}

cmd_status() {
  for name in "${SERVICES[@]}"; do
    if is_running "$name"; then echo "  $name: running (pid $(pid_of "$name"))"; else echo "  $name: stopped"; fi
  done
  docker ps --format '  {{.Names}}: {{.Status}}' 2>/dev/null | grep jira-project || echo "  containers: not running"
}

cmd_logs() {
  mkdir -p "$RUN_DIR"
  touch "$RUN_DIR"/{backend,worker,frontend}.log
  tail -n 30 -f "$RUN_DIR"/{backend,worker,frontend}.log
}

wait_for() {  # wait_for <label> <seconds> <command...>
  local label="$1" seconds="$2"; shift 2
  for _ in $(seq "$seconds"); do
    if "$@" >/dev/null 2>&1; then return 0; fi
    sleep 1
  done
  die "$label did not become ready in ${seconds}s (logs: $RUN_DIR)"
}

cmd_start() {
  cd "$ROOT"
  [[ -f .env ]] || die ".env not found (copy docs/local-dev.env to .env)"
  [[ -d backend/venv ]] || die "backend/venv missing: run 'make install' first"
  [[ -d frontend/node_modules ]] || die "frontend/node_modules missing: run 'make install' first"
  local node_pin; node_pin="$(tr -d ' \n\r' < .nvmrc)"
  [[ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)" == "$node_pin" ]] \
    || die "Node.js $node_pin.x required (.nvmrc), found $(node -v 2>/dev/null || echo none)"
  mkdir -p "$RUN_DIR"

  # --- Docker -------------------------------------------------------------------
  if ! docker info >/dev/null 2>&1; then
    command -v colima >/dev/null || die "Docker is not running and colima is not installed"
    say "Starting Colima"
    colima start
  fi
  local missing=0
  for c in "${CONTAINERS[@]}"; do docker inspect "$c" >/dev/null 2>&1 || missing=1; done
  if [[ "$missing" == 1 ]]; then
    say "Creating containers (make infra-up)"
    make infra-up
  else
    say "Starting containers"
    docker start "${CONTAINERS[@]}" >/dev/null
  fi
  wait_for "PostgreSQL" 60 docker exec jira-project-postgres-1 pg_isready -U postgres
  wait_for "Redis" 30 docker exec jira-project-redis-1 redis-cli ping

  # --- Environment: .env, then force everything onto the local stack --------------
  set -a; # shellcheck disable=SC1091
  . ./.env; set +a
  unset PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE VIRTUAL_ENV
  export PGSSLMODE=disable
  local pg_port redis_port
  pg_port="$(docker port jira-project-postgres-1 5432/tcp | head -1 | sed 's/.*://')"
  redis_port="$(docker port jira-project-redis-1 6379/tcp | head -1 | sed 's/.*://')"
  export DATABASE_URL="postgresql+asyncpg://app_rw:${APP_RW_PASSWORD}@localhost:${pg_port}/jira"
  export WORKER_DATABASE_URL="postgresql+asyncpg://app_worker:${APP_WORKER_PASSWORD}@localhost:${pg_port}/jira"
  export RETENTION_DATABASE_URL="postgresql+asyncpg://app_retention:${APP_RETENTION_PASSWORD}@localhost:${pg_port}/jira"
  export MIGRATION_DATABASE_URL="postgresql+asyncpg://app_owner:${APP_OWNER_PASSWORD}@localhost:${pg_port}/jira"
  export REDIS_URL="redis://localhost:${redis_port}/0"
  for var in DATABASE_URL WORKER_DATABASE_URL RETENTION_DATABASE_URL MIGRATION_DATABASE_URL; do
    [[ "${!var}" == *@localhost:* ]] || die "$var does not point at localhost; refusing to start"
  done

  local backend_port="${BACKEND_PORT:-7001}" frontend_port="${FRONTEND_PORT:-5174}"
  export VITE_BACKEND_URL="http://127.0.0.1:${backend_port}"
  [[ "$APP_BASE_URL" == *":${frontend_port}" ]] \
    || say "Warning: APP_BASE_URL is $APP_BASE_URL but the frontend runs on :$frontend_port (writes will be rejected)"
  for port in "$backend_port" "$frontend_port"; do
    if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
      die "port $port is already in use (run 'scripts/dev.sh stop', or set BACKEND_PORT / FRONTEND_PORT)"
    fi
  done

  local uv=(env -u VIRTUAL_ENV UV_PROJECT_ENVIRONMENT=venv uv)

  # --- Migrations -----------------------------------------------------------------
  if [[ "${SKIP_MIGRATE:-0}" != 1 ]]; then
    say "Applying migrations to the local database"
    (cd backend && "${uv[@]}" run alembic upgrade head)
  fi

  # --- API, worker, frontend --------------------------------------------------------
  stop_services
  say "Starting API on :$backend_port"
  (cd backend && exec "${uv[@]}" run uvicorn app.main:create_app --factory --reload \
      --no-access-log --host 127.0.0.1 --port "$backend_port") > "$RUN_DIR/backend.log" 2>&1 < /dev/null &
  echo $! > "$RUN_DIR/backend.pid"
  say "Starting worker"
  (cd backend && exec "${uv[@]}" run python -m app.worker) > "$RUN_DIR/worker.log" 2>&1 < /dev/null &
  echo $! > "$RUN_DIR/worker.pid"
  say "Starting frontend on :$frontend_port"
  (cd frontend && exec pnpm exec vite --port "$frontend_port" --strictPort) > "$RUN_DIR/frontend.log" 2>&1 < /dev/null &
  echo $! > "$RUN_DIR/frontend.pid"

  wait_for "API" 60 curl -fsS "http://127.0.0.1:${backend_port}/healthz"
  wait_for "Frontend" 60 curl -fsS "http://localhost:${frontend_port}/"
  is_running worker || die "worker exited (see $RUN_DIR/worker.log)"

  cat <<EOF

  App       http://localhost:${frontend_port}
  API       http://127.0.0.1:${backend_port}  (docs: /docs)
  Mailpit   http://localhost:8025
  Logs      scripts/dev.sh logs   ($RUN_DIR)
  Stop      scripts/dev.sh stop

EOF
}

case "${1:-start}" in
  start) cmd_start ;;
  stop) cmd_stop ;;
  status) cmd_status ;;
  logs) cmd_logs ;;
  restart) cmd_stop; cmd_start ;;
  *) die "usage: scripts/dev.sh [start|stop|restart|status|logs]" ;;
esac
