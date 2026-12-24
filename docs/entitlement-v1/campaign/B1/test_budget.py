import unittest
from budget import compare


class Budget(unittest.TestCase):
    def setUp(self):
        day = "2026-03-20T23:59:59.999Z"
        self.context = dict(tenant="demo", cutoff=day, known=day)
        self.row = dict(tenant="demo", source="g", revision="r1",
                        effective=day, recorded=day, text="é"*6000)

    def test_boundary(self):
        self.assertEqual(compare([self.row],[self.row],**self.context)[:2], (1,12000))
        self.reject(text=self.row["text"]+"x")

    def reject(self, **delta):
        data = [dict(self.row, **delta)]
        with self.assertRaises(ValueError):
            compare(data,data,**self.context)

    def test_exclusion(self):
        later = "2026-03-21T00:00:00.000Z"
        for delta in [dict(effective=later),dict(recorded=later),dict(tenant="other"),
                      dict(recorded="2026-03-20"),dict(gold="private")]:
            self.reject(**delta)

    def test_count_order_and_content(self):
        rows = [dict(self.row,source=str(i),text="short") for i in range(20)]
        self.assertEqual(compare(rows,rows,**self.context)[0],20)
        for other in [rows[::-1],rows+[rows[0]],rows[:1]*2,rows[:-1],[]]:
            with self.assertRaises(ValueError):
                compare(rows,other,**self.context)
