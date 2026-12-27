#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
pin=951405045f0d46ccf28b0c87db0e108b776789b3
freeze=1309a2b36a9d79f1367594fdb65ebf32ac2b5ef8
base=research/entitlement-v1
out=${1:?supply a new output directory}
bash verify.sh
git diff --exit-code "$freeze" -- SHA256SUMS $(awk '{print $2}' SHA256SUMS)
test "$(git rev-parse "$pin^{tree}")" = 01585d4493a6d1774ad9b901d6746139aca86e8f
git merge-base --is-ancestor 9b3707546d90759868dfd5c0910dca733babd8dd "$pin"
git diff --exit-code "$freeze" "$pin" -- ../../rc{2,3,4,5}
test "$(git rev-parse "$pin:$base/rc6/evidence")" = f7cb8a720214dff8ebbc3070dd9564ffdd232570
work=$(mktemp -d "$PWD/.ports.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
git -C "$(git rev-parse --show-toplevel)" archive "$pin" "$base"/rc{2,3,4,5,6} | tar -x -C "$work"
root="$work/$base"
node "$root/rc6/release/manifest.mjs" | cmp - "$root/rc6/release/manifest.json"
node --input-type=module - "$root/rc5/retrieval/index.mjs" <<'JS'
const {retrieve}=await import(process.argv[2])
const text='Delta grants Alder ten revision rounds.'
const hits=retrieve({query:'How many revision rounds does Delta grant Alder?',k:3,
  passages:[{id:'smoke',revision:'1',text,startByte:0,endByte:Buffer.byteLength(text)}]})
if(hits[0]?.id!=='smoke') throw Error('RC5 smoke failed')
JS
mkdir "$out"
for port in rc3 rc6 rc5; do
  for i in 1 2; do
    echo "Running $port $i"
    node runner.mjs "$root/$port/retrieval/index.mjs" "$out/$port.$i.json"
  done
done
node report.mjs "$out" > "$out/report.json"
(cd "$out" && sha256sum *.json > SHA256SUMS)
