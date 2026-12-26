"""One process per format to isolate Linux child RSS high-water marks."""
import base64
import json
import resource
import statistics
import subprocess
import sys
import time

import fixtures as f
from reader import check


def measure(fmt):
    if fmt == "txt":
        raw = f.TXT
        expected = [(None, s) for s in [" A\u0301 🪐 ", "Repeated", "Repeated"]]
    elif fmt == "pdf":
        raw = f.pdf()
        expected = [(1, "Page one"), (3, "Repeated"), (4, "Page four"), (5, "Repeated")]
    else:
        raw = f.docx()
        expected = [(None, s) for s in [" First ", "Repeated", "Repeated", "End 🪐"]]
    wire = json.dumps(dict(v=1, id="demo", revision="r1", format=fmt,
                           base64=base64.b64encode(raw).decode())).encode()
    times = []
    outputs = set()
    for _ in range(5):
        start = time.perf_counter()
        output = subprocess.check_output([sys.executable, "-B", "ingest.py"],
                                         input=wire, timeout=15)
        times.append((time.perf_counter()-start)*1000)
        check(output, raw, expected)
        outputs.add(output)
    assert len(outputs) == 1
    print(fmt, len(raw), len(json.loads(output)["text"].encode()), len(expected),
          *(round(x, 2) for x in (min(times), statistics.median(times), max(times))),
          resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)


if __name__ == "__main__":
    if len(sys.argv) == 2:
        measure(sys.argv[1])
    else:
        print("format raw_bytes text_bytes blocks min_ms median_ms max_ms max_child_KiB", flush=True)
        for fmt in ("txt", "pdf", "docx"):
            subprocess.run([sys.executable, "-B", __file__, fmt], check=True)
