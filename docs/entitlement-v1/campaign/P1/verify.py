"""Operator only. Check the seven frozen public rows, never arbitrary ledgers."""
import csv
import io
import math
from pathlib import Path
from statistics import median
from time import perf_counter_ns

ROOT = Path(__file__).resolve().parents[2]
REPLAY = ROOT / 'P1/REPLAY.csv'
HEADER = ('event_id action target quantity T K granted_before held_before consumed_before '
          'available_before granted_after held_after consumed_after available_after reason').split()
ACTIONS = 'grant reserve release release convert consume reverse'.split()
TARGETS = ['', '', 'E2', 'E2', 'E2', '', 'E6']
QUANTITIES = [8, 5, 2, 1, 2, 3, 1]
UNIT = 'revision-round'
MAX = 2**53 - 1


def require(condition, why):
    if not condition:
        raise ValueError(why)


def natural(text):
    require(text.isascii() and text.isdecimal() and len(text) <= 16, 'precision')
    n = int(text)
    require(str(n) == text and n <= MAX, 'unsafe or noncanonical')
    return n


def verify(text, units=(UNIT,) * 7):
    require(len(text) <= 4096, 'size')
    reader = csv.reader(io.StringIO(text, newline=''), strict=True)
    require(next(reader, []) == HEADER, 'header')
    rows = list(reader)
    require(len(rows) == 7 and tuple(units) == (UNIT,) * 7, 'count or dimension')
    state = (0, 0, 0, 0)
    q = []
    for i, row in enumerate(rows):
        require(len(row) == len(HEADER) and row[-1].strip(), 'row shape')
        event, action, target, amount, t, k = row[:6]
        require(event == f'E{i+1}' and action == ACTIONS[i], 'identity or order')
        require(target == TARGETS[i], 'target')
        require(t == k == f'2026-04-0{i+1}T00:00:00.000Z', 'cutoff')
        n = natural(amount)
        require(n > 0, 'quantity')
        q.append(n)
        g, h, c, a = state
        before = tuple(map(natural, row[6:10]))
        after = tuple(map(natural, row[10:14]))
        require(before == state, 'before')
        if i in (2, 3, 4):
            require(n <= h, 'hold residual')
        if i in (1, 5):
            require(n <= a, 'capacity')
        if i == 6:
            require(n <= q[5], 'direct residual')
        require(n == QUANTITIES[i], 'fixture quantity')
        # Indexed by fixed position, intentionally no event dispatcher.
        move = [(n,0,0,n), (0,n,0,-n), (0,-n,0,n), (0,-n,0,n),
                (0,-n,n,0), (0,0,n,-n), (0,0,-n,n)][i]
        state = tuple(x+y for x, y in zip(before, move))
        g, h, c, a = state
        require(after == state and min(state) >= 0 and max(state) <= MAX, 'after')
        require(g == a+h+c and a == g-h-c, 'conservation')
    grant, hold, left, right, converted, used, undone = q
    require((g,h,c) == (grant, hold-left-right-converted, converted+used-undone), 'aggregate')
    covered = min(a, 6)
    result = (*state, covered, 6-covered)
    require(result == (8,0,4,4,4,2), 'split')
    return result


if __name__ == '__main__':
    text = REPLAY.read_text(encoding='utf8')
    print(verify(text), REPLAY.stat().st_size, 'bytes')
    for _ in range(100):
        verify(text)
    times = []
    for _ in range(2000):
        start = perf_counter_ns()
        verify(text)
        times.append((perf_counter_ns()-start)/1000)
    print('microseconds median / p95', median(times), sorted(times)[math.ceil(.95*len(times))-1])
