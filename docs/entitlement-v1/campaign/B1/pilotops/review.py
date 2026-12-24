"""Offline structural checks. Never print submitted values or make launch decisions."""
import csv
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import sys
from build import rows, snapshot


def readiness(data):
    expected, *controls = rows(snapshot()["READINESS.csv"])
    header, *entries = rows(data)
    if header != expected or len(entries) != len(controls):
        raise ValueError()
    pending = []
    last = None
    for row, control in zip(entries, controls):
        name, owner, state, ref, approver, date = row
        if name != control[0]:
            raise ValueError()
        if state in ("pending", "blocked"):
            pending.append(name)
            continue
        if state != "verified" or not all(re.fullmatch(r"[A-Za-z0-9_-]{1,64}", v)
                                           for v in (owner, ref, approver)):
            raise ValueError()
        stamp = datetime.strptime(date, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        if stamp > datetime.now(timezone.utc):
            raise ValueError()
        if name == "launch_authorization" and (pending or (last and last > stamp)):
            raise ValueError()
        last = max(last or stamp, stamp)
    return {"state": "HOLD" if pending else "MANUAL_REVIEW", "pending": pending}


FIELDS = ("safety_stop", "controls_verified", "adjudication_complete", "time_rule_approved",
          "paired", "both_correct", "only_a", "only_b", "neither", "missing_timing",
          "largest_repeated_b_failure", "both_at_least_480s", "all_flagged_a_safe_correct_under_300s")


def screen(data):
    if data.get("safety_stop") is True:
        return "STOP"
    if set(data) != set(FIELDS):
        raise ValueError()
    if any(v is None for v in data.values()):
        return "INCONCLUSIVE"
    for key in (*FIELDS[:4], FIELDS[-1]):
        if type(data[key]) is not bool:
            raise ValueError()
    for key in FIELDS[4:-1]:
        if type(data[key]) is not int or not 0 <= data[key] <= 12:
            raise ValueError()
    n = data["paired"]
    failed = data["largest_repeated_b_failure"]
    costly = data["both_at_least_480s"]
    if (sum(data[k] for k in FIELDS[5:9]) != n or failed > data["only_a"] + data["neither"]
            or costly + data["missing_timing"] > n):
        raise ValueError()
    if n != 12 or data["missing_timing"] or not (
            data["controls_verified"] and data["adjudication_complete"]):
        return "INCONCLUSIVE"
    time_trigger = data["time_rule_approved"] and costly >= 2
    if not time_trigger and failed < 2:
        return "NO_TRIGGER"
    if data[FIELDS[-1]]:
        if time_trigger or data["only_a"] < failed:
            raise ValueError()
        return "RETAIN_CHECKLIST"
    return "DESIGN_REVIEW_ONLY"


def unique(pairs):
    if len(dict(pairs)) != len(pairs):
        raise ValueError()
    return dict(pairs)


def main(args):
    if len(args) != 2 or args[0] not in ("readiness", "aggregate"):
        return 2
    try:
        with Path(args[1]).open("rb") as source:
            data = source.read(65537)
        if len(data) > 65536:
            raise ValueError()
        if args[0] == "readiness":
            report = readiness(data)
        else:
            report = {"state": screen(json.loads(data, object_pairs_hook=unique))}
    except (ValueError, TypeError, AttributeError, OSError, RecursionError, csv.Error):
        print("INVALID — check schema, completeness and consistency locally")
        return 2
    print(json.dumps(report))
    return 1 if report["state"] in ("STOP", "HOLD", "INCONCLUSIVE") else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
