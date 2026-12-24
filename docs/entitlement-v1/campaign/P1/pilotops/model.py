"""Operator metadata v1. No response, evidence or answer inputs."""
import csv
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import io
import json
from pathlib import Path
import re

BASE = Path(__file__).resolve().parents[3]
UTC = timezone.utc
LIMIT = 600000
GAP = timedelta(hours=168)
SLOTS = 'period reviewer block position family_slot arm cap_seconds'.split()
CONTROL = SLOTS + 'session_id private_display_id scheduled_utc locked incident_flag'.split()
OPS = ('session_id display_id period opened_utc load_ms active_intervals_ms '
       'active_reconciliation_ms submitted_ms elapsed_ms completion_status native_status '
       'native_response_ref native_latency_ms locked_utc lock_digest recognition_utc '
       'recognition carryover_notes safety_incident_ref access_incident_ref custody_verified '
       'custodian_id verified_utc manifest_digest').split()
INCIDENTS = ('safety_incident_ref', 'access_incident_ref')
MISSING = ('', 'NA')


class Invalid(ValueError):
    """Only literal, non-sensitive diagnostic codes allowed."""


def need(condition, code):
    if not condition:
        raise Invalid(code)


def read(text, header, alerts=None):
    need(len(text) <= 2_000_000, 'size')
    stream = csv.reader(io.StringIO(text, newline=''), strict=True)
    names = next(stream, [])
    # Scan incident columns before rejecting row shape, duplicates or missing slots.
    rows = []
    for row in stream:
        if alerts is not None:
            for key, value in zip(names, row):
                if ((key in INCIDENTS and value not in MISSING) or
                        (key == 'incident_flag' and value not in ('', 'no', 'NA'))):
                    alerts.add('incident')
        rows.append(row)
    need(names == header, 'header')
    need(all(len(r) == len(header) for r in rows), 'width')
    return [dict(zip(header, row)) for row in rows]


