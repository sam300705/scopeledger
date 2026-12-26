"""Linux Python API and serialization, isolated by workload size."""
from time import perf_counter
import gc
import resource
import subprocess
import sys

from build_graph import Index, build, pack
from examples import record, request


def measure(n):
    q = request(*(record(f"Provider: Team{i}\n1. Team{i} must deliver plan", f"A{i}") for i in range(n)))
    wire = len(pack(q).encode())
    start = perf_counter()
    g = build(q)
    full = perf_counter()-start
    start = perf_counter()
    data = pack(g)
    dump = perf_counter()-start
    counts = [len(g[k]) for k in ("nodes","edges","warnings")]
    del g
    gc.collect()
    index = Index()
    start = perf_counter()
    before = index.snapshot(q)
    cold = perf_counter()-start
    assert pack(before)==data
    del before, data
    q["documents"][0] = record("Provider: Team0\n1. Team0 must deliver draft", "A0")
    gc.collect()
    start = perf_counter()
    updated = index.snapshot(q)
    hot = perf_counter()-start
    assert index.reused == n-1 and updated == build(q)
    print(n, wire, *counts, *(round(t*1000,2) for t in [full,dump,cold,hot]),
          resource.getrusage(resource.RUSAGE_SELF).ru_maxrss, flush=True)


if __name__ == "__main__":
    if len(sys.argv)>1:
        measure(int(sys.argv[1]))
    else:
        print("docs wire_B nodes edges warnings full_ms serialize_ms cold_ms changed_ms maxRSS_KiB", flush=True)
        for size in (100,1000,10000):
            subprocess.run([sys.executable, "-B", __file__, str(size)], check=True)
