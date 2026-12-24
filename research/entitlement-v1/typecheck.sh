#!/bin/sh
set -eu
cd "$(dirname "$0")"
tsc --noEmit --strict --allowJs --checkJs --module nodenext --target es2024 \
  --typeRoots "${TYPE_ROOTS:-../../node_modules/@types}" --types node integration/resolve.mjs v2/resolve.mjs
