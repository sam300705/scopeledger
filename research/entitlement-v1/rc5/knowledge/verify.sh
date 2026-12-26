#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
unset PYTHONOPTIMIZE
python3 -B -m unittest -q
python3 -B cases.py
python3 -B mutate.py
python3 -B browser_test.py
python3 -B bench.py
