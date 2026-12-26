"""Public templated development checks. Each case has a positive or negative target."""
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

from jsonschema import Draft202012Validator
from audit import audit
from fixtures import document


def cases(n):
    yield f"# Work {n}\n## 子項 {n}", "sections", "heading", 2, dict(parent=0)
    yield f"{n}. Terms\n{n}.2 Details", "clauses", "numbered", 2, dict(parent=0)
    yield f"“Scope {n}” means scope 🕊 {n}.", "proposals", "definition", 1, dict(term=f"Scope {n}")
    yield f"項目|時間\nA{n}|{n} hours", "tables", "delimitedCell", 4, dict(row=1, column=1)
    yield f"{n}. Work\nSee clause {n}", "references", "clause", 1, dict(target=0)
    yield f"Amendment A{n} amends Orion revision r{n}", "references", "revision", 1, dict(revision=f"r{n}")
    yield f"Effective date: 2024-02-{n:02}", "proposals", "effectiveDate", 1, dict(literal=f"2024-02-{n:02}")
    yield f"Fecha efectiva: 2025-02-{n+30}", "proposals", "effectiveDate", 0, {}
    yield f"客户：甲方{n}🌙", "proposals", "party", 1, dict(name=f"甲方{n}🌙")
    yield f"Incluye {n} horas", "proposals", "quantity", 1, dict(literal=str(n))
    yield f"Allow task {n}\nDeny task {n}", "warnings", "possibleContradiction", 1, dict(basis="polarity")
    yield f"Allow task {n}\nDeny export {n}", "warnings", "possibleContradiction", 0, {}
    yield f"See clause {n}.\nSee clause {n}.", "warnings", "missingTarget", 2, {}
    yield f"A\tB\n{n}\tC\tD", "warnings", "ambiguousGrid", 1, {}
    yield f"Includes {n} days\nIncludes {n+1} days", "warnings", "possibleContradiction", 1, dict(basis="quantity")
    yield f"Includes {n} days\nIncludes {n} days", "warnings", "possibleContradiction", 0, {}


def cli(wire, seed):
    p = subprocess.run([sys.executable, "-B", "analyze.py"], input=wire,
                       capture_output=True, check=True, timeout=10,
                       env=dict(os.environ, PYTHONHASHSEED=str(seed)))
    assert not p.stderr and p.stdout.count(b"\n") == 1
    return p.stdout


def main():
    schema = Draft202012Validator(json.loads(Path("schema.json").read_text()))
    cases_run = negative = citations = 0
    digest = hashlib.sha256()
    identities = set()
    for n in range(1, 21):
        for family, (text, group, kind, count, attrs) in enumerate(cases(n)):
            parts = [(1, text)] if n % 2 else [(None, s) for s in text.split("\n")]
            d = document(parts, f"F{family}", f"r{n}")
            identities.add(d["textSha256"])
            wire = json.dumps(d, ensure_ascii=False).encode()
            first = cli(wire, 17)
            assert first == cli(wire, 93), (n, family)
            digest.update(first)
            r = json.loads(first)
            schema.validate(r)
            citations += audit(d, r)
            selected = [item for item in r[group] if item["kind"] == kind]
            assert len(selected) == count, (n, family, selected)
            if count:
                assert attrs.items() <= selected[-1]["attributes"].items(), (n, family)
            else:
                negative += 1
            cases_run += 1
    assert len(identities) == cases_run == 320
    print(dict(cases=cases_run, negative=negative, citations=citations, sha256=digest.hexdigest()))


if __name__ == "__main__":
    main()
