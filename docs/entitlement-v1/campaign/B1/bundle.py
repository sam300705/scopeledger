"""Assemble separate public rehearsal archives from an explicit file list."""
import csv
import hashlib
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[2]
COMMON = (
    "campaign/B1/rehearsal.html", "campaign/B1/review.js", "campaign/B1/review.css",
    "pilot/B1/REVIEWER-CANDIDATE.md", "pilot/P2/RESPONSE.csv",
)
AIDS = (
    "campaign/B2/index.html", "campaign/B2/review.css", "campaign/B2/review.js",
    "pilot/B2/AUTHORITY.md", "pilot/B2/EVIDENCE.csv", "pilot/P1/BALANCE.md",
    "pilot/P1/WORKSHEET.csv", "campaign/P1/index.html", "campaign/P1/sheet.css",
    "campaign/P1/sheet.js",
)
OPS = (
    "campaign/B1/index.html", "pilot/B1/MANUAL-A.md", "pilot/B1/RUNBOOK.md",
    "pilot/B1/SESSIONS.csv", "pilot/B1/READINESS.csv", "pilot/P2/QA.md",
    "pilot/P2/OPERATIONS.csv",
)
PACKS = {"practice": COMMON, "checklist": AIDS, "operator": COMMON + AIDS + OPS}


def collect(root=ROOT):
    files = {}
    for name in PACKS["operator"]:
        source = root / name
        if source.resolve() != source.absolute() or not source.is_file():
            raise ValueError(f"Unexpected source: {name}")
        data = source.read_bytes()
        if name.endswith(".csv") and name not in ("pilot/B1/SESSIONS.csv", "pilot/B1/READINESS.csv"):
            rows = list(csv.reader(data.decode("utf-8").splitlines(), strict=True))
            if len(rows) != 1 or not rows[0] or len(set(rows[0])) != len(rows[0]):
                raise ValueError(f"Expected a blank form: {name}")
        files[name] = data
    return files


def build(destination):
    files = collect()
    destination.mkdir(parents=True, exist_ok=True)
    for role, names in PACKS.items():
        output = destination / f"scopeledger-{role}.zip"
        with ZipFile(output, "x") as archive:
            for name in sorted(names):
                archive.writestr(ZipInfo(name), files[name], compress_type=ZIP_DEFLATED)
        with ZipFile(output) as check:
            if check.testzip() or sorted(names) != check.namelist():
                raise ValueError("Archive verification failed")
        print(hashlib.sha256(output.read_bytes()).hexdigest(), output.name)


if __name__ == "__main__":
    build(Path(sys.argv[1]))
