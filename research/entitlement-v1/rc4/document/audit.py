"""Check source links independently of finding logic."""
from hashlib import sha256


def audit(d, result):
    assert result["ok"] and result["authority"] is False
    assert result["source"] == {k: d[k] for k in ("id", "revision", "rawSha256", "textSha256")}
    data = d["text"].encode("utf8")
    assert sha256(data).hexdigest() == result["source"]["textSha256"]
    assert len(result["blocks"]) == len(d["blocks"])

    def verify(c):
        b = d["blocks"][c["block"]]
        assert c["page"] == b["page"]
        left, right = c["startByte"], c["endByte"]
        assert b["startByte"] <= left < right <= b["endByte"]
        assert data[left:right].decode("utf8") == c["quote"]

    count = 0
    for i, b in enumerate(result["blocks"]):
        verify(b)
        assert b["block"] == i and b["quote"] == d["blocks"][i]["text"]
        count += 1
    for key in ("sections", "clauses", "references", "tables", "proposals", "warnings"):
        for finding in result[key]:
            assert finding["citations"]
            for c in finding["citations"]:
                verify(c)
                count += 1
    return count
