"""Offline rehearsal of deadline and active-time rules, using integer milliseconds."""
from dataclasses import dataclass

LIMIT = 600_000


@dataclass(frozen=True)
class Timing:
    accepted: bool
    analysis_ms: int
    active_ms: int | None
    under_five: bool
    expensive: bool


def measure(lock_ms, intervals=None):
    """Intervals are [start,end) from opening. None means no telemetry."""
    if lock_ms is not None and (type(lock_ms) is not int or lock_ms < 0):
        raise ValueError("Invalid lock time")
    accepted = lock_ms is not None and lock_ms <= LIMIT
    elapsed = lock_ms if accepted else LIMIT
    active = None
    if intervals is not None:
        active = 0
        previous = 0
        for start, end in intervals:
            if type(start) is not int or type(end) is not int:
                raise ValueError("Integer milliseconds required")
            if not previous <= start < end <= elapsed:
                raise ValueError("Overlapping, unordered or out-of-session interval")
            active += end - start
            previous = end
    return Timing(accepted, elapsed, active, accepted and elapsed < 300_000,
                  accepted and active is not None and active >= 480_000)
