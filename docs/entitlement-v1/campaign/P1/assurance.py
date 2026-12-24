"""Cross-check public design files and timing functions. No results accepted."""
import csv
from collections import Counter
from fractions import Fraction
from math import expm1, log
import sys
import unittest
from verify import ROOT

sys.path.insert(0, str(ROOT / 'campaign/B1'))
from timing import measure


def table(path):
    with (ROOT / path).open(newline='', encoding='utf8') as source:
        header, *rows = csv.reader(source, strict=True)
    if len(set(header)) != len(header) or not all(header) or any(
            len(row) != len(header) for row in rows):
        raise ValueError(path)
    return rows


def ceiling(tail, n):
    return -expm1(log(tail)/n)


class Assurance(unittest.TestCase):
    def test_roster(self):
        briefs = table('pilot/B1/BRIEFS.csv')
        self.assertEqual(sorted(x[0] for x in briefs), [f'{i:02}' for i in range(1,13)])
        self.assertEqual(len(set(x[1] for x in briefs)), 6)
        for group in set(x[1] for x in briefs):
            self.assertEqual(sorted(x[2] for x in briefs if x[1]==group), ['X','Y'])
        schedule = table('P2/SCHEDULE.csv')
        sessions = table('pilot/B1/SESSIONS.csv')
        self.assertEqual((len(schedule),len(sessions)), (24,48))
        for i in range(1,13):
            pairs = [(r,a,b) for f,r,a,b,_ in schedule if f==f'F{i:02}']
            self.assertEqual(sorted(x[0] for x in pairs), ['R1','R2'])
            self.assertEqual(sorted(a+b for _,a,b in pairs), ['AB','BA'])
        expected = [[str(p),r,str((int(i)-1)//4+1),i,f,arm,'600']
                    for f,r,a,b,i in schedule for p,arm in enumerate([a,b],1)]
        self.assertEqual(sorted(sessions), sorted(expected))
        for p in '12':
            for r in ('R1','R2'):
                batch = [s for s in sessions if s[:2]==[p,r]]
                self.assertEqual([int(s[3]) for s in batch], list(range(1,13)))
                self.assertEqual(Counter(s[5] for s in batch), {'A':6,'B':6})
                for block in '123':
                    self.assertEqual(sorted(s[5] for s in batch if s[2]==block), list('AABB'))

    def test_cutoffs(self):
        for delta in (-1000,-1,0,1,1000):
            with self.subTest(delta=delta):
                self.assertEqual(measure(300000+delta).under_five, delta<0)
                active = 480000+delta
                t = measure(590000, [(1000,101000),(110000,active+10000)])
                self.assertEqual((t.active_ms,t.expensive), (active,delta>=0))
                lock = 600000+delta
                t = measure(lock)
                self.assertEqual((t.accepted,t.analysis_ms), (delta<=0,min(lock,600000)))

    def test_intervals(self):
        for intervals in [[(2,6),(5,8)],[(3,1)],[(2,5),(2,5)],[(1,11)],
                          [(0,0)],[(5,8),(1,2)],[(False,5)],[(1.5,3)]]:
            with self.assertRaises(ValueError):
                measure(10,intervals)
        self.assertEqual(measure(10,[(0,4),(4,10)]).active_ms,10)
        self.assertIsNone(measure(10).active_ms)
        self.assertEqual(measure(10,[]).active_ms,0)
        self.assertTrue(measure(0).under_five)  # upstream validity check needed
        for lock in (None,600001):
            t = measure(lock,[(0,490000)])
            self.assertEqual((t.accepted,t.expensive,t.analysis_ms), (False,False,600000))

    def test_precision(self):
        for denominator,nmin,expected in [(80,27,[16.69,13.59,11.46]),
                                          (160,32,[19.06,15.56,13.15])]:
            tail = Fraction(1,denominator)
            self.assertLess(Fraction(85,100)**nmin,tail)
            self.assertGreaterEqual(Fraction(85,100)**(nmin-1),tail)
            limits = [ceiling(tail,n) for n in (24,30,36)]
            self.assertEqual([round(x*100,2) for x in limits],expected)
            for n,x in zip((24,30,36),limits):
                self.assertAlmostEqual((1-x)**n,float(tail))
            print(float(tail), limits, 'minimum', nmin)

    def test_denominators(self):
        # Exhaustive mathematical bounds, no outcome rows or imputation.
        for n in range(1,13):
            for unknown in range(n+1):
                for harm in range(n-unknown+1):
                    lo,hi = Fraction(harm,n),Fraction(harm+unknown,n)
                    self.assertTrue(0 <= lo <= hi <= 1)
                    self.assertEqual(hi-lo,Fraction(unknown,n))
        self.assertEqual(table('pilot/P2/OPERATIONS.csv'), [])
        self.assertEqual(table('pilot/P2/RESPONSE.csv'), [])


if __name__ == '__main__':
    unittest.main()
