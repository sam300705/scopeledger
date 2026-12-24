"""Regression oracle for the frozen public matrix only."""
import csv
import io
import re
import subprocess
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MATRIX = ROOT / 'B2/MATRIX.csv'
BASE = '3826233892564a6101798b1a1a21a6aac36550ca'
HEADER = 'case_id actor action scope revision T K proof opposing_proof authority reason question'.split()
ASSUMPTIONS = {
    'D03': 'Missing grant proof, no certified exclusion.',
    'D10': 'Exclusive H7 route cannot widen project P.',
    'D11': 'Exclusive H7 route cannot widen Design.',
    'D18': 'June 5 ban overrides delegation at issuance, no other route.',
    'D26': 'Later of stated effect and verified receipt governs inclusively. Receipt disputed.',
    'D27': 'No exclusive root. Alternative mandate unresolved.',
}


def parse(data):
    reader = csv.reader(io.StringIO(data, newline=''), strict=True)
    if next(reader, None) != HEADER:
        raise ValueError('header')
    cases = {}
    for row in reader:
        if len(row) != len(HEADER):
            raise ValueError(f'line {reader.line_num}: width')
        item = dict(zip(HEADER, row))
        key = item['case_id']
        if key in cases:
            raise ValueError(f'{key}: duplicate')
        for field, value in item.items():
            if not value.strip() and field not in ('opposing_proof', 'question'):
                raise ValueError(f'{key}: missing {field}')
        for field in ('T', 'K'):
            value = item[field]
            if not re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z', value):
                raise ValueError(f'{key}: UTC {field}')
            datetime.strptime(value, '%Y-%m-%dT%H:%M:%SZ')
        cases[key] = item
    return cases


def check(data):
    rows = parse(data)
    labels = dict(re.findall(r'^\| (D\d+) \| (\w+) ', (ROOT/'pilot/B2/QA.md').read_text(encoding='utf8'), re.M))
    if set(rows) != set(labels) or len(rows) != 27:
        raise ValueError('case coverage')
    early, late = rows['D07'], rows['D08']
    if early['T'] != late['T'] or not early['K'] < '2026-06-20T00:00:00Z' == late['K']:
        raise ValueError('withdrawal visibility')
    original = parse(subprocess.check_output(
        ['git', 'show', BASE + ':docs/entitlement-v1/B2/MATRIX.csv'], cwd=ROOT).decode())
    counts = Counter()
    for key, row in rows.items():
        label = row['authority']
        if label not in ('permitted', 'denied', 'unknown'):
            raise ValueError(f'{key}: outcome')
        if label != labels[key]:
            raise ValueError(f'{key}: label mismatch')
        counts[label] += 1
        for field in HEADER:
            if row[field] != original[key][field]:
                raise ValueError(f'{key}: changed {field}')
    if counts != dict(permitted=7, denied=10, unknown=10):
        raise ValueError('distribution')
    return counts


if __name__ == '__main__':
    for case, note in ASSUMPTIONS.items():
        print('B1 assumption', case, note)
    try:
        print(check((Path(sys.argv[1]) if sys.argv[1:] else MATRIX).read_text(encoding='utf8')))
    except (ValueError, csv.Error, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'Audit failed: {error}')
