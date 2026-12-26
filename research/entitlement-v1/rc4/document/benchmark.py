"""Measure isolated CLI latency and Linux child high-water RSS."""
import json
import resource
import statistics
import subprocess
import sys
import time

from fixtures import sample, document
from audit import audit


def measure(n):
    d = sample() if n == 0 else document([(i, f"DEMO\n# Scope {i}\n{i}. Work\n"
        f"Client: Café {i}\nIncludes 3 rounds\nPage {i}") for i in range(1, n+1)])
    wire = json.dumps(d).encode()
    times = []
    for _ in range(7):
        start = time.perf_counter()
        line = subprocess.check_output([sys.executable, "-B", "analyze.py"], input=wire, timeout=15)
        times.append((time.perf_counter()-start)*1000)
        audit(d, json.loads(line))
    print(len(d["blocks"]), len(d["text"].encode()), len(line),
          *(round(t, 2) for t in [min(times), statistics.median(times), max(times)]),
          resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)


if __name__ == "__main__":
    if len(sys.argv) == 2:
        measure(int(sys.argv[1]))
    else:
        print("blocks text_B response_B min_ms median_ms max_ms child_RSS_KiB", flush=True)
        for n in (0, 20, 200):
            subprocess.run([sys.executable, "-B", __file__, str(n)], check=True)
