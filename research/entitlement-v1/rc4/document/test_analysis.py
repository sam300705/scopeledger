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

    def test_structure(self):
        r = a.analyze(document([(None, "# Terms\n## Service\n1. Alpha\n1.1 Beta\n1.1.1 Gamma\n1.2 Delta")]))
        self.assertEqual([x["attributes"]["parent"] for x in r["sections"]], [None, 0])
        self.assertEqual([x["attributes"]["parent"] for x in r["clauses"]], [None, 0, 1, 0])
        self.assertEqual(r["clauses"][2]["attributes"]["section"], 1)

    def test_definitions(self):
        r = a.analyze(sample())
        self.assertIn(dict(term="Round", meaning="a review cycle."),
                      [p["attributes"] for p in r["proposals"]])

    def test_gaps(self):
        r = a.analyze(document([(None, "### Detail\n2.3 Missing")]))
        self.assertTrue({"headingGap", "missingParent"} <= {x["kind"] for x in r["warnings"]})
