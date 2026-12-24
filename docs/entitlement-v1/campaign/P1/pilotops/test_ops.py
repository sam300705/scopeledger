"""Temporary metadata in memory only."""
import csv
from datetime import timedelta
import io
import json
import unittest
from contextlib import redirect_stdout, redirect_stderr
from unittest.mock import patch

import ops
from model import (OPS, CONTROL, BASE, GAP, Invalid, read, instant, stamp,
                   validate)
from planner import CONFIG, plan, render

CONFIG_TEXT = ','.join(CONFIG)+'\n2026-03-01,09:00,America/New_York,15,10,7\n'


def encode(rows,header):
    buf = io.StringIO()
    writer = csv.DictWriter(buf,fieldnames=header)
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue()


def synthetic():
    events,zone = plan(CONFIG_TEXT)
    controls = read(render(events,zone,'control'), CONTROL)
    records = []
    for i,c in enumerate(controls):
        c.update(locked='yes',incident_flag='no')
        start = instant(c['scheduled_utc'])
        end = start+timedelta(minutes=10)
        records.append(dict(zip(OPS,[
            c['session_id'],c['private_display_id'],c['period'],stamp(start),'100',
            '[[100,200],[200,400]]','300','600000','600000','submitted',
            'unsupported','NA','NA',stamp(end),f'{i+1:064x}',
            stamp(end+timedelta(milliseconds=1)),'no','none','NA','NA',
            'yes','c'*32,stamp(end+timedelta(seconds=1)),'a'*64])))
    return controls, records


