#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LEVEL="${1:-patch}"

if [[ "$LEVEL" != "patch" && "$LEVEL" != "minor" && "$LEVEL" != "major" ]]; then
  echo "usage: $0 [patch|minor|major]" >&2
  exit 1
fi

cd "$ROOT_DIR"
npm version "$LEVEL" --no-git-tag-version
NEW_VERSION="$(node -p "JSON.parse(require('node:fs').readFileSync('package.json','utf8')).version")"
TODAY="$(date -u +%Y-%m-%d)"

TMP_FILE="$(mktemp)"
{
  echo "# Changelog"
  echo
  echo "All notable changes to this project will be documented in this file."
  echo
  echo "## [$NEW_VERSION] - $TODAY"
  echo
  echo "- TODO: summarize this release."
  echo
  if [[ -f CHANGELOG.md ]]; then
    sed '1,4d' CHANGELOG.md
  fi
} >"$TMP_FILE"

mv "$TMP_FILE" CHANGELOG.md
echo "Bumped version to $NEW_VERSION and inserted changelog section."
