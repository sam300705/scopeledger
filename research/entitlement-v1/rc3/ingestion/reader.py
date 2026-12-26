"""Independent success reader for generated examples. No ingestion imports."""
from hashlib import sha256
import json


def check(line, raw, expected, identity="demo", revision="r1"):
    doc = json.loads(line)
    assert line == (json.dumps(doc, ensure_ascii=False, separators=(",", ":"))+"\n").encode()
    assert set(doc) == set("v ok id revision rawSha256 textSha256 text blocks".split())
    assert type(doc["v"]) is int and doc["v"] == 1 and doc["ok"] is True
    assert (doc["id"], doc["revision"]) == (identity, revision)
    assert doc["rawSha256"] == sha256(raw).hexdigest()
    encoded = doc["text"].encode("utf-8")
    assert doc["textSha256"] == sha256(encoded).hexdigest()
    assert len(doc["blocks"]) == len(expected) > 0
    cursor = 0
    for index, (page, text) in enumerate(expected):
        block = doc["blocks"][index]
        assert set(block) == {"page", "index", "startByte", "endByte", "text"}
        for field in ("startByte", "endByte", "index"):
            assert type(block[field]) is int
        assert type(block["page"]) is type(page)
        assert (block["page"], block["index"], block["text"]) == (page, index, text)
        if index:
            assert encoded[cursor:cursor+1] == b"\n"
            cursor += 1
        assert block["startByte"] == cursor and text.strip()
        cursor = block["endByte"]
        assert encoded[block["startByte"]:cursor].decode("utf8") == text
    assert len(encoded) == cursor
