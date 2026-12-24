#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test
node mutations.mjs
node differential.mjs
