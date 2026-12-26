#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root=$(git rev-parse --show-toplevel)
base=2eaa9c4893111758b395d91c96e44a6f5b46fd3b
candidate=4d5f49319b569b01f8123e51ebc3a9f71e667cfa
export SL5_HOME="$PWD/.lab/model"
for name in rc3 rc4 rank explore rc5; do
  sha=$base
  paths=(rc2/retrieval/terms.json rc3/core/intake.mjs rc3/retrieval/index.mjs rc4/first.mjs rc4/retrieve.mjs rc4/captain/{rank,explore,concepts}.mjs)
  if [[ $name == rc5 ]]; then
    sha=$candidate
    paths+=(rc4/stress.mjs rc5/retrieval rc5/tests rc5/release/candidate.sha256)
  fi
  git cat-file -e "$sha^{commit}"
  mkdir -p ".lab/$name"
  git -C "$root/research/entitlement-v1" archive "$sha" -- "${paths[@]}" | tar -x -C ".lab/$name"
  test -f ".lab/$name/rc3/retrieval/index.mjs"
done
cd .lab/rc5/rc5
sha256sum -c release/candidate.sha256
if [[ ${1:-} == --install ]]; then time bash retrieval/setup.sh; fi
node --test tests/model.test.mjs tests/rank.test.mjs
