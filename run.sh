#!/usr/bin/env bash
# Serve this folder locally at http://localhost:5173 (Ctrl+C to stop).
# Usage: ./run.sh [port]
set -e
PORT="${1:-5173}"
DIR="$(cd "$(dirname "$0")" && pwd)"
echo "unwrap me → http://localhost:$PORT"
exec python3 -m http.server "$PORT" --bind 127.0.0.1 -d "$DIR"
