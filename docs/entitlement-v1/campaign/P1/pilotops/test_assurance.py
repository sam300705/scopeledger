"""Pure boundary vectors. Never read or score reviewer responses."""
from dataclasses import replace
from fractions import Fraction
import sys
import unittest
from model import BASE, Invalid, active, frozen, instant
from precision import rate, paired_time, contrast, upper

sys.path.insert(0,str(BASE/'campaign/B1'))
from timing import measure
from screening import Review, screen


class Timing(unittest.TestCase):
    def test_edges(self):
        for shift in (-1000,-1,0,1,1000):
            self.assertEqual(measure(300000+shift).under_five, shift<0)
            value = 480000+shift
            spans = [[100,1100],[1200,value+200]]
            self.assertEqual(active(100,590000,spans),value)
            t = measure(590000,spans)
            self.assertEqual((t.expensive,t.active_ms),(shift>=0,value))
            lock = 600000+shift
            t = measure(lock)
            self.assertEqual((t.accepted,t.analysis_ms),(shift<=0,min(600000,lock)))

    def test_invalid(self):
        for spans in [[[-1,1]],[[1,2],[1,2]],[[1,5],[4,6]],[[3,2]],[[1,1]],
                      [[False,2]],[[1.5,3]],[[1,11]]]:
            with self.assertRaises(ValueError):
                measure(10,spans)
            with self.assertRaises(Invalid):
                active(0,10,spans)
        for lock in (-1,True,1.5):
            with self.assertRaises(ValueError):
                measure(lock)
        self.assertEqual(active(2,10,[[2,4],[4,10]]),8)
        self.assertEqual(measure(10,[[2,4],[4,10]]).active_ms,8)
        self.assertTrue(measure(0).under_five)
        with self.assertRaises(Invalid):
            active(0,0,[])

    def test_missing(self):
        self.assertIsNone(measure(500000).active_ms)
        self.assertEqual(measure(500000,[]).active_ms,0)
        for lock in (None,600001):
            t = measure(lock,[[0,490000]])
            self.assertEqual((t.analysis_ms,t.active_ms,t.expensive),(600000,490000,False))

    def test_zones(self):
        for value in ('2026-01-01T05:30:00.000+05:30','2026-01-01T00:00:00.000+00:00',
                      '2026-11-01T01:30:00.000','2026-02-29T00:00:00.000Z'):
            with self.assertRaises(Invalid):
                instant(value)


class Screening(unittest.TestCase):
    def setUp(self):
        # Temporary predicate inputs only, no content, keys or persisted predictions.
        self.rows = [Review(int(s['period']),s['family_slot'],s['reviewer'],s['arm'],
                            299999,(),True,False,load_ms=1) for s in frozen()]

    def test_priority(self):
        self.assertEqual(screen([replace(self.rows[-1],safety=True)]),'STOP')
        self.assertEqual(screen(self.rows[1:]),'INCONCLUSIVE')
        for update in [dict(lock_ms=0,load_ms=0),dict(load_ms=None),dict(intervals=None),
                       dict(correct=None),dict(lock_ms=600001),dict(load_ms=299999)]:
            self.assertEqual(screen([replace(self.rows[0],**update)]+self.rows[1:]),'INCONCLUSIVE')
        with self.assertRaises(ValueError):
            screen([replace(self.rows[0],intervals=((0,2),))]+self.rows[1:])

    def test_flags(self):
        for n in (479999,480000,480001):
            for count in (1,2):
                selected = {r.slot for r in self.rows[:count]}
                rows = [replace(r,lock_ms=600000,intervals=((1,n+1),))
                        if r.slot in selected else r for r in self.rows]
                self.assertEqual(screen(rows),'NO_TRIGGER')
                expected = 'DESIGN_REVIEW_ONLY' if n>=480000 and count>=2 else 'NO_TRIGGER'
                self.assertEqual(screen(rows,time_rule_approved=True),expected)

    def test_first_only(self):
        self.assertEqual(screen(self.rows[:24]),'NO_TRIGGER')
        for ms in (299999,300000,300001):
            rows = [replace(r,lock_ms=ms) if r.arm=='A' else replace(r,correct=False,failure='x')
                    for r in self.rows]
            self.assertEqual(screen(rows),'RETAIN_CHECKLIST' if ms<300000 else 'DESIGN_REVIEW_ONLY')
            self.assertEqual(screen(self.rows[:24]+rows[24:]),'NO_TRIGGER')


class Math(unittest.TestCase):
    def test_precision(self):
        for adjusted,d,minimum in [(False,80,27),(True,160,32)]:
            for n in range(1,37):
                delta,lo,hi = contrast(0,0,n,adjusted)
                self.assertEqual(delta,0)
                self.assertAlmostEqual(lo,-hi)
                self.assertAlmostEqual(hi,1-(1/d)**(1/n))
                self.assertEqual(hi<.15,n>=minimum)
                self.assertEqual(hi<.15,Fraction(85,100)**n<Fraction(1,d))

    def test_nonzero(self):
        self.assertAlmostEqual(upper(1,2,.0125),(.9875)**.5)
        for a in range(13):
            for b in range(13-a):
                estimate,lo,hi = contrast(a,b,12)
                self.assertEqual(estimate,Fraction(a-b,12))
                self.assertTrue(lo<=estimate<=hi)
                _,rev_lo,rev_hi = contrast(b,a,12)
                self.assertAlmostEqual(lo,-rev_hi)
                self.assertAlmostEqual(hi,-rev_lo)
                _,wide_lo,wide_hi = contrast(a,b,12,True)
                self.assertTrue(wide_lo<=lo and wide_hi>=hi)

    def test_missingness(self):
        self.assertIsNone(rate(0,0))
        self.assertIsNone(contrast(0,0,0))
        self.assertEqual(rate(1,4),Fraction(1,4))
        with self.assertRaises(ValueError):
            contrast(4,4,6)
        for n in range(1,13):
            for u in range(n+1):
                for h in range(n-u+1):
                    self.assertEqual(rate(h+u,n)-rate(h,n),rate(u,n))

    def test_paired_time(self):
        self.assertEqual(paired_time([(1,5),(5,6),(7,1)]),1)
        self.assertEqual(paired_time([(1,2),(1,3)]),1.5)
        self.assertIsNone(paired_time([(1,None),(1,3)]))
        with self.assertRaises(ValueError):
            paired_time([(0,1)])