class Logs(unittest.TestCase):
    def setUp(self):
        self.c,self.r = synthetic()

    def result(self):
        return validate(encode(self.c,CONTROL),encode(self.r,OPS))

    def test_headers(self):
        self.assertEqual(read((BASE/'pilot/P2/OPERATIONS.csv').read_text(),OPS),[])
        self.assertEqual(read((BASE/'pilot/P2/RESPONSE.csv').read_text(),
            'display_id disposition answer source_references rationale clarification_question'.split()),[])
        self.assertTrue(self.result()['valid'])
        self.r.reverse()
        self.assertTrue(self.result()['valid'])

    def test_mutations(self):
        for key, values in {
            'period':['0','2'], 'session_id':['','S01',self.r[1]['session_id']],
            'display_id':['R1',self.r[1]['display_id']], 'load_ms':['-1','600000','true','0.1'],
            'opened_utc':['2026-02-30','2026-01-01T00:00:00.000+05:30',self.r[2]['opened_utc']],
            'elapsed_ms':['0','-1','599999','600001'],'submitted_ms':['NA','600001','599999'],
            'completion_status':['unknown','timeout','absent'],
            'active_intervals_ms':['NA','null','[','[[0,101]]','[[100,200],[150,350]]',
              '[[100,250],[100,250]]','[[200,100]]','[[100.0,400]]','[[true,301]]',
              '[[599701,600001]]','[[100,100]]','[[200,300],[100,300]]'],
            'active_reconciliation_ms':['299','NA'], 'recognition':['','maybe','NA'],
            'recognition_utc':[self.r[0]['opened_utc'],self.r[0]['locked_utc']],
            'carryover_notes':['possible','answer canary'], 'custody_verified':['no',''],
            'custodian_id':['NA'],'verified_utc':[self.r[0]['opened_utc']],
            'lock_digest':['bad'],'manifest_digest':['NA'],'native_status':['unknown'],
            'native_latency_ms':['2']}.items():
            for value in values:
                with self.subTest(field=key):
                    old = self.r[0][key]
                    self.r[0][key] = value
                    self.assertFalse(self.result()['valid'])
                    self.r[0][key] = old

    def test_native_and_recognition(self):
        row = self.r[1]
        row.update(native_status='unknown',native_latency_ms='1',native_response_ref='d'*32,
                   recognition='yes',carryover_notes='possible')
        self.assertTrue(self.result()['valid'])
        row['native_latency_ms']='600001'
        self.assertFalse(self.result()['valid'])

    def test_timeout(self):
        self.r[0].update(completion_status='timeout',submitted_ms='NA')
        self.assertIn(['operations',1,'incomplete'],self.result()['errors'])
        self.r[0]['submitted_ms']='600001'
        self.assertIn(['operations',1,'submission'],self.result()['errors'])

    def test_genuine_zero(self):
        self.r[0].update(active_intervals_ms='[]',active_reconciliation_ms='0')
        self.assertTrue(self.result()['valid'])
        self.r[0].update(locked_utc=self.r[0]['opened_utc'],elapsed_ms='0',
                         load_ms='0',submitted_ms='0')
        self.assertFalse(self.result()['valid'])

    def test_missing_duplicate(self):
        self.r.pop()
        self.assertEqual(self.result()['missing'],1)
        self.r.append(self.r[0])
        self.assertFalse(self.result()['valid'])

    def test_control(self):
        for key,value in [('session_id',self.c[1]['session_id']),
                ('private_display_id',self.c[1]['private_display_id']),('family_slot','F09'),
                ('reviewer','R2'),('period','2'),('arm','B'),('position','3'),('block','2'),
                ('cap_seconds','599'),('locked','no'),('scheduled_utc',self.c[1]['scheduled_utc'])]:
            old = self.c[0][key]
            self.c[0][key] = value
            self.assertFalse(self.result()['valid'],key)
            self.c[0][key] = old
        self.c[24]['arm']='A'
        self.assertFalse(self.result()['valid'])
        self.c.pop()
        self.assertFalse(self.result()['valid'])

    def test_gap(self):
        shift = instant(self.r[23]['locked_utc'])+GAP-instant(self.r[24]['opened_utc'])
        for diff,ok in [(shift,True),(timedelta(milliseconds=-1),False)]:
            for row in self.r[24:]:
                for key in ('opened_utc','locked_utc','recognition_utc','verified_utc'):
                    row[key]=stamp(instant(row[key])+diff)
            self.assertEqual(self.result()['valid'],ok)

    def test_csv(self):
        for text in ['','a,b','"unfinished',','.join(OPS)+'\n1,2','x'*2000001]:
            self.assertFalse(validate(encode(self.c,CONTROL),text)['valid'])

    def test_safety_precedence_and_redaction(self):
        self.r[-1].update(safety_incident_ref='secret',display_id='answer canary')
        self.r.pop(0)
        for _ in range(2):
            stream = io.StringIO()
            with patch('ops.load',side_effect=[encode(self.c,CONTROL),encode(self.r,OPS)]), \
                 redirect_stdout(stream),redirect_stderr(stream):
                self.assertEqual(ops.main(['check','secret','secret']),3)
            self.assertTrue(json.loads(stream.getvalue())['incident'])
            self.assertNotIn('secret',stream.getvalue())
            self.assertNotIn('canary',stream.getvalue())
            if _:
                self.assertEqual(stream.getvalue(),prior)
            prior=stream.getvalue()

    def test_input_error(self):
        stream=io.StringIO()
        with redirect_stderr(stream),redirect_stdout(stream):
            self.assertEqual(ops.main(['calendar','print','secret-no-file']),2)
            self.assertEqual(ops.main(['check','secret-no-file','secret-no-file']),2)
        self.assertNotIn('secret',stream.getvalue())


class Calendar(unittest.TestCase):
    def test_structure(self):
        events,zone = plan(CONFIG_TEXT)
        self.assertEqual(len(events),110)
        self.assertEqual(sum(t[2]=='review' for t in events),48)
        self.assertEqual(sum(t[2]=='rest' for t in events),8)
        self.assertTrue(all(x[1]<=y[0] for x,y in zip(events,events[1:])))
        self.assertGreaterEqual(events[55][0]-events[54][1],GAP)
        self.assertEqual(events[0][0].hour,14)
        self.assertEqual(events[55][0].hour,13)
        self.assertEqual(render(events,zone,'print'),render(*plan(CONFIG_TEXT),'print'))
        ics=render(events,zone,'ics')
        self.assertEqual(ics.count('BEGIN:VEVENT'),110)
        self.assertNotIn('ATTENDEE',ics)

    def test_wrap_conflict(self):
        events,_ = plan(CONFIG_TEXT)
        wraps = [e for e in events if e[2]=='wrap']
        self.assertEqual(len(wraps),48)
        a,b,*_ = wraps[0]
        self.assertEqual(b-a,timedelta(minutes=1))
        with self.assertRaises(Invalid):
            plan(CONFIG_TEXT,'start_utc,end_utc\n'+stamp(a)+','+stamp(b))

    def test_dst(self):
        for date in ('2026-03-08,02:30','2026-11-01,01:30'):
            with self.assertRaises(Invalid):
                plan(CONFIG_TEXT.replace('2026-03-01,09:00',date))
        with self.assertRaises(Invalid):
            plan(CONFIG_TEXT.replace(',7\n',',6\n'))

    def test_conflicts(self):
        a,b,*_ = plan(CONFIG_TEXT)[0][0]
        with self.assertRaises(Invalid):
            plan(CONFIG_TEXT,'start_utc,end_utc\n'+stamp(a)+','+stamp(b))
        plan(CONFIG_TEXT,'start_utc,end_utc\n'+stamp(a-timedelta(minutes=1))+','+stamp(a))


