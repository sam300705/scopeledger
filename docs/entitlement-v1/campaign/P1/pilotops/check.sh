#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 -B ops.py roster
python3 -B -m unittest
python3 -B precision.py
python3 -B benchmark.py
(cd ../../B1 && python3 -B -m unittest test_timing test_screening test_budget)
(cd .. && sh check.sh)
