#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_FILE="$ROOT_DIR/.logs/housekeeping.pid"

if [[ ! -f "$PID_FILE" ]]; then
  echo "No PID file found. App is likely not running."
  exit 0
fi

pid="$(cat "$PID_FILE" 2>/dev/null || true)"
if [[ -z "$pid" ]]; then
  rm -f "$PID_FILE"
  echo "PID file was empty and has been removed."
  exit 0
fi

if kill -0 "$pid" 2>/dev/null; then
  kill "$pid"
  echo "Stopped Housekeeping (PID: $pid)."
else
  echo "Process $pid not running."
fi

rm -f "$PID_FILE"
