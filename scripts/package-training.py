"""Build coordinator archives from pinned code, public docs and fresh rehearsals only."""
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

base = Path(__file__).resolve().parents[1]
docs = base / "docs/research-v2"
commit = "f9f73250880eb91f6a641fc9e018ed8d6664b45d"
annotation = [
    "research/benchmark-v2/design.mjs", "research/benchmark-v2/practice.json",
    "research/reviewer/agreement.mjs", "research/annotation/localization.json",
    *[f"research/annotation/{f}.mjs" for f in "agreement schema store simulation form tool".split()],
    *[f"tests/annotation-{f}.test.mjs" for f in "agreement schema store".split()],
    "tests/annotation-browser.cjs"
]
evaluation = [
    "research/baseline/sheets.py", "research/evaluation/sheet.py",
    *[f"research/evaluation/{f}.mjs" for f in "dashboard dataset evaluate evidence metrics sheet statistics tool".split()],
    *[f"tests/evaluation-{f}.test.mjs" for f in "evidence metrics pipeline sheet statistics".split()],
    "tests/evaluation-dashboard.cjs"
]


def build(root):
    for name in annotation + evaluation:
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(check_output(["git", "show", commit + ":" + name], cwd=base))

    def simulate(part):
        return root / check_output(["node", f"research/{part}/tool.mjs", "simulate"], cwd=root, text=True).strip()

    (root / "SOURCE-COMMIT").write_text(commit + "\n")
    examples = {"SIMULATED/annotation/agreement.json": simulate("annotation").read_bytes()}
    report = simulate("evaluation")
    artifacts = ["report.json", "summary.md", "dashboard.html", "decisions.csv", "families.csv", "manifest.json"]
    hashes = []
    for name, goal in [("Goal-5-Annotation-Toolkit", 5), ("Goal-6-Evaluation-Toolkit", 6),
                       ("Goal-5-6-Continuation-Package", 7)]:
        files = {f: (root / f).read_bytes() for f in annotation + ["SOURCE-COMMIT"]}
        files.update(examples)
        guides = ["GOAL-5.md", "GOAL-5-SIMULATED.md"]
        if goal >= 6:
            files.update({f: (root / f).read_bytes() for f in evaluation})
            files.update({"SIMULATED/evaluation/" + f: (report / f).read_bytes() for f in artifacts})
            guides.extend(["GOAL-6.md", "GOAL-6-SIMULATED.md", "GOALS-7-8-PROMPT.txt"])
        if goal == 7:
            guides.extend(["GOALS-5-6-PROMPT.txt", "GOAL-4.md", "GOAL-3.md", "Goal-3-SIMULATED.md",
                           "GOAL-2.md", "GOAL-1.md", "OFFLINE-HISTORY.md"])
        for guide in guides:
            files["docs/research-v2/" + guide] = (docs / guide).read_bytes()
        files["README.md"] = ("# ScopeLedger • Coordinator materials only\n\n"
            "SIMULATED — NOT INDEPENDENT HUMAN EVIDENCE\n\n"
            "Use Node 24 from this directory. Start with docs/research-v2/GOAL-5.md. "
            "Keep keys, example responses and this archive away from reviewers. "
            "Release one isolated file at a time.\n\n"
            "Run `node research/annotation/tool.mjs simulate` to rehearse annotation.\n" +
            ("\nFor evaluation read docs/research-v2/GOAL-6.md and open SIMULATED/evaluation/dashboard.html offline. "
             "Run `node research/evaluation/tool.mjs simulate` to regenerate.\n" if goal >= 6 else "")).encode()
        files["SHA256SUMS"] = "".join(sha256(data).hexdigest()+"  "+f+"\n"
                                      for f, data in sorted(files.items())).encode()
        archive = docs / (name + ".zip")
        with ZipFile(archive, "w") as out:
            for path, data in sorted(files.items()):
                out.writestr(ZipInfo(path), data, compress_type=ZIP_DEFLATED)
        hashes.append(sha256(archive.read_bytes()).hexdigest()+"  "+archive.name+"\n")
    (docs / "GOALS-5-6-SHA256SUMS").write_text("".join(hashes))


if __name__ == "__main__":
    with TemporaryDirectory() as scratch:
        build(Path(scratch))
