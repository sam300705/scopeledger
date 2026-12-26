import json
import unittest
from pathlib import Path
import analyze as a
from fixtures import sample, document


class Analysis(unittest.TestCase):
    def test_pages(self):
        d = sample()
        r = a.analyze(d)
        self.assertEqual([b["page"] for b in r["blocks"]], [1, 3])
        self.assertEqual(r["source"]["revision"], "r3")
        self.assertFalse(r["authority"])
        for c in a.lines(d):
            self.assertEqual(d["text"].encode()[c["startByte"]:c["endByte"]].decode(), c["quote"])

    def test_schema(self):
        import jsonschema
        schema = json.loads(Path("schema.json").read_text())
        for result in (a.analyze(sample()), a.run(b"{}")):
            jsonschema.validate(result, schema)
