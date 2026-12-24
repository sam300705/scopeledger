"""Public rehearsal only. Neither raw text nor identifiers belong in diagnostics."""
import hashlib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'B1'))
import budget

VERSION = 'public-packet/1'
SCOPE = 'tenant project contract service unit timezone cutoff known'
RECORD = 'tenant source revision effective recorded text'
VIEW = 'records request demand highlights summary'


class Invalid(ValueError):
    """Only fixed messages with no input interpolation."""


def require(ok, message):
    if not ok:
        raise Invalid(message)


def shape(obj, keys, where):
    require(type(obj) is dict and set(obj) == set(keys.split()), where + ' fields')


def unique(pairs):
    require(len(dict(pairs)) == len(pairs), 'duplicate JSON member')
    return dict(pairs)


def reject_constant(_):
    raise Invalid('invalid numeric constant')


def load(path):
    try:
        return json.loads(Path(path).read_bytes().decode('utf-8'),
                          object_pairs_hook=unique, parse_constant=reject_constant)
    except Invalid:
        raise
    except (ValueError, OSError, RecursionError):
        raise Invalid('unreadable UTF-8 JSON') from None


def encoded(value, where, blank=False):
    require(type(value) is str and (blank or value.strip()), where)
    try:
        return value.encode('utf8')
    except UnicodeError:
        raise Invalid(where) from None


def identifier(value, where):
    require(type(value) is str and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,63}', value), where)


def utc_end(date):
    require(type(date) is str and re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', date),
            'UTC calendar date')
    return time(date + 'T23:59:59.999Z', 'calendar date')


def time(value, field, day=False):
    try:
        budget.instant(value)
    except (ValueError, OverflowError):
        raise Invalid(field + ' UTC milliseconds') from None
    if day:
        require(value.endswith('T23:59:59.999Z'), field + ' UTC day end')
    return value


def scope_check(scope):
    shape(scope, SCOPE, 'scope')
    for key in ('tenant', 'project', 'contract', 'service', 'unit'):
        identifier(scope[key], 'scope ' + key)
    require(scope['timezone'] == 'UTC', 'scope timezone')
    for key in ('cutoff', 'known'):
        time(scope[key], key, True)


def visible(records, scope, history=False):
    require(type(records) is list and records, 'missing records')
    result = []
    sources = set()
    for row in records:
        shape(row, RECORD, 'record')
        require(row['tenant'] == scope['tenant'], 'record tenant')
        for field in ('source', 'revision'):
            identifier(row[field], 'record ' + field)
        encoded(row['text'], 'record text')
        recorded = time(row['recorded'], 'recorded')
        effective = time(row['effective'], 'effective')
        if recorded > scope['known'] or effective > scope['cutoff']:
            require(history, 'record outside visible cutoffs')
            continue
        require(row['source'] not in sources, 'duplicate source or conflicting revision')
        sources.add(row['source'])
        result.append(row)
    require(1 <= len(result) <= 20, 'visible record count')
    require(sum(len(r['text'].encode()) for r in result) <= 12000, 'source byte budget')
    return result


def citations(view):
    spans = view['highlights']
    require(type(spans) is list and len(spans) <= 8, 'highlight count')
    data = {(r['source'], r['revision']): r['text'].encode() for r in view['records']}
    seen = set()
    total = 0
    sides = {'support': 0, 'oppose': 0}
    for span in spans:
        require(type(span) is list and len(span) == 6, 'highlight fields')
        source, rev, start, end, quote, side = span
        identifier(source, 'highlight source')
        identifier(rev, 'highlight revision')
        raw = data.get((source, rev))
        require(raw is not None, 'highlight source or revision mismatch')
        require(type(start) is int and type(end) is int and 0 <= start < end <= len(raw),
                'highlight byte range')
        require(raw[start:end] == encoded(quote, 'highlight quote', True),
                'highlight quote or UTF-8 boundary')
        key = (source, rev, start, end)
        require(key not in seen, 'duplicate or conflicting highlight')
        seen.add(key)
        require(type(side) is str and side in sides, 'highlight polarity')
        sides[side] += 1
        total += end - start
        require(sides[side] <= 4, 'polarity budget')
        require(total <= 2000, 'highlight byte budget')


def digest(obj):
    raw = json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(raw).hexdigest()


def validate(pin, history, packet):
    shape(pin, 'version scope sha256', 'pin')
    shape(history, 'version scope records', 'history')
    shape(packet, 'version scope view', 'packet')
    scope = pin['scope']
    scope_check(scope)
    for item in (pin, history, packet):
        require(item['version'] == VERSION, 'unsupported version')
        require(item['scope'] == scope, 'scope mismatch')
    require(type(pin['sha256']) is str and re.fullmatch('[0-9a-f]{64}', pin['sha256']),
            'missing or invalid independent pin')
    view = packet['view']
    shape(view, VIEW, 'view')
    encoded(view['request'], 'request')
    require(type(view['demand']) is int and 0 < view['demand'] < 2**53, 'demand')
    require(len(encoded(view['summary'], 'summary', True)) <= 1000, 'summary byte budget')
    rows = visible(view['records'], scope)
    expected = visible(history['records'], scope, history=True)
    require(rows == expected, 'missing, changed or reordered visible history')
    citations(view)
    context = {key: scope[key] for key in ('tenant', 'cutoff', 'known')}
    try:
        count, size, source_hash = budget.matched_views(view, view, **context)
    except ValueError:
        raise Invalid('B1 budget mismatch') from None
    require(digest(packet) == pin['sha256'], 'visible snapshot differs from independent pin')
    return dict(records=count, source_bytes=size, source_digest=source_hash,
                packet_digest=pin['sha256'], explanation='Visible snapshot matches the public rehearsal pin.')


def compare(pin, history, packet, other_pin, other_packet):
    left = validate(pin, history, packet)
    validate(other_pin, history, other_packet)
    context = {key: pin['scope'][key] for key in ('tenant', 'cutoff', 'known')}
    try:
        budget.matched_views(packet['view'], other_packet['view'], **context)
    except ValueError:
        raise Invalid('paired request or source mismatch') from None
    return dict(records=left['records'], source_bytes=left['source_bytes'],
                source_digest=left['source_digest'], explanation='Both public views match the shared inputs.')


def main(paths):
    if len(paths) not in (3, 5):
        print('Usage: python -B packet.py PIN HISTORY PACKET [OTHER_PIN OTHER_PACKET]', file=sys.stderr)
        return 2
    try:
        run = compare if len(paths) == 5 else validate
        report = run(*(load(p) for p in paths))
    except Invalid as error:
        print('HOLD | ' + str(error), file=sys.stderr)
        return 1
    print(json.dumps(report, sort_keys=True))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
