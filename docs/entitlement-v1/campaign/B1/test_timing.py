import unittest
from timing import measure


class TimingChecks(unittest.TestCase):
    def test_deadline(self):
        for ms in (599999, 600000, 600001):
            self.assertEqual(measure(ms).accepted, ms <= 600000)

    def test_short(self):
        for ms in (299999, 300000, 300001):
            self.assertEqual(measure(ms).under_five, ms < 300000)

    def test_active(self):
        for ms in (479999, 480000, 480001):
            self.assertEqual(measure(590000, [(0, 80000), (90000, ms+10000)]).expensive,
                             ms >= 480000)

    def test_no_imputation(self):
        self.assertIsNone(measure(500000).active_ms)
        self.assertEqual(measure(500000, []).active_ms, 0)
        for ms in (None, 600001):
            t = measure(ms, [(0, 490000)])
            self.assertFalse(t.expensive)
            self.assertEqual(t.analysis_ms, 600000)

    def test_invalid(self):
        for ms in (-1, True, 1.5):
            with self.assertRaises(ValueError):
                measure(ms)
        for spans in [[(1, 5), (4, 7)], [(0, 11)], [(0, 0)], [(-1, 2)], [(2.5, 4)]]:
            with self.assertRaises(ValueError):
                measure(10, spans)


if __name__ == "__main__":
    unittest.main()
