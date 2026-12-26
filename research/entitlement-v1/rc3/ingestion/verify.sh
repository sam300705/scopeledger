#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
unset PYTHONOPTIMIZE
python3 -B -c 'import platform, pypdf, zlib; print(platform.python_version(), pypdf.__version__, zlib.ZLIB_RUNTIME_VERSION); assert pypdf.__version__ == "6.21.4"'
python3 -B -m unittest -q
python3 -B measure.py
