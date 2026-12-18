#!/usr/bin/env bash
# No remote operations. Run after pnpm run build.
set -euo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_SEND_METRICS=false
work=$(mktemp -d)
export XDG_CONFIG_HOME="$work/config"
worker=""
cleanup() {
  if [[ -n "$worker" ]]; then kill "$worker" 2>/dev/null || true; wait "$worker" || true; fi
  rm -rf -- "$work"
}
trap cleanup EXIT
wrangler=(node node_modules/wrangler/bin/wrangler.js)
for profile in local test staging production; do
  node scripts/release-config.mjs "$profile" --example
  for role in web jobs; do
    "${wrangler[@]}" deploy --dry-run --config "outputs/$profile-example/$role.json" --outdir "$work/$profile/$role"
  done
done
config=outputs/test-example/web.json
"${wrangler[@]}" d1 migrations apply DB --config "$config" --local --persist-to "$work/db" </dev/null
"${wrangler[@]}" dev --config "$config" --local --persist-to "$work/db" --ip 127.0.0.1 --port 8794 --inspector-port 0 </dev/null &
worker=$!
for attempt in {1..60}; do
  kill -0 "$worker"
  if curl -fs --max-time 2 http://127.0.0.1:8794/api/health >/dev/null; then break; fi
  sleep 1
done
kill -0 "$worker"
LOCAL_WORKER_PORT=8794 node --test tests/local-headers.cjs tests/local-probes.cjs
