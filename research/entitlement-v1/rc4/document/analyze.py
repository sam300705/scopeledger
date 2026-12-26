"""Offline candidate extraction over a validated RC3 Document."""
import hashlib
import json
import re
import sys
from structure import structure
from terms import proposals
from layout import margins, grid, references

VERSION = "rc4.document.1"
MAX_WIRE = 16 << 20
GROUPS = "sections clauses references proposals tables warnings".split()


class Limit(Exception):
    pass


def require(ok):
    if not ok:
        raise ValueError()


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs))
    return result


def read(raw):
    require(len(raw) <= MAX_WIRE)
    return json.loads(raw.decode("utf8"), object_pairs_hook=unique)


def validate(d):
    require(type(d) is dict and set(d) == set("v ok id revision rawSha256 textSha256 text blocks".split()))
    require(type(d["v"]) is int and d["v"] == 1 and d["ok"] is True)
    for k in ("id", "revision"):
        require(re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", d[k]))
    require(re.fullmatch("[0-9a-f]{64}", d["rawSha256"]))
    require(isinstance(d["text"], str) and "\r" not in d["text"])
    raw = d["text"].encode()
    require(0 < len(raw) <= 1 << 20 and hashlib.sha256(raw).hexdigest() == d["textSha256"])
    blocks = d["blocks"]
    require(type(blocks) is list and 0 < len(blocks) <= 10000)
    cursor = previous = 0
    for i, block in enumerate(blocks):
        require(type(block) is dict and set(block) == set("index page text startByte endByte".split()))
        require(all(type(block[k]) is int for k in ("index", "startByte", "endByte")))
        page = block["page"]
        if page is not None:
            require(type(page) is int and previous < page <= 200 and (not i or previous))
            previous = page
        else:
            require(previous == 0)
        text = block["text"]
        require(isinstance(text, str) and text.strip())
        if i:
            require(raw[cursor:cursor+1] == b"\n")
            cursor += 1
        require(block["index"] == i and block["startByte"] == cursor)
        data = text.encode()
        require(raw.startswith(data, cursor))
        cursor += len(data)
        require(cursor == block["endByte"])
    require(cursor == len(raw))


def cite(block, start, text):
    return dict(block=block["index"], page=block["page"], startByte=start,
                endByte=start+len(text.encode()), quote=text)


def lines(d):
    for block in d["blocks"]:
        offset = block["startByte"]
        for text in block["text"].split("\n"):
            if text.strip():
                yield cite(block, offset, text)
            offset += len(text.encode()) + 1


def add(out, group, kind, evidence, certainty="candidate", **attrs):
    out["_bytes"] += sum(c["endByte"]-c["startByte"] for c in evidence)
    if out["_bytes"] > 4 << 20 or sum(len(out[k]) for k in GROUPS) >= 20000:
        raise Limit()
    out[group].append(dict(kind=kind, certainty=certainty, citations=evidence, attributes=attrs))


def analyze(d):
    validate(d)
    out = dict(version=VERSION, ok=True, authority=False,
               source={k: d[k] for k in ("id", "revision", "rawSha256", "textSha256")},
               blocks=[cite(b, b["startByte"], b["text"]) for b in d["blocks"]],
               **{k: [] for k in GROUPS})
    out["_bytes"] = 0
    if d["blocks"][0]["page"] is None:
        add(out, "warnings", "layoutUnavailable", [out["blocks"][0]], "uncertain")
    else:
        previous = 0
        for block in out["blocks"]:
            if block["page"] != previous+1:
                add(out, "warnings", "pageGap", [block], "uncertain", after=previous)
            previous = block["page"]
    rows = []
    for row in lines(d):
        if len(rows) >= 20000:
            raise Limit()
        if len(row["quote"]) > 8192:
            add(out, "warnings", "oversizeLineSkipped", [row], "uncertain")
            continue
        rows.append(row)
        if any(c in row["quote"] for c in ("\ufffd", "\u202e", "\u200b", "\x00", "\ufffc")):
            add(out, "warnings", "suspectText", [row], "uncertain")
    repeated = margins(rows, out, add)
    structure(out, (r for r in rows if r["startByte"] not in repeated), add)
    grid(rows, out, add)
    references(rows, out, add)
    proposals(rows, out, add)
    if not any(out[k] for k in GROUPS if k != "warnings"):
        add(out, "warnings", "noRecognizedStructure", [out["blocks"][0]], "uncertain")
    del out["_bytes"]
    return out


def run(raw):
    try:
        return analyze(read(raw))
    except Limit:
        return dict(version=VERSION, ok=False, reason="LIMIT")
    except (ValueError, TypeError, RecursionError, OverflowError):
        return dict(version=VERSION, ok=False, reason="INVALID")


if __name__ == "__main__":
    print(json.dumps(run(sys.stdin.buffer.read(MAX_WIRE+1)), ensure_ascii=True, separators=(",", ":")))
