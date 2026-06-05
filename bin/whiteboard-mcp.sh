#!/usr/bin/env sh
SCRIPT_PATH="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
REAL_SCRIPT="$(readlink -f "$SCRIPT_PATH")"
PROJECT_DIR="$(dirname "$(dirname "$REAL_SCRIPT")")"
exec "$PROJECT_DIR/node_modules/.bin/tsx" "$PROJECT_DIR/mcp/src/index.ts" "$@"