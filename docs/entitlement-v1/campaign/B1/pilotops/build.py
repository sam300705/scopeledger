"""Build reproducible, role-separated kits from a frozen public snapshot."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
LOCK = HERE / "public-inputs.json"
LOCAL = "campaign/B1/pilotops/"
PATHS = tuple(LOCAL + n for n in ("START.md", "SUMMARY.md", "AUTHOR.md", "KEY.csv")) + (
    "pilot/B1/RUNBOOK.md", "pilot/B1/READINESS.csv", "pilot/B1/REVIEWER-CANDIDATE.md",
    "pilot/P2/OPERATIONS.csv", "pilot/P2/RESPONSE.csv", "P2/PROTOCOL.md",
    "P2/CODEBOOK.md", "P2/RESULTS.csv", "pilot/B1/BRIEFS.csv", "pilot/B1/SESSIONS.csv",
    "P2/SCHEDULE.csv",
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def snapshot(root=ROOT):
    expected = json.loads(LOCK.read_text(encoding="utf8"))
    if set(expected) != set(PATHS):
        raise ValueError("Unexpected input inventory")
    files = {}
    for name in PATHS:
        path = root / name
        if path.resolve() != path or not path.is_file():
            raise ValueError("Unexpected input path")
        data = path.read_bytes()
        if digest(data) != expected[name]:
            raise ValueError("Public input changed: " + name)
        files[path.name] = data
    return files


def rows(data):
    return list(csv.reader(io.StringIO(data.decode("utf8"), newline=""), strict=True))


def assemble(files):
    files = files.copy()
    for name in ("KEY.csv", "OPERATIONS.csv", "RESPONSE.csv", "RESULTS.csv"):
        header, *body = rows(files[name])
        if body or not header or len(set(header)) != len(header):
            raise ValueError("Expected a blank form")
    briefs = rows(files.pop("BRIEFS.csv"))[1:]
    header, *sessions = rows(files.pop("SESSIONS.csv"))
    assignments = rows(files.pop("SCHEDULE.csv"))[1:]
    expected = [[period, reviewer, str((int(pos)-1)//4+1), pos, family, arm, "600"]
                for family, reviewer, first, second, pos in assignments
                for period, arm in (("1", first), ("2", second))]
    if len(briefs) != 12 or len(sessions) != 48 or sorted(expected) != sorted(sessions):
        raise ValueError("Allocation mismatch")
    control = io.StringIO(newline="")
    writer = csv.writer(control)
    writer.writerow(header + ["session_id", "private_display_id", "scheduled_utc", "locked", "incident_flag"])
    for i, row in enumerate(sessions, 1):
        writer.writerow(row + [f"S{i:02}", "", "", "", ""])
    files["CONTROL.csv"] = control.getvalue().encode()
    packs = {"owner": files, "expert": {"KEY.csv": files["KEY.csv"]},
             "reviewer": {n: files[n] for n in ("REVIEWER-CANDIDATE.md", "RESPONSE.csv")}}
    for role in "XY":
        items = [r[3] for r in briefs if r[2] == role]
        if len(items) != 6:
            raise ValueError("Author imbalance")
        name = f"WRITER-{role}.txt"
        files[name] = "".join(f"{i}. {s}\n" for i, s in enumerate(items, 1)).encode()
        packs["writer-" + role] = {"AUTHOR.md": files["AUTHOR.md"], name: files[name]}
    return packs


def archive(files):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as output:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100600 << 16
            output.writestr(info, data)
    return buffer.getvalue()


def kit(output):
    data = archive(assemble(snapshot())["owner"])
    with Path(output).open("xb") as stream:
        stream.write(data)


def release(folder):
    packs = assemble(snapshot())
    folder.mkdir(mode=0o700, exist_ok=False)
    manifest = []
    for role, files in sorted(packs.items()):
        data = archive(files)
        name = f"{role}.zip"
        with (folder / name).open("xb") as stream:
            stream.write(data)
        manifest.append(f"{digest(data)}  {name}\n")
    (folder / "SHA256SUMS").write_bytes("".join(manifest).encode())


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--release":
        release(Path(sys.argv[2]))
    elif len(sys.argv) == 2:
        kit(sys.argv[1])
    else:
        sys.exit("Use build.py OUTPUT.zip or build.py --release NEW_DIRECTORY")
