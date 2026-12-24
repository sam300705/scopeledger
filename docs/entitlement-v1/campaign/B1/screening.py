"""Rehearse pilot rules on synthetic metadata. No labels or evidence are read."""
from collections import defaultdict
from dataclasses import dataclass
import csv
from pathlib import Path
from timing import measure

SCHEDULE = Path(__file__).resolve().parents[2] / "pilot/B1/SESSIONS.csv"


@dataclass(frozen=True)
class Review:
    period: int
    slot: str
    reviewer: str
    arm: str
    lock_ms: int | None
    intervals: tuple | None
    correct: bool | None
    safety: bool
    # Independently adjudicated, material B failure category. Empty means none.
    failure: str = ""
    load_ms: int | None = None


def screen(records, *, time_rule_approved=False):
    """Return a proposed disposition only. A safety report overrides missing data."""
    rows = list(records)
    if any(row.safety is True for row in rows):
        return "STOP"
    if type(time_rule_approved) is not bool:
        raise ValueError("Explicit timing policy required")
    with SCHEDULE.open(newline="", encoding="utf-8") as file:
        expected = {(int(s["period"]), s["family_slot"], s["reviewer"], s["arm"])
                    for s in csv.DictReader(file)}
    if len(expected) != 48:
        raise ValueError("Invalid schedule")
    seen = set()
    pairs = defaultdict(dict)
    missing = False
    for row in rows:
        key = row.period, row.slot, row.reviewer, row.arm
        if type(row.period) is not int or key not in expected or key in seen:
            raise ValueError("Unexpected or duplicate assignment")
        seen.add(key)
        if type(row.safety) is not bool or (row.correct is not None and type(row.correct) is not bool):
            raise ValueError("Invalid adjudication")
        if not isinstance(row.failure, str) or row.failure.strip() != row.failure:
            raise ValueError("Invalid failure code")
        if row.failure and (row.arm != "B" or row.correct is not False):
            raise ValueError("Inconsistent material failure")
        timing = measure(row.lock_ms, row.intervals)
        if row.load_ms is not None:
            if type(row.load_ms) is not int or not 0 <= row.load_ms <= timing.analysis_ms:
                raise ValueError("Invalid load duration")
            if row.intervals and row.intervals[0][0] < row.load_ms:
                raise ValueError("Activity before load")
        if row.period == 1:
            if row.load_ms is None or timing.analysis_ms <= row.load_ms:
                missing = True
            if not timing.accepted or row.correct is None or timing.active_ms is None:
                missing = True
            pairs[row.slot][row.arm] = row, timing
    if missing or len(pairs) != 12 or any(set(pair) != {"A","B"} for pair in pairs.values()):
        return "INCONCLUSIVE"
    recurring = defaultdict(set)
    costly = set()
    for slot, pair in pairs.items():
        code = pair["B"][0].failure
        if code:
            recurring[code].add(slot)
        if all(t.expensive for _, t in pair.values()):
            costly.add(slot)
    flagged = set().union(*(slots for slots in recurring.values() if len(slots) >= 2))
    if time_rule_approved and len(costly) >= 2:
        flagged.update(costly)
    if not flagged:
        return "NO_TRIGGER"
    if all(pairs[s]["A"][0].correct and pairs[s]["A"][1].under_five for s in flagged):
        return "RETAIN_CHECKLIST"
    return "DESIGN_REVIEW_ONLY"
