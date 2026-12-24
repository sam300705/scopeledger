import csv
import unittest
import audit


class Matrix(unittest.TestCase):
    def test_public(self):
        self.assertEqual(sum(audit.check(audit.MATRIX.read_text()).values()), 27)

    def test_mutations(self):
        raw = audit.MATRIX.read_text()
        for before, after in [('D02,', 'D01,'), ('Mira,', ','), ('permitted', 'yes'),
                              ('permitted', 'denied'), ('06-18', '02-30'), ('00Z', '00'),
                              ('Mira,', 'Mira,,'), ('D01,', '"D01,'), ('case_id', 'id'),
                              ('19T23:59:59', '20T00:00:00'), ('12:00:01', '12:00:00'),
                              ('release H7 6', 'release H7 5'), ('missing parent', 'verified parent'),
                              ('unresolved priority', 'resolved priority'), ('[1,3)', '[3,5)'),
                              ('without exclusive', 'with exclusive'), ('unverified notice', 'notice')]:
            with self.subTest(before=before, after=after), self.assertRaises((csv.Error, ValueError)):
                audit.check(raw.replace(before, after, 1))