def frozen():
    source = BASE / 'P2/SCHEDULE.csv'
    need(sha256(source.read_bytes()).hexdigest() ==
         '5402961bbdb983b7fcd0a0155955912ec4f410e3e156c49d74a1aacafa9becec', 'assignment_version')
    assignments = read(source.read_text(), 'family_id reviewer_id first_arm second_arm order_index'.split())
    expected = []
    for period in '12':
        for reviewer in ('R1','R2'):
            group = [r for r in assignments if r['reviewer_id'] == reviewer]
            need([r['order_index'] for r in group] == list(map(str,range(1,13))), 'order')
            need(sorted(r['family_id'] for r in group) == [f'F{i:02}' for i in range(1,13)], 'families')
            for i,r in enumerate(group):
                need({r['first_arm'],r['second_arm']} == {'A','B'}, 'crossover')
                arm = r['first_arm' if period == '1' else 'second_arm']
                expected.append(dict(zip(SLOTS,[period,reviewer,str(i//4+1),str(i+1),
                                                r['family_id'],arm,'600'])))
            for i in (12,8,4):
                need(sorted(r['arm'] for r in expected[len(expected)-i:len(expected)-i+4])
                     == list('AABB'), 'balance')
        for n in range(1,13):
            need(sorted(r['arm'] for r in expected[-24:] if r['family_slot']==f'F{n:02}')
                 == ['A','B'], 'pair')
    need(len(assignments)==24, 'assignments')
    slots = BASE/'pilot/B1/SESSIONS.csv'
    need(sha256(slots.read_bytes()).hexdigest() ==
         '381fa733dc0ecf5b4e248b04c888bfe4c98cabfd0569bfb30e9baa0299fb2dc3', 'schedule_version')
    need(read(slots.read_text(),SLOTS)==expected,'schedule')
    return expected


def instant(text):
    try:
        dt = datetime.fromisoformat(text)
        need(stamp(dt) == text, 'utc')
        return dt
    except (ValueError, OverflowError):
        raise Invalid('utc') from None


def stamp(dt):
    need(dt.tzinfo is not None, 'utc')
    return dt.astimezone(UTC).isoformat(timespec='milliseconds').replace('+00:00','Z')


def ms(value):
    need(re.fullmatch(r'0|[1-9][0-9]{0,5}', value) and int(value)<=LIMIT, 'milliseconds')
    return int(value)


def active(start, end, spans):
    need(type(start) is int and type(end) is int and 0 <= start < end <= LIMIT, 'load_lock')
    need(type(spans) is list, 'intervals')
    last, total = start, 0
    for pair in spans:
        need(type(pair) is list and len(pair)==2 and all(type(x) is int for x in pair), 'intervals')
        a,b = pair
        need(last <= a < b <= end, 'interval_order')
        total += b-a
        last = b
    return total


def opaque(value):
    return bool(re.fullmatch('[a-f0-9]{32}',value))


def check_row(r, c):
    need(r['period']==c['period'] and r['display_id']==c['private_display_id'], 'join')
    need(c['locked']=='yes' and c['incident_flag'] in ('yes','no'), 'control_flags')
    incident = any(r[k] not in MISSING for k in INCIDENTS)
    need(incident == (c['incident_flag']=='yes'), 'incident_mismatch')
    start, end = instant(r['opened_utc']), instant(r['locked_utc'])
    elapsed, load = ms(r['elapsed_ms']), ms(r['load_ms'])
    need(end-start == timedelta(milliseconds=elapsed), 'clock')
    status = r['completion_status']
    need(status in ('submitted','timeout','technical_failure','unsupported','malformed','absent'), 'status')
    if status == 'submitted':
        need(ms(r['submitted_ms']) == elapsed, 'submission')
    else:
        need(r['submitted_ms']=='NA', 'submission')
        if status == 'timeout':
            need(elapsed==LIMIT, 'timeout')
    try:
        intervals = json.loads(r['active_intervals_ms'])
    except (ValueError, RecursionError):
        raise Invalid('intervals_missing_or_invalid') from None
    total = active(load,elapsed,intervals)
    need(total==ms(r['active_reconciliation_ms']), 'active_sum')
    native = r['native_status']
    need(native in ('unsupported','unknown','calculated','technical_failure','timeout','absent'), 'native')
    need(c['arm']!='A' or native=='unsupported', 'native_arm')
    if native in ('unknown','calculated'):
        need(opaque(r['native_response_ref']) and ms(r['native_latency_ms'])<=elapsed,'native_timing')
    else:
        need(r['native_response_ref']==r['native_latency_ms']=='NA','native_missingness')
    need(r['recognition'] in ('yes','no','unsure'), 'recognition_missing')
    recognized = instant(r['recognition_utc'])
    need(recognized>end, 'recognition_time')
    notes = r['carryover_notes']
    need(notes in ('none','possible','unsure') and
         (r['recognition']!='no' or notes=='none'), 'carryover')
    need(r['custody_verified']=='yes' and opaque(r['custodian_id']) and
         instant(r['verified_utc'])>=recognized,'custody')
    for field in ('lock_digest','manifest_digest'):
        need(re.fullmatch('[0-9a-f]{64}',r[field]), 'digest')
    need(native not in ('technical_failure','absent','timeout'), 'native_incomplete')
    need(status=='submitted','incomplete')
    return start,end


def chronology(pairs):
    for (c,start,end), (d,next_start,_) in zip(pairs,pairs[1:]):
        need(next_start >= end, 'overlap_or_order')
        if c['period'] != d['period']:
            need(next_start-end>=GAP, 'gap')


def validate(control, operations):
    alerts, errors = set(), []
    tables = []
    for text, header, label in [(control,CONTROL,'control'),(operations,OPS,'operations')]:
        try:
            tables.append(read(text,header,alerts))
        except (csv.Error,Invalid) as e:
            errors.append([label,0,str(e) if isinstance(e,Invalid) else 'csv'])
            tables.append([])
    controls, records = tables
    try:
        schedule = frozen()
    except (ValueError, OSError, csv.Error):
        errors.append(['calendar',0,'frozen_source'])
        schedule = []
    if len(controls)!=48:
        errors.append(['control',0,'count'])
    ids, seen, joined = set(), set(), {}
    for i,c in enumerate(controls,1):
        if i>len(schedule) or any(c[k]!=schedule[i-1][k] for k in SLOTS):
            errors.append(['control',i,'assignment'])
        for key in ('session_id','private_display_id'):
            value = c[key]
            if not opaque(value) or value in ids:
                errors.append(['control',i,'identity'])
            ids.add(value)
    by_id = {c['session_id']:c for c in controls}
    for i,r in enumerate(records,1):
        sid = r['session_id']
        if sid not in by_id or sid in seen:
            errors.append(['operations',i,'unknown_or_duplicate'])
            continue
        seen.add(sid)
        try:
            c = by_id[sid]
            joined[sid] = check_row(r,c)
        except Invalid as e:
            errors.append(['operations',i,str(e)])
    for i,c in enumerate(controls,1):
        if c['session_id'] not in seen:
            errors.append(['control',i,'missing_session'])
    try:
        planned = [(c,instant(c['scheduled_utc'])) for c in controls]
        chronology([(c,t,t+timedelta(minutes=10)) for c,t in planned])
        chronology([(c,*joined[c['session_id']]) for c in controls if c['session_id'] in joined])
    except (Invalid,OverflowError) as e:
        errors.append(['calendar',0,str(e) if isinstance(e,Invalid) else 'range'])
    return {'version':1,'incident':bool(alerts),'errors':errors,
            'missing':len(set(by_id)-seen),'valid':not (alerts or errors)}
