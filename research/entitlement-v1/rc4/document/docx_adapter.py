"""Optional sidecar. Re-ingest the original file before accepting table coordinates."""
import base64
import json
import subprocess
import sys
from pathlib import Path

from analyze import read, validate, require, cite, MAX_WIRE

RC3 = Path(__file__).resolve().parents[2]/"rc3"/"ingestion"
sys.path.insert(0, str(RC3))
import formats


def recover(d, data):
    validate(d)
    require(len(data) <= 5 << 20)
    wire = dict(v=1, id=d["id"], revision=d["revision"], format="docx",
                base64=base64.b64encode(data).decode())
    result = subprocess.check_output([sys.executable, "-B", str(RC3/"ingest.py")],
                                     input=json.dumps(wire).encode(), timeout=14)
    require(json.loads(result) == d)
    w = formats.W
    root = formats.package(data, lambda ok, *args: require(ok), 32 << 20)
    require(not any(el.tag in {w+k for k in ("gridSpan", "vMerge", "hMerge", "gridBefore", "gridAfter")}
                    for el in root.iter()))
    cells = {}
    for t, table in enumerate(root.iter(w+"tbl")):
        require(table.find(".//"+w+"tbl") is None)
        width = None
        for r, row in enumerate(table.findall(w+"tr")):
            columns = row.findall(w+"tc")
            require(columns and width in (None, len(columns)))
            width = len(columns)
            for col, cell in enumerate(columns):
                paragraphs = cell.findall(w+"p")
                require(len(paragraphs) == 1)
                cells[paragraphs[0]] = (t, r, col)
    result = []
    cursor = 0
    for p in root.iter(w+"p"):
        text = formats.normalize("".join((e.text or "") if e.tag == w+"t" else
            "\t" if e.tag == w+"tab" else "\n" if e.tag in (w+"br", w+"cr") else ""
            for e in p.iter()))
        if not text.strip():
            require(p not in cells)
            continue
        b = d["blocks"][cursor]
        require(text == b["text"])
        if p in cells:
            t, r, col = cells[p]
            result.append(dict(table=t, row=r, column=col, citation=cite(b, b["startByte"], text)))
        cursor += 1
    require(cursor == len(d["blocks"]) and len(result) == len(cells))
    return dict(version="rc4.cells.1", ok=True, authority=False, cells=result,
                source={k: d[k] for k in ("id", "revision", "rawSha256", "textSha256")})


if __name__ == "__main__":
    try:
        from ingest import limits
        limits()
        with open(sys.argv[1], "rb") as f:
            data = f.read((5 << 20)+1)
        d = read(sys.stdin.buffer.read(MAX_WIRE+1))
        response = recover(d, data)
    except Exception:
        response = dict(version="rc4.cells.1", ok=False, reason="UNVERIFIED_LAYOUT")
    print(json.dumps(response))
