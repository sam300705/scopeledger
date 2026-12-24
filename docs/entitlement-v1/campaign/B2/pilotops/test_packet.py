import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import packet as p

from practice import DAY, NEXT, example


class Packet(unittest.TestCase):
    def setUp(self):
        self.pin, self.history, self.packet = example()
        self.view = self.packet['view']
        self.rows = self.view['records']

    def run_check(self):
        return p.validate(self.pin, self.history, self.packet)

    def sync(self):
        self.history['records'] = copy.deepcopy(self.rows)
        self.pin['sha256'] = p.digest(self.packet)

    def bad(self, code):
        with self.assertRaisesRegex(p.Invalid, code):
            self.run_check()

    def test_parity(self):
        result = self.run_check()
        other = copy.deepcopy(self.view)
        other['summary'] = ' '
        actual = p.budget.matched_views(self.view, other, tenant='demo', cutoff=DAY, known=DAY)
        self.assertEqual(actual, (1, 2002, result['source_digest']))
        self.assertEqual(result, self.run_check())

    def test_hidden_omitted(self):
        before = copy.deepcopy(self.packet)
        report = self.run_check()
        for field in ('recorded', 'effective'):
            row = dict(self.rows[0], revision='r2', text='CANARY', **{field: NEXT})
            self.history['records'].insert(0, row)
            self.assertEqual(self.run_check(), report)
            self.assertEqual(p.visible(self.history['records'], self.pin['scope'], True), before['view']['records'])
            self.assertEqual(self.packet, before)
            self.rows.append(row)
            self.bad('outside visible')
            self.rows.pop()

    def test_late_amendment(self):
        amendment = dict(self.rows[0], source='a', recorded=NEXT)
        self.history['records'].append(amendment)
        self.assertEqual(self.run_check()['records'], 1)
        for item in (self.packet, self.pin, self.history):
            item['scope']['known'] = '2026-03-21T23:59:59.999Z'
        self.bad('missing')
        self.rows.append(amendment)
        self.pin['sha256'] = p.digest(self.packet)
        self.assertEqual(self.run_check()['records'], 2)
        self.rows.reverse()
        self.bad('reordered')

    def test_ids_and_revisions(self):
        for rev in ('r1', 'r2'):
            self.rows.append(dict(self.rows[0], revision=rev))
            self.bad('duplicate source')
            self.rows.pop()
        self.history['records'][0]['revision'] = 'r2'
        self.bad('changed')
        self.rows[0]['revision'] = 'r2'
        self.bad('pin')

    def test_both_copies_modified(self):
        for rows in (self.rows, self.history['records']):
            rows[0]['text'] += ' '
        self.bad('pin')

    def test_scope(self):
        for key in self.pin['scope']:
            with self.subTest(key=key):
                self.packet['scope'][key] = 'other'
                self.bad('scope mismatch')
                self.packet['scope'][key] = self.pin['scope'][key]
        self.pin['scope']['timezone'] = 'Asia/Kolkata'
        self.bad('timezone')

    def test_timestamps(self):
        for value in (None, DAY[:-5]+'Z', DAY[:-1]+'+00:00', NEXT[:-2]+'01Z',
                      '2026-02-30T12:00:00.000Z', 'CANARY'):
            self.rows[0]['effective'] = value
            self.bad('milliseconds')
        self.pin['scope']['cutoff'] = NEXT
        self.bad('day end')
        self.assertEqual(p.time(DAY, 'cutoff', True), DAY)

    def test_date_conversion(self):
        from datetime import datetime, timezone, timedelta
        t = datetime.fromisoformat(DAY)
        self.assertEqual(t.astimezone(timezone(timedelta(hours=5, minutes=30))).day, 21)
        self.assertEqual(t.astimezone(timezone.utc).day, 20)

    def test_allowlists(self):
        for obj in (self.packet, self.history, self.pin, self.view, self.rows[0], self.pin['scope']):
            obj['CANARY'] = 'CANARY'
            self.bad('fields')
            del obj['CANARY']
            key = next(iter(obj))
            value = obj.pop(key)
            self.bad('fields')
            obj[key] = value

    def test_dimensions(self):
        for value in (True, -1, 0, 2**53, 1.5, '6', []):
            self.view['demand'] = value
            self.bad('demand')
        self.view['demand'] = 6
        for field, value in [('tenant', 'other'), ('source', ' '), ('revision', {}),
                             ('text', ''), ('text', '\ud800')]:
            orig = self.rows[0][field]
            self.rows[0][field] = value
            self.bad('record')
            self.rows[0][field] = orig
        self.history['records'] = []
        self.bad('missing records')

    def test_budgets(self):
        self.rows[:] = [dict(self.rows[0], source=str(i), text='é'*300) for i in range(20)]
        self.sync()
        self.assertEqual(self.run_check()['source_bytes'], 12000)
        self.rows.append(dict(self.rows[0], source='extra'))
        self.bad('record count')
        self.rows.pop()
        self.rows[0]['text'] += 'a'
        self.bad('byte budget')

    def test_highlights(self):
        spans = [['g', 'r1', i*250, (i+1)*250, 'é'*125, 'support' if i < 4 else 'oppose']
                 for i in range(8)]
        self.view.update(highlights=spans, summary='é'*500)
        self.sync()
        self.run_check()
        self.view['summary'] += 'x'
        self.bad('summary')
        self.view['summary'] = ''
        spans.append(spans[0])
        self.bad('count')
        spans.pop()
        spans[-1][-1] = 'support'
        self.bad('polarity budget')
        self.view['highlights'] = [['g', 'r1', 0, 2002, 'é'*1001, 'support']]
        self.bad('highlight byte budget')

    def test_unicode(self):
        text = 'é H7\r\nहिन्दी 🧩 e\u0301'
        self.rows[0]['text'] = text
        span = ['g', 'r1', 0, len(text.encode()), text, 'oppose']
        self.view['highlights'] = [span]
        self.sync()
        self.run_check()
        for index, value in [(0,'bad'), (1,'r2'), (2,True), (2,1), (2,-1), (3,0),
                             (3,1), (3,999), (4,text.replace('\r','')), (4,text.replace('e\u0301','é')),
                             (5,[]), (5,'invalid')]:
            changed = span.copy()
            changed[index] = value
            self.view['highlights'] = [changed]
            self.bad('highlight')
        for other in (span, span[:-1]+['support']):
            self.view['highlights'] = [span, other]
            self.bad('duplicate')

    def test_cli(self):
        with tempfile.TemporaryDirectory() as folder:
            paths = [Path(folder)/str(i) for i in range(3)]
            for path, obj in zip(paths, (self.pin, self.history, self.packet)):
                path.write_text(json.dumps(obj))
            def run():
                return subprocess.run([sys.executable, '-B', str(Path(p.__file__)), *paths],
                                      capture_output=True)
            self.assertEqual(json.loads(run().stdout), self.run_check())
            for raw in (b'', b'CANARY', b'\xff', b'{"CANARY":0,"CANARY":1}', b'NaN',
                        b'{"a":{"b":0,"b":1}}', b'[]', b'['*2000):
                paths[2].write_bytes(raw)
                result = run()
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout, b'')
                self.assertNotIn(b'CANARY', result.stderr)
                self.assertNotIn(b'Traceback', result.stderr)

    def test_two_independent_views(self):
        other = copy.deepcopy(self.packet)
        other['view']['highlights'] = [['g', 'r1', 0, 2, 'é', 'oppose']]
        other_pin = dict(self.pin, sha256=p.digest(other))
        result = p.compare(self.pin, self.history, self.packet, other_pin, other)
        self.assertEqual(result['source_digest'], self.run_check()['source_digest'])
        for field, value in [('demand', 1), ('request', 'CANARY')]:
            other['view'][field] = value
            other_pin['sha256'] = p.digest(other)
            with self.assertRaisesRegex(p.Invalid, 'paired request'):
                p.compare(self.pin, self.history, self.packet, other_pin, other)
            other['view'][field] = self.view[field]

    def test_bad_shapes(self):
        for field in ('records', 'summary', 'request', 'highlights'):
            original = self.view[field]
            for value in (False, None, {}, 42):
                self.view[field] = value
                self.bad('records|summary|request|highlight')
            self.view[field] = original
        self.view['highlights'] = [['g', 'r1']]
        self.bad('highlight fields')
        self.packet['version'] = 'other'
        self.bad('version')

    def test_redacted_json_and_history(self):
        with tempfile.TemporaryDirectory() as folder:
            paths = [Path(folder)/str(i) for i in range(3)]
            for path, item in zip(paths, (self.pin, self.history, self.packet)):
                path.write_text(json.dumps(item))
            def cli():
                return subprocess.run([sys.executable, '-B', p.__file__, *paths, paths[0], paths[2]],
                                      capture_output=True)
            result = cli()
            self.assertEqual(result.returncode, 0)
            self.history['records'].append(dict(self.rows[0], source='CANARY', text='CANARY', recorded=NEXT))
            paths[1].write_text(json.dumps(self.history))
            self.assertEqual(cli().stdout, result.stdout)
            self.history['records'][1]['recorded'] = 'CANARY'
            paths[1].write_text(json.dumps(self.history))
            failed = cli()
            self.assertEqual(failed.returncode, 1)
            self.assertEqual(failed.stdout, b'')
            self.assertNotIn(b'CANARY', failed.stderr)

    def test_canonical_day_end(self):
        self.assertEqual(p.utc_end('2026-03-20'), DAY)
        self.assertEqual(p.utc_end('2024-02-29'), '2024-02-29T23:59:59.999Z')
        for bad in ('2026-02-29', '2026-3-20', DAY, '2026-03-20+05:30', False):
            with self.assertRaises(p.Invalid):
                p.utc_end(bad)
        self.pin['scope']['known'] = DAY.replace('999Z', '998Z')
        self.bad('day end')

    def test_history_scope_and_visibility(self):
        late = dict(self.rows[0], source='late', recorded=NEXT, text='x'*12001)
        self.history['records'].append(late)
        self.assertEqual(self.run_check()['source_bytes'], 2002)
        late['tenant'] = 'other'
        self.bad('tenant')
        late['tenant'] = 'demo'
        late['revision'] = None
        self.bad('revision')
