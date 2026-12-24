"""Offline checks of public preparation files only. No study data or network."""
import csv
from collections import Counter
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def check(root=ROOT):
    errors = []

    def require(ok, message):
        if not ok:
            errors.append(message)

    def table(name):
        with (root / name).open(encoding="utf-8", newline="") as stream:
            header, *rows = csv.reader(stream, strict=True)
        require(bool(header) and all(h.strip() for h in header)
                and len(set(header)) == len(header), name + " invalid header")
        require(all(len(row) == len(header) for row in rows), name + " row width")
        return header, rows

    _, briefs = table("B1/BRIEFS.csv")
    require(sorted(b[0] for b in briefs) == [f"{i:02}" for i in range(1, 13)]
            and len({b[3] for b in briefs}) == 12, "brief IDs or instructions")
    strata = {b[1] for b in briefs}
    require(len(strata) == 6 and {(b[1], b[2]) for b in briefs}
            == {(s, a) for s in strata for a in "XY"}, "author balance")

    _, schedule = table("../P2/SCHEDULE.csv")
    _, sessions = table("B1/SESSIONS.csv")
    expected = Counter()
    for family, reviewer, first, second, position in schedule:
        require({first, second} == {"A", "B"}, "crossover")
        for period, arm in enumerate((first, second), 1):
            expected[(str(period), reviewer, str((int(position)-1)//4+1),
                      position, family, arm, "600")] += 1
    require(Counter(map(tuple, sessions)) == expected, "schedule mismatch")
    require(Counter((s[0], s[1], s[3]) for s in sessions) ==
            Counter((p, r, str(i)) for p in "12" for r in ("R1", "R2")
                    for i in range(1, 13)), "session positions")
    require(Counter((s[0], s[4], s[5]) for s in sessions) ==
            Counter((p, f"F{i:02}", arm) for p in "12"
                    for i in range(1, 13) for arm in "AB"), "family balance")
    for p in "12":
        for r in ("R1", "R2"):
            subset = [s for s in sessions if s[:2] == [p, r]]
            require(Counter(s[5] for s in subset) == {"A": 6, "B": 6}
                    and len({s[4] for s in subset}) == 12, "reviewer balance")

    _, controls = table("B1/READINESS.csv")
    require(len(controls) == len({c[0] for c in controls}) == 13
            and all(c[1:] == ["", "pending", "", "", ""] for c in controls),
            "public readiness template must remain pending")
    for role, aid, cap, forms in [
        ("B2", "AUTHORITY", 220, ["EVIDENCE"]),
        ("P1", "BALANCE", 220, ["WORKSHEET"]),
        ("P2", "REVIEWER", 180, ["RESPONSE", "OPERATIONS"]),
    ]:
        for doc in (aid, "QA"):
            path = root / role / (doc + ".md")
            words = path.read_text(encoding="utf-8").split() if path.is_file() else []
            require(bool(words) and (doc == "QA" or len(words) <= cap),
                    f"{role}/{doc}.md missing, empty or over limit")
        for form in forms:
            name = f"{role}/{form}.csv"
            if not (root / name).is_file():
                errors.append(name + " missing")
                continue
            header, rows = table(name)
            require(not rows, name + " must be empty")
            if form == "EVIDENCE":
                required = {"event_id", "source_id", "revision", "exact_quote",
                            "utf8_start_byte_inclusive", "utf8_end_byte_exclusive",
                            "polarity", "decision", "reason", "T_utc", "K_utc"}
                require(required.issubset(header), "evidence fields missing")
            if form == "RESPONSE":
                require(header == "display_id disposition answer source_references rationale clarification_question".split(),
                        "response fields changed")
    return errors


if __name__ == "__main__":
    issues = check()
    for issue in issues:
        print(issue, file=sys.stderr)
    if issues:
        sys.exit(1)
    print("Public preparation checks passed. Human launch approval still required.")
