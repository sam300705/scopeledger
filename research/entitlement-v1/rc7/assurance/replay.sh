#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?new output directory required}
pin=3be660726e9ae79e2b45736c39a08b23088c004a
partner=58a8cf9d37b197508c1074d4ba237e18695e1677
freeze=c1d3f5c4a497f2d03cce409f3c1825d29ef8c038
base=research/entitlement-v1
sha256sum -c SHA256SUMS
git diff --exit-code "$freeze" -- SHA256SUMS $(awk '{print $2}' SHA256SUMS)
git merge-base --is-ancestor 0217958b920eb1fe74969a24bdc1c1bca05589b5 "$pin"
test "$(git rev-parse "$pin^{tree}")" = 24db5a442ac5d95783db0b93b0951649ad2c6760
test "$(git rev-parse "$pin:$base/rc7/evidence")" = "$(git rev-parse "$partner:$base/rc7/evidence")"
git diff --exit-code "$freeze" "$pin" -- ../../rc{2,3,4,5,6} ../contracts.d.ts
work=$(mktemp -d "$PWD/.ports.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
git -C "$(git rev-parse --show-toplevel)" archive "$pin" "$base"/rc{2,3,4,5,6,7} | tar -x -C "$work"
root="$work/$base"
node "$root/rc7/release/manifest.mjs" | cmp - "$root/rc7/release/manifest.json"
home=${SL5_HOME:-/workspace/scratch/rc5-offline}
test "$(openssl dgst -sha512 -binary "$home/ryanstark24-sfgraph-models-1.10.0.tgz" | openssl base64 -A)" = 'vZITqn7mcDsGeo/tCbxUGoIa7bJUKITgz1cvRZcpdVtKTQmhmDRaBjYTcFjFg2y4HOdf8TFPz16t1zHagMUkrQ=='
for d in numpy-2.3.5 onnxruntime-1.22.1 tokenizers-0.21.4 flatbuffers-25.2.10 packaging-25.0 protobuf-6.32.0; do
  test -d "$home/deps/$d.dist-info"
done
node --input-type=module - "$root/rc5/retrieval/index.mjs" <<'JS'
const {retrieve}=await import(process.argv[2])
const text='Delta grants Alder ten revision rounds.'
const hits=retrieve({query:'How many revision rounds does Delta grant Alder?',k:3,
  passages:[{id:'smoke',revision:'1',text,startByte:0,endByte:Buffer.byteLength(text)}]})
if(hits[0]?.id!=='smoke') throw Error('RC5 smoke failed')
JS
mkdir "$out"
node probes.mjs "$work/lists"
run_port(){
  for i in 1 2; do
    echo "Running $1 $i"
    node runner.mjs "$root/$1/retrieval/index.mjs" retrieve "$out/$1.$i.json"
  done
}
run_port rc5 &
pid=$!
for port in rc3 rc6 rc7; do run_port "$port"; done
for i in 1 2; do
  echo "Running trace and inspect $i"
  node runner.mjs "$root/rc7/retrieval/index.mjs" trace "$out/trace.$i.json"
  node runner.mjs "$root/rc7/evidence/index.mjs" inspect "$out/inspect.$i.json" "$work/lists"
done
wait "$pid"
node report.mjs "$out" > "$out/report.json"
(cd "$out" && sha256sum *.json > SHA256SUMS)
