"""Public rehearsal only. Compare prefiltered source packets without logging text."""
from datetime import datetime
from hashlib import sha256
import json


def instant(value):
    if not isinstance(value, str) or not value.endswith("Z"):
        raise ValueError("UTC timestamp required")
    dt = datetime.fromisoformat(value[:-1]+"+00:00")
    if dt.isoformat(timespec="milliseconds").replace("+00:00", "Z") != value:
        raise ValueError("Canonical UTC milliseconds required")
    return dt


def audit(packet, *, tenant, cutoff, known):
    """Each record represents one dated public excerpt. Reject rather than truncate."""
    t, k = instant(cutoff), instant(known)
    if not isinstance(packet, list) or not 1 <= len(packet) <= 20:
        raise ValueError("Invalid record count")
    seen = set()
    size = 0
    for record in packet:
        if not isinstance(record, dict) or set(record) != {
                "tenant", "source", "revision", "effective", "recorded", "text"}:
            raise ValueError("Unexpected source schema")
        if any(not isinstance(v, str) or not v.strip() for v in record.values()):
            raise ValueError("Missing field")
        if record["tenant"] != tenant or instant(record["effective"]) > t or instant(record["recorded"]) > k:
            raise ValueError("Out of scope or cutoff")
        key = record["source"], record["revision"]
        if key in seen:
            raise ValueError("Duplicate revision")
        seen.add(key)
        size += len(record["text"].encode("utf8"))
    if size > 12000:
        raise ValueError("Source budget exceeded")
    raw = json.dumps([cutoff, known, packet], sort_keys=True, ensure_ascii=False).encode()
    return len(packet), size, sha256(raw).hexdigest()


def compare(left, right, **context):
    result = audit(left, **context)
    if result != audit(right, **context):
        raise ValueError("Source parity failed")
    return result


def matched_views(left, right, *, tenant, cutoff, known):
    """Compare public rehearsal views, allowing only bounded display differences.

    A highlight is (source, revision, start_byte, end_byte, quote, polarity).
    The caller still verifies source permissions, meaning and summary neutrality.
    """
    for date in (cutoff, known):
        if instant(date).isoformat(timespec="milliseconds")[11:23] != "23:59:59.999":
            raise ValueError("Use UTC end of day")
    for view in (left, right):
        if set(view) != {"records", "request", "demand", "highlights", "summary"}:
            raise ValueError("Unexpected view schema")
        if type(view["demand"]) is not int or not 0 < view["demand"] < 2**53:
            raise ValueError("Invalid demand")
        if not isinstance(view["request"], str) or not view["request"].strip():
            raise ValueError("Missing request")
        if not isinstance(view["summary"], str) or len(view["summary"].encode()) > 1000:
            raise ValueError("Summary budget exceeded")
    if (left["request"], left["demand"]) != (right["request"], right["demand"]):
        raise ValueError("Request mismatch")
    result = compare(left["records"], right["records"], tenant=tenant, cutoff=cutoff, known=known)
    sources = {(r["source"], r["revision"]): r["text"].encode() for r in left["records"]}
    for view in (left, right):
        spans = view["highlights"]
        if not isinstance(spans, list) or len(spans) > 8:
            raise ValueError("Highlight budget exceeded")
        counts = {"support": 0, "oppose": 0}
        seen = set()
        size = 0
        for source, rev, start, end, quote, side in spans:
            key = source, rev, start, end
            raw = sources.get((source, rev), b"")
            if (type(start) is not int or type(end) is not int or
                    not 0 <= start < end <= len(raw) or key in seen or
                    not isinstance(quote, str) or raw[start:end] != quote.encode()):
                raise ValueError("Invalid or repeated citation")
            seen.add(key)
            size += end - start
            if side not in counts or counts[side] >= 4 or size > 2000:
                raise ValueError("Highlight budget exceeded")
            counts[side] += 1
    return result


def conflict_excerpts(view, **context):
    """Rebuild practice conflict text only from verified opposing highlights."""
    matched_views(view, view, **context)
    return tuple(quote for _, _, _, _, quote, side in view["highlights"] if side == "oppose")
