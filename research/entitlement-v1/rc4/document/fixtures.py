"""Public synthetic documents with independently constructed canonical offsets."""
import hashlib
import json


def document(parts, name="Atlas", revision="r3"):
    blocks = []
    raw = b""
    for page, text in parts:
        if blocks:
            raw += b"\n"
        start = len(raw)
        raw += text.encode()
        blocks.append(dict(index=len(blocks), text=text, page=page,
                           startByte=start, endByte=len(raw)))
    sha = hashlib.sha256(raw).hexdigest()
    return dict(v=1, ok=True, id=name, revision=revision, rawSha256=sha,
                textSha256=sha, text=raw.decode(), blocks=blocks)


def sample():
    return document([(1, 'ATLAS • DRAFT\n# Scope\nClient: Café 🪐\nProvider: Orion\n'
                      '1. Services\n1.1 “Round” means a review cycle.\n'
                      '1.1.1 Includes 3 rounds.\nPage 1'),
                     (3, 'ATLAS • DRAFT\n## Changes\n2. Revisions\nSee clause 1.1.\n'
                      'Amendment A2 amends Atlas revision r2\nEffective date: 2026-05-01\n'
                      'Item | Count\nDraft | 2 hours\nIncludes 5 rounds.\nPage 3')])


if __name__ == "__main__":
    print(json.dumps(sample()))
