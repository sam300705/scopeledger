"""Embed a synthetic request as a static, offline review page."""
from pathlib import Path
import sys
from build_graph import build, pack, rc4, WIRE, check, json


def render(q):
    data = pack(build(q)).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    return Path(__file__).with_name("view.html").read_text().replace("GRAPH_DATA", data)


if __name__ == "__main__":
    wire = sys.stdin.buffer.read(WIRE+1)
    check(len(wire) <= WIRE)
    sys.stdout.buffer.write(render(json.loads(wire.decode(), object_pairs_hook=rc4.unique)).encode())
