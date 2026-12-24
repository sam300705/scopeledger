import unittest
from cite import verify, unique


def ref(quote, start=0):
    return dict(source_id='s', revision='1', exact_quote=quote,
                utf8_start_byte_inclusive=start, utf8_end_byte_exclusive=start+len(quote.encode()))


class Citation(unittest.TestCase):
    def test_exact(self):
        for quote in ('English', 'हिन्दी', 'é', '🧩', 'e\u0301', 'a\r\nb', ' \t '):
            self.assertEqual(verify('s', '1', 'é'+quote, [ref('é'), ref(quote, 2)]), 2)

    def test_invalid(self):
        good = ref('é')
        for change in [dict(source_id='x'), dict(revision='2'), dict(exact_quote='e\u0301'),
                       dict(exact_quote=None), dict(utf8_start_byte_inclusive=True),
                       dict(utf8_start_byte_inclusive=-1), dict(utf8_start_byte_inclusive=1),
                       dict(utf8_end_byte_exclusive=1), dict(utf8_end_byte_exclusive=3),
                       dict(utf8_end_byte_exclusive=0), dict(utf8_end_byte_exclusive=2.0)]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                verify('s', '1', 'é', [good | change])
        for batch in [[], [{}], [good, good], [None]]:
            with self.assertRaises(ValueError):
                verify('s', '1', 'é', batch)
        with self.assertRaises(ValueError):
            unique([('id', 'a'), ('id', 'b')])
