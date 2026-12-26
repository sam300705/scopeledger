"""Protocol rc5.knowledge.1. Offline, preauthorized public fixtures only."""
import hashlib
import copy
import json
from datetime import datetime
from pathlib import Path
import re
from structure_graph import Document
import claims
import lineage
import reasoning
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/"rc4"/"document"))
import analyze as rc4
sys.path.pop(0)

V = "rc5.knowledge.1"
WIRE = 64 << 20
STAMP = r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z"


class Fault(Exception):
    pass


def check(ok, reason="INVALID"):
    if not ok:
        raise Fault(reason)


def timestamp(value):
    check(re.fullmatch(STAMP, value))
    datetime.fromisoformat(value)
    return value


def pack(x):
    return json.dumps(x, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def uid(kind, *parts):
    return kind+"_"+hashlib.sha256(pack(parts).encode()).hexdigest()


def visible(q):
    check(type(q) is dict and set(q) == {"version", "documents", "T", "K"} and q["version"] == V)
    T, K = timestamp(q["T"]), timestamp(q["K"])
    check(type(q["documents"]) is list)
    rows = {}
    total = 0
    for r in q["documents"]:
        check(type(r) is dict and set(r) == {"effectiveAt", "recordedAt", "document"})
        e, k = timestamp(r["effectiveAt"]), timestamp(r["recordedAt"])
        if e > T or k > K:
            continue
        d = r["document"]
        rc4.validate(d)
        key = d["id"], d["revision"]
        if key in rows:
            check(rows[key] == r, "CONFLICT")
            continue
        total += len(d["text"].encode())
        check(len(rows) < 10000 and total <= 16 << 20, "LIMIT")
        rows[key] = r
    return dict(sorted(rows.items()))


class Graph:
    def __init__(self):
        self.nodes, self.edges, self.notes = {}, {}, {}
        self.bytes = 0

    def insert(self, store, key, obj):
        if key in store:
            check(store[key] == obj, "CONFLICT")
            return
        self.bytes += sum(c["endByte"]-c["startByte"] for c in obj["citations"])
        check(len(store) < 250000 and self.bytes <= 64 << 20, "LIMIT")
        store[key] = obj

    def node(self, kind, c, key=None, **attrs):
        i = uid(kind, key if key is not None else [c, attrs])
        self.insert(self.nodes, i, dict(id=i, kind=kind, citations=[c], attributes=attrs))
        return i

    def edge(self, kind, a, b, *cs):
        check(a in self.nodes and b in self.nodes)
        i = uid(kind, a, b, cs)
        self.insert(self.edges, i, {"id": i, "kind": kind, "from": a, "to": b, "citations": list(cs)})

    def warn(self, code, question, *cs):
        item = dict(code=code, question=question, citations=list(cs))
        self.insert(self.notes, uid("warning", item), item)

    def response(self):
        return dict(version=V, ok=True, authority=False,
                    nodes=[self.nodes[i] for i in sorted(self.nodes)],
                    edges=[self.edges[i] for i in sorted(self.edges)],
                    warnings=sorted(self.notes.values(), key=pack))


def compile_record(r):
    d = r["document"]
    lines = []
    for line in rc4.lines(d):
        check(len(lines) < 20000 and len(line["quote"]) <= 8192, "LIMIT")
        lines.append(line)
    check(lines)
    grid = {"_bytes": 0, **{k: [] for k in rc4.GROUPS}}
    rc4.grid([l for l in lines if not l["quote"].strip().lower().startswith("message:")], grid, rc4.add)
    return lines, grid


def citation(key, line):
    return dict(sourceId=key[0], revision=key[1], startByte=line["startByte"],
                endByte=line["endByte"], quote=line["quote"])


def local(key, r):
    g = Graph()
    lines, grid = compile_record(r)
    c = citation(key, lines[0])
    rev = g.node("revision", c, key, sourceId=key[0], revision=key[1],
                 effectiveAt=r["effectiveAt"], recordedAt=r["recordedAt"],
                 rawSha256=r["document"]["rawSha256"], textSha256=r["document"]["textSha256"])
    doc = Document(g, key, rev, lines, citation)
    doc.structure()
    doc.tables(grid, citation)
    claims.extract(doc)
    return doc


def assemble(rows, obtain):
    g = Graph()
    documents, docs = {}, {}
    for key, r in rows.items():
        doc = copy.copy(obtain(key, r))
        for name in ("nodes", "edges", "notes"):
            for i, obj in getattr(doc.g, name).items():
                g.insert(getattr(g, name), i, obj)
        doc.g = g
        c = doc.cites[0]
        if key[0] not in documents:
            documents[key[0]] = g.node("document", c, key[0], sourceId=key[0])
        g.edge("revisionOf", doc.rev, documents[key[0]], c)
        docs[key] = doc
    neighbors = lineage.connect(g, docs, timestamp)
    reasoning.reason(g, docs, neighbors)
    return g.response()


def build(q):
    return assemble(visible(q), local)


class Index:
    """Private revision fragments for one trusted scope. Recompute all cross-links."""
    def __init__(self):
        self._cache = {}
        self.reused = 0

    def snapshot(self, q):
        pending = {}
        hits = 0

        def obtain(key, row):
            nonlocal hits
            fingerprint = uid("record", row)
            if key in self._cache and self._cache[key][0] == fingerprint:
                hits += 1
                fragment = self._cache[key][1]
            else:
                fragment = local(key, row)
            pending[key] = fingerprint, fragment
            return fragment

        response = copy.deepcopy(assemble(visible(q), obtain))
        self._cache, self.reused = pending, hits
        return response


def reply(raw):
    try:
        check(len(raw) <= WIRE, "LIMIT")
        request = json.loads(raw.decode("utf8"), object_pairs_hook=rc4.unique)
        return build(request)
    except Fault as error:
        reason = str(error)
    except (MemoryError, RecursionError, rc4.Limit):
        reason = "LIMIT"
    except (TypeError, KeyError, ValueError, OverflowError):
        reason = "INVALID"
    return dict(version=V, ok=False, reason=reason)


if __name__ == "__main__":
    try:
        output = pack(reply(sys.stdin.buffer.read(WIRE+1))).encode()+b"\n"
    except MemoryError:
        output = b'{"version":"rc5.knowledge.1","ok":false,"reason":"LIMIT"}\n'
    sys.stdout.buffer.write(output)
