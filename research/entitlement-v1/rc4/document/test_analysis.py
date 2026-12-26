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

    def test_grid(self):
        result = a.analyze(sample())
        cells = result["tables"]
        self.assertEqual([c["citations"][0]["quote"] for c in cells], ["Item ", " Count", "Draft ", " 2 hours"])
        self.assertEqual(cells[3]["attributes"], dict(table=0, row=1, column=1))
        self.assertTrue({"repeatedHeader", "repeatedFooter"} <= {x["kind"] for x in result["warnings"]})

    def test_links(self):
        links = a.analyze(sample())["references"]
        self.assertEqual(links[0]["attributes"], dict(number="1.1", target=1))
        self.assertEqual(links[1]["attributes"]["label"], "A2")

    def test_adapter(self):
        import subprocess, sys, base64
        from docx_adapter import RC3, recover
        wire = subprocess.check_output([sys.executable, "-B", str(RC3/"fixtures.py"), "docx"])
        d = json.loads(subprocess.check_output([sys.executable, "-B", str(RC3/"ingest.py")], input=wire))
        raw = base64.b64decode(json.loads(wire)["base64"])
        cells = recover(d, raw)["cells"]
        self.assertEqual([(c["column"], c["citation"]["block"]) for c in cells], [(0, 1), (1, 2)])
        with self.assertRaises(ValueError):
            recover(d, raw+b"x")

    def test_proposals(self):
        r = a.analyze(sample())
        attrs = [p["attributes"] for p in r["proposals"]]
        self.assertIn(dict(literal="2026-05-01"), attrs)
        self.assertIn(dict(role="Client", name="Café 🪐"), attrs)
        self.assertIn(dict(literal="2", unit="hours"), attrs)
        self.assertIn(dict(document="Atlas", revision="r2"), [p["attributes"] for p in r["references"]])
        issue = next(x for x in r["warnings"] if x["kind"] == "possibleContradiction")
        self.assertEqual([c["page"] for c in issue["citations"]], [1, 3])

    def test_polarity(self):
        for second, count in (("Deny printing", 1), ("Deny editing", 0), ("Allow printing", 0)):
            r = a.analyze(document([(None, "Allow printing\n"+second)]))
            self.assertEqual(sum(w["kind"]=="possibleContradiction" for w in r["warnings"]), count)

    def test_invalid_date(self):
        r = a.analyze(document([(None, "Effective: 2026-02-29\nEffective: 02/03/2027")]))
        self.assertFalse(r["proposals"])
        self.assertEqual(sum(x["kind"]=="ambiguousOrInvalidDate" for x in r["warnings"]), 2)
