#!/usr/bin/env bash
set -euo pipefail

OPENCLAW_BIN="${OPENCLAW_BIN:-openclaw}"
PLUGIN_ID="${PLUGIN_ID:-advanced-agents}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v "$OPENCLAW_BIN" >/dev/null 2>&1; then
  echo "error: openclaw CLI not found in PATH" >&2
  exit 1
fi

"$OPENCLAW_BIN" plugins install --link "$ROOT_DIR"
"$OPENCLAW_BIN" plugins enable "$PLUGIN_ID"
"$OPENCLAW_BIN" plugins doctor

echo "Installed and enabled plugin: $PLUGIN_ID"
