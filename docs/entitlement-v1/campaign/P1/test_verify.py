import csv
import io
import unittest
from verify import verify, REPLAY, UNIT


class Frozen(unittest.TestCase):
    def setUp(self):
        self.text = REPLAY.read_text()
        self.rows = list(csv.reader(io.StringIO(self.text)))

    def reject(self, rows):
        stream = io.StringIO()
        csv.writer(stream).writerows(rows)
        with self.assertRaises(ValueError):
            verify(stream.getvalue())

    def test_public(self):
        self.assertEqual(verify(self.text), (8,0,4,4,4,2))

    def test_all_cells(self):
        for i in range(1,8):
            for j in range(6,14):
                with self.subTest(row=i, column=j):
                    rows = [r.copy() for r in self.rows]
                    rows[i][j] = str(int(rows[i][j])+1)
                    self.reject(rows)

    def test_mutations(self):
        for i,j,value in [(1,0,''),(3,1,'reverse'),(3,2,''),(4,2,'E1'),
                          (4,3,'2'),(4,3,'4'),(5,3,'3'),(5,3,'1'),(7,3,'4'),
                          (6,3,'7'),(1,3,'9007199254740992'),(1,3,'8.0'),
                          (2,3,'05'),(2,3,'5e0'),(2,3,'0'),(1,4,'invalid'),
                          (6,5,self.rows[1][5]),(2,13,'-1'),(0,1,'event_id')]:
            with self.subTest(row=i, column=j, value=value):
                rows = [r.copy() for r in self.rows]
                rows[i][j] = value
                self.reject(rows)

    def test_shape(self):
        self.reject(self.rows[:-1])
        self.reject(self.rows + [self.rows[4]])
        self.reject(self.rows[:3]+[self.rows[4],self.rows[3]]+self.rows[5:])
        self.reject(self.rows[:-1]+[self.rows[-1]+['extra']])
        with self.assertRaises(csv.Error):
            verify(self.text+'"')
        with self.assertRaises(ValueError):
            verify(self.text, [UNIT]*6+['hour'])

    def test_retry_boundary(self):
        # E4 key equals ID. Retry is outside the unique-row worksheet.
        retry = self.rows[4].copy()
        self.assertEqual(retry, self.rows[4])
        retry[3] = '2'
        self.assertNotEqual(retry, self.rows[4])
        self.reject(self.rows+[retry])
        self.reject(self.rows[:4]+[retry]+self.rows[5:])
