#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
unset PYTHONOPTIMIZE
python3 -B -m unittest -q
python3 -B report.py --check
python3 -B corpus.py
python3 -B benchmark.py
