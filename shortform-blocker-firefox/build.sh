#!/usr/bin/env bash
# Build script for ShortForm Blocker (Firefox)
# Requires: Node.js >= 18 and npm.
set -euo pipefail

echo "=== ShortForm Blocker build ==="

# Check Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js is not installed. Install Node.js >= 18 from https://nodejs.org/" >&2
  exit 1
fi
NODE_VER=$(node -v | sed 's/v//')
echo "Node.js version: $NODE_VER"

# Check npm
if ! command -v npm >/dev/null 2>&1; then
  echo "ERROR: npm is not installed." >&2
  exit 1
fi

# Install web-ext if missing
if ! command -v web-ext >/dev/null 2>&1; then
  echo "Installing web-ext..."
  npm install -g web-ext
fi

WEBEXT_VER=$(web-ext --version)
echo "web-ext version: $WEBEXT_VER"

# Lint
echo "=== Linting ==="
web-ext lint

# Build
echo "=== Building ==="
web-ext build --overwrite-dest

echo "=== Done ==="
echo "Output: web-ext-artifacts/shortform_blocker-*.zip"
echo "Rename to .xpi for submission."
