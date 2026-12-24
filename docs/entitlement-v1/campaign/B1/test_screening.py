import csv
import unittest
from dataclasses import replace
from screening import Review, SCHEDULE, screen


class Screen(unittest.TestCase):
    def setUp(self):
        with SCHEDULE.open() as f:
            self.rows = [Review(int(r["period"]), r["family_slot"], r["reviewer"],
                                r["arm"], 299999, (), True, False, load_ms=0)
                         for r in csv.DictReader(f)]
        self.b = [i for i, r in enumerate(self.rows) if r.period == 1 and r.arm == "B"]

    def flag(self, *codes):
        for i, code in zip(self.b, codes):
            self.rows[i] = replace(self.rows[i], correct=False, failure=code)

    def test_primary(self):
        self.flag("x", "y")
        self.assertEqual(screen(reversed(self.rows)), "NO_TRIGGER")
        self.flag("x", "x")
        self.assertEqual(screen(self.rows), "RETAIN_CHECKLIST")
        for i,r in enumerate(self.rows):
            if r.slot == self.rows[self.b[0]].slot and r.arm == "A" and r.period == 1:
                self.rows[i] = replace(r, lock_ms=300000)
        self.assertEqual(screen(self.rows), "DESIGN_REVIEW_ONLY")

    def test_missing_and_safety(self):
        self.assertEqual(screen(self.rows[1:]), "INCONCLUSIVE")
        self.assertEqual(screen([replace(self.rows[-1], safety=True)]), "STOP")
        for change in [dict(load_ms=None), dict(lock_ms=0), dict(intervals=None), dict(correct=None), dict(lock_ms=600001)]:
            self.assertEqual(screen([replace(self.rows[0], **change), *self.rows[1:]]), "INCONCLUSIVE")

    def test_load(self):
        for change in [dict(load_ms=300000), dict(load_ms=-1),
                       dict(load_ms=20, intervals=((1,30),))]:
            with self.assertRaises(ValueError):
                screen([replace(self.rows[0], **change), *self.rows[1:]])

    def test_activity(self):
        for n in [479999,480000]:
            data = [replace(r,lock_ms=590000,intervals=((0,n),)) for r in self.rows]
            self.assertEqual(screen(data), "NO_TRIGGER")
            self.assertEqual(screen(data,time_rule_approved=True),
                             "NO_TRIGGER" if n < 480000 else "DESIGN_REVIEW_ONLY")

    def test_repeated_and_invalid(self):
        for row in [self.rows[0], replace(self.rows[0],slot="wrong")]:
            with self.assertRaises(ValueError):
                screen(self.rows+[row])
        with self.assertRaises(ValueError):
            screen([replace(self.rows[0],failure="bad")])

    def test_ignore_repeat_performance(self):
        data = [replace(r,correct=False,failure="x") if r.period==2 and r.arm=="B"
                else r for r in self.rows]
        self.assertEqual(screen(data), "NO_TRIGGER")


if __name__ == "__main__":
    unittest.main()