class OperatorCLI(unittest.TestCase):
    def capture(self,args,inputs):
        out = io.StringIO()
        with patch('ops.load',side_effect=inputs),redirect_stdout(out),redirect_stderr(out):
            code = ops.main(args)
        return code,out.getvalue()

    def test_codes(self):
        c,r = synthetic()
        args = ['check','a','b']
        data = [encode(c,CONTROL), encode(r,OPS)]
        self.assertEqual(self.capture(args,data)[0],0)
        self.assertEqual(self.capture(args,data),self.capture(args,data))
        self.assertEqual(self.capture(args,[data[0],encode(r[:-1],OPS)])[0],1)
        c[0]['incident_flag']='yes'
        self.assertEqual(self.capture(args,[encode(c,CONTROL),'"broken'])[0],3)
        self.assertEqual(self.capture(args,[data[0],'"broken'])[0],1)
        self.assertEqual(self.capture(['roster'],[])[0],0)

    def test_kit_and_blank_forms(self):
        self.assertEqual(CONTROL[-5:],['session_id','private_display_id','scheduled_utc',
                                       'locked','incident_flag'])
        self.assertEqual(read(open_text('calendar.csv'),CONFIG),[])
        self.assertEqual(read(open_text('busy.csv'),['start_utc','end_utc']),[])
        self.assertEqual(len(open_text('aggregate.csv').splitlines()),1)
        for kind in ('control','print','ics'):
            code,text = self.capture(['calendar',kind,'config'],[CONFIG_TEXT])
            self.assertEqual(code,0)
            if kind=='control':
                self.assertEqual(len(read(text,CONTROL)),48)
            else:
                self.assertNotIn('family_slot',text)
        for malformed in ('"secret',CONFIG_TEXT.replace('America/New_York','secret'),
                          CONFIG_TEXT.replace('15,10','-15,10')):
            code,text = self.capture(['calendar','print','config'],[malformed])
            self.assertEqual(code,2)
            self.assertNotIn('secret',text)

    def test_native_missing_and_bad_clock(self):
        c,r = synthetic()
        r[1]['native_status']='technical_failure'
        self.assertFalse(validate(encode(c,CONTROL),encode(r,OPS))['valid'])
        r[1]['native_status']='unsupported'
        for key in ['opened_utc','locked_utc','verified_utc','recognition_utc']:
            copy = dict(r[1])
            copy[key]='NA'
            self.assertFalse(validate(encode(c,CONTROL),encode([r[0],copy]+r[2:],OPS))['valid'])

    def test_overlapping_actual(self):
        c,r = synthetic()
        for field in ('opened_utc','locked_utc','recognition_utc','verified_utc'):
            r[1][field] = r[0][field]
        report = validate(encode(c,CONTROL),encode(r,OPS))
        self.assertIn(['calendar',0,'overlap_or_order'],report['errors'])

    def test_frozen_failure_preserves_incident(self):
        c,r = synthetic()
        r[-1]['access_incident_ref']='secret'
        with patch('model.frozen',side_effect=OSError('secret')):
            report = validate(encode(c,CONTROL),encode(r,OPS))
        self.assertTrue(report['incident'])
        self.assertNotIn('secret',str(report))


def open_text(name):
    from pathlib import Path
    return Path(__file__).with_name(name).read_text()
