"""Operator only. Read a public JSON batch on stdin. No quote logging."""
import json
import sys


def verify(source_id, revision, text, references):
    if not all(isinstance(s, str) and s.strip() for s in (source_id, revision)) or not isinstance(text, str) or not text:
        raise ValueError('missing source, revision or text')
    if not isinstance(references, list) or not references:
        raise ValueError('expected a nonempty references array')
    raw = text.encode('utf8')
    seen = set()
    for number, ref in enumerate(references, 1):
        def fail(message):
            raise ValueError(f'reference {number}: {message}')

        if not isinstance(ref, dict):
            fail('expected object')
        if ref.get('source_id') != source_id:
            fail('source identity missing or different')
        if ref.get('revision') != revision:
            fail('revision missing or different')
        start = ref.get('utf8_start_byte_inclusive')
        end = ref.get('utf8_end_byte_exclusive')
        if type(start) is not int or type(end) is not int or not 0 <= start < end <= len(raw):
            fail('expected integer offsets 0 <= start < end <= byte length')
        try:
            excerpt = raw[start:end].decode('utf8')
        except UnicodeDecodeError:
            fail('offset splits UTF-8 character')
        if excerpt != ref.get('exact_quote'):
            fail('exact quote missing or different')
        if (start, end) in seen:
            fail('duplicate span')
        seen.add((start, end))
    return len(seen)


def unique(pairs):
    if len(dict(pairs)) != len(pairs):
        raise ValueError('duplicate JSON key')
    return dict(pairs)


if __name__ == '__main__':
    try:
        batch = json.loads(sys.stdin.buffer.read().decode('utf8'), object_pairs_hook=unique)
        if not isinstance(batch, dict) or set(batch) != {'source_id', 'revision', 'text', 'references'}:
            raise ValueError('expected source_id, revision, text and references')
        count = verify(**batch)
        print(count, 'exact span' if count == 1 else 'exact spans')
    except UnicodeError:
        sys.exit('Invalid Unicode input')
    except (ValueError, RecursionError) as error:
        sys.exit(str(error))
