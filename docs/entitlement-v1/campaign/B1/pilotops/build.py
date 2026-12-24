"""Build a coordinator-only kit of public blanks. Never use on filled copies."""
import csv
import io
from pathlib import Path
import sys
import zipfile

here = Path(__file__).resolve().parent
base = here.parents[2]
pilot = base / "pilot"

def read(path):
    with path.open(encoding="utf8",newline="") as f:
        return list(csv.reader(f, strict=True))

def kit(output):
    files = [here/n for n in ("START.md","SUMMARY.md","AUTHOR.md","KEY.csv")]
    files += [pilot/n for n in ("B1/RUNBOOK.md","B1/READINESS.csv",
        "B1/REVIEWER-CANDIDATE.md","P2/OPERATIONS.csv","P2/RESPONSE.csv")]
    files += [base/"P2"/n for n in ("PROTOCOL.md","CODEBOOK.md","RESULTS.csv")]
    for f in files:
        if f.suffix == ".csv":
            header,*rows = read(f)
            if f.name == "READINESS.csv":
                if len(rows)!=13 or any(r[1:]!=["","pending","","",""] for r in rows):
                    raise ValueError("Readiness template changed")
            elif rows:
                raise ValueError("Filled form")
    briefs = read(pilot/"B1/BRIEFS.csv")[1:]
    header,*sessions = read(pilot/"B1/SESSIONS.csv")
    if len(briefs)!=12 or len(sessions)!=48:
        raise ValueError("Run preflight first")
    control = io.StringIO()
    writer = csv.writer(control)
    writer.writerow(header+["session_id","private_display_id","scheduled_utc","locked","incident_flag"])
    for i,row in enumerate(sessions,1):
        writer.writerow(row+[f"S{i:02}","","","",""])
    with zipfile.ZipFile(output,"x",zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f,f.name)
        z.writestr("CONTROL.csv",control.getvalue())
        for role in "XY":
            items = [r[3] for r in briefs if r[2]==role]
            if len(items)!=6:
                raise ValueError("Author imbalance")
            z.writestr(f"WRITER-{role}.txt","".join(f"{i}. {s}\n" for i,s in enumerate(items,1)))

if __name__ == "__main__":
    kit(sys.argv[1])
