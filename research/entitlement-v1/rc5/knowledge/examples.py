import hashlib
import json


def at(day):
    return f"2026-01-{day:02}T00:00:00.000Z"


def record(text, name="Atlas", rev="r1", e=1, k=1):
    sha = hashlib.sha256(text.encode()).hexdigest()
    b = dict(index=0, page=1, text=text, startByte=0, endByte=len(text.encode()))
    d = dict(v=1, ok=True, id=name, revision=rev, text=text, blocks=[b], textSha256=sha, rawSha256=sha)
    return dict(document=d, effectiveAt=at(e), recordedAt=at(k))


def request(*records, T=30, K=30):
    return dict(version="rc5.knowledge.1", T=at(T), K=at(K), documents=list(records))
