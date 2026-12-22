#!/usr/bin/env bash
# Run unwrap me locally at http://localhost:5173 (Ctrl+C to stop).
# Usage: ./run.sh [port]
# Needs Node 22+. Logins come from .env (copy .env.example if it's missing).
set -e
PORT="${1:-5173}"
cd "$(dirname "$0")"
if [ ! -f .env ]; then echo "no .env yet: copy .env.example to .env and fill it in"; exit 1; fi
[ -d node_modules ] || npm install --no-fund --no-audit
# --watch: restarts by itself when the server code changes, so it never runs an old copy
exec node --watch --env-file-if-exists=.env dev.mjs "$PORT"
