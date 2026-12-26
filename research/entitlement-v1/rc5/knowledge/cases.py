"""Development corpus. No external data, evaluation labels or network."""
from hashlib import sha256
from pathlib import Path
import json
import os
import sys
import subprocess
from jsonschema import Draft202012Validator
import build_graph as b
from examples import request, record, demo, at


def audit(q, graph):
    assert graph["authority"] is False and graph["ok"] is True
    sources = {(r["document"]["id"], r["document"]["revision"]): r["document"]["text"].encode()
               for r in q["documents"] if r["effectiveAt"] <= q["T"] and r["recordedAt"] <= q["K"]}
    ids = set()
    count = 0
    for group in ("nodes","edges","warnings"):
        for item in graph[group]:
            if group == "edges":
                assert item["from"] in ids and item["to"] in ids
            if group != "warnings":
                assert item["id"] not in ids
                ids.add(item["id"])
            assert item["citations"]
            for c in item["citations"]:
                raw = sources[c["sourceId"],c["revision"]]
                left, right = c["startByte"], c["endByte"]
                assert 0 <= left < right <= len(raw)
                assert raw[left:right].decode() == c["quote"]
                count += 1
    return count


def families(i):
    yield f"Provider: North {i}\nNorth {i} must supply icons by 2026-02-01", "obligation"
    yield f"Client: Café {i}\nAlias: C = Café {i}", "alias"
    yield f"Schedule A\nItem|Units\n🌙|{i} hours", "cell"
    yield f"Section {i}\n“Glyph” means a symbol\nGlyph applies", "definition"
    yield f"Statement of work: package {i}", "statementOfWork"
    yield f"Purchase order: PO{i}", "purchaseOrder"
    yield f"Change request: CR{i}", "changeRequest"
    yield f"Invoice: USD {i}.99", "invoice"
    yield f"Payment: EUR {i}.00", "payment"
    yield f"Expenditure: CAD {i}", "expenditure"
    yield f"Message: User{i} | {at(2)} | Hello", "message"
    yield f"Delivery: File {i}", "delivery"
    yield f"Approval: Task {i}", "approval"
    yield f"Acknowledgment: Task {i}", "acknowledgment"
    yield f"Acceptance: Task {i}", "acceptance"
    yield f"Rejection: Task {i}", "rejection"
    yield f"Limit: {i} rounds", "quantity"
    yield f"Amendment: Change {i}\nModifies B@r{i}", "relation"
    yield f"Vendor{i} may not sell logos unless signed", "prohibition"
    yield f"Organization: O{i}\nRepresentative: Ana for O{i}", "person"


def scenarios(i):
    a = record(f"Limit: {i} days")
    yield request(a,record(f"Limit: {i+1} days",rev="r2")), "opposedQuantity"
    yield request(record(f"Allow P{i} view icon"),record(f"Deny P{i} view icon",rev="r2")), "opposedModality"
    yield request(record(f"1. A must do X{i}\n1. A must do Y{i}"),
                  record("Delivery: Atlas@r1 clause 1","B")), "ambiguous"
    yield request(record(f"Replaces B{i}@r1"),record("Replaces Atlas@r1",f"B{i}")), "replacementCycle"
    yield request(record(f"Incorporates B{i}@r1"),record("SECRET",f"B{i}",k=4),K=3), "missingDocument"
    yield request(a,record("Supplements Atlas@r1","B")), "supplements"
    yield request(record(f"1. North must edit file {i}"),record("Acceptance: Atlas@r1 clause 1","B")), "concerns"
    yield request(record(f"Deadline: 2026-03-{i:02}"),record("Deadline: 2026-04-01",rev="r2")), "opposedDate"
    yield request(a,record("1. Replaces Atlas@r1 clause 99","B")), "missingTarget"
    yield request(a,record(f"Delivery: Art{i}","B")), "disconnected"


def main():
    validator = Draft202012Validator(json.loads(Path("schema.json").read_text()))
    digest, seen = sha256(), set()
    citations = 0

    def verify(q):
        nonlocal citations
        g = b.build(q)
        validator.validate(g)
        citations += audit(q, g)
        wire = b.pack(g)
        assert wire == b.pack(b.build(dict(q,documents=q["documents"][::-1]+q["documents"][:1])))
        digest.update((wire+"\n").encode())
        return g

    for i in range(1,51):
        for text, kind in families(i):
            assert text not in seen
            seen.add(text)
            graph = verify(request(record(text)))
            assert kind in {n["kind"] for n in graph["nodes"]}, (i,kind)
    multi = 0
    for i in range(1,21):
        for q, target in scenarios(i):
            g = verify(q)
            assert target in {x["code"] for x in g["warnings"]} | {x["kind"] for x in g["edges"]}, target
            assert "SECRET" not in b.pack(g)
            multi += 1
    assert len(seen)==1000 and multi==200
    raw = b.pack(demo()).encode()
    for seed in ("5","82","910"):
        out = subprocess.check_output([sys.executable,"-B","build_graph.py"], input=raw,
                                      env=dict(os.environ,PYTHONHASHSEED=seed),timeout=10)
        assert out == (b.pack(b.build(demo()))+"\n").encode()
    print(len(seen), "single", multi, "multi", citations, "citations", digest.hexdigest())


if __name__ == "__main__":
    main()
