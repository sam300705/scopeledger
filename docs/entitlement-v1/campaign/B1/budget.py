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
