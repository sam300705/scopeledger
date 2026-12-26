#!/usr/bin/env bash
# One-time acquisition only. No model package JavaScript or lifecycle scripts run.
set -euo pipefail
root=${SL5_HOME:-/workspace/scratch/rc5-offline}
mkdir -p "$root"
cd "$root"
file=ryanstark24-sfgraph-models-1.10.0.tgz
if [[ ! -f $file ]]; then npm pack --ignore-scripts --silent @ryanstark24/sfgraph-models@1.10.0; fi
test "$(openssl dgst -sha512 -binary "$file"|openssl base64 -A)" = "vZITqn7mcDsGeo/tCbxUGoIa7bJUKITgz1cvRZcpdVtKTQmhmDRaBjYTcFjFg2y4HOdf8TFPz16t1zHagMUkrQ=="
tar -xf "$file" package/data package/NOTICE package/THIRD_PARTY_LICENSES
if [[ ! -f deps/.ready ]]; then
 python3 -m pip install --target deps --only-binary=:all: --no-deps numpy==2.3.5 onnxruntime==1.22.1 tokenizers==0.21.4 flatbuffers==25.2.10 packaging==25.0 protobuf==6.32.0
 touch deps/.ready
fi
