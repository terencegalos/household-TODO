#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST="${HOUSEKEEPING_HOST:-0.0.0.0}"
PORT="${HOUSEKEEPING_PORT:-3000}"
LOG_DIR="$ROOT_DIR/.logs"
PID_FILE="$LOG_DIR/housekeeping.pid"
LOG_FILE="$LOG_DIR/housekeeping.log"

mkdir -p "$LOG_DIR"
cd "$ROOT_DIR"

if [[ -f "$PID_FILE" ]]; then
  existing_pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -n "$existing_pid" ]] && kill -0 "$existing_pid" 2>/dev/null; then
    echo "Housekeeping already running (PID: $existing_pid)."
    exit 0
  fi
  rm -f "$PID_FILE"
fi

if command -v ss >/dev/null 2>&1 && ss -ltn | awk '{print $4}' | grep -qE ":${PORT}$"; then
  echo "Port $PORT is already in use; skipping auto-start."
  exit 0
fi

if [[ ! -d "$ROOT_DIR/.next" ]]; then
  echo "No production build found. Running build..."
  npm run build
fi

echo "Starting Housekeeping on $HOST:$PORT"
nohup npm run start -- --hostname "$HOST" --port "$PORT" >"$LOG_FILE" 2>&1 &
new_pid=$!
echo "$new_pid" > "$PID_FILE"

echo "Started (PID: $new_pid). Logs: $LOG_FILE"
