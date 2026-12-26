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


def demo():
    return request(
        record("Agreement: Atlas\nProvider: North Studio\nClient: Atlas\n"
               "Section 1 Scope\n1. North Studio must deliver icons for Atlas by 2026-04-01\n"
               "Limit: 3 rounds\n“Icon” means one symbol\nIcon applies"),
        record("Amendment: A2\n2. Modifies Atlas@r1 clause 1\nLimit: 5 rounds",
               "Atlas", "r2", 5, 8),
        record("Invoice: USD 35.00 for Atlas@r1 clause 1\n"
               "Message: Mira | 2026-01-12T00:00:00.000Z | Acceptance for Atlas@r1 clause 1",
               "Records", "r1", 12, 14))


if __name__ == "__main__":
    print(json.dumps(demo(), ensure_ascii=False))
