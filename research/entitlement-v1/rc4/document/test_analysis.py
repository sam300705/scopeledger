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

    def test_multilingual(self):
        from audit import audit
        d = document([(None, "SECCIÓN 1\nCliente: Jose\u0301\nFecha efectiva: 2024-02-29\n"
                       "客户：星河🌙\n工作 3小时\nVoir 4 heures\nKunde: Bären\n"
                       "項目|数\n🌙|九\n\u200b")])
        r = a.analyze(d)
        self.assertGreater(audit(d, r), 10)
        self.assertEqual([p["attributes"]["name"] for p in r["proposals"] if p["kind"] == "party"],
                         ["Jose\u0301", "星河🌙", "Bären"])
        self.assertIn("suspectText", [x["kind"] for x in r["warnings"]])
        self.assertEqual([p["attributes"]["unit"] for p in r["proposals"] if p["kind"]=="quantity"],
                         ["小时", "heures"])

    def test_bad_input(self):
        failure = {"version": a.VERSION, "ok": False, "reason": "INVALID"}
        for wire in (b"", b"null", b"[]", b"\xff", b'{"ok":true,"ok":true}', b"{",
                     json.dumps(sample()).encode()*2):
            self.assertEqual(a.run(wire), failure)
        for patch in (dict(v=True), dict(ok=1), dict(id=""), dict(text="changed"),
                      dict(blocks=[]), dict(revision="+"*3), dict(textSha256=None),
                      dict(rawSha256="z"*64), dict(unknown="private"), dict(text="\ud800")):
            self.assertEqual(a.run(json.dumps(dict(sample(), **patch)).encode()), failure)

    def test_bad_spans(self):
        for key, value in (("index", True), ("endByte", 0), ("startByte", 0), ("text", "wrong"),
                           ("page", None), ("page", 1), ("page", 201), ("page", 2.0)):
            d = sample()
            d["blocks"][1][key] = value
            self.assertEqual(a.run(json.dumps(d).encode()),
                             dict(version=a.VERSION, ok=False, reason="INVALID"))

    def test_uncertainty(self):
        r = a.analyze(document([(None, "1. First\n1. Again\nsee clause 1\nA|B\nC|D|E")]))
        self.assertTrue({"ambiguousTarget", "ambiguousGrid", "layoutUnavailable"} <=
                        {w["kind"] for w in r["warnings"]})
        self.assertIsNone(r["references"][0]["attributes"]["target"])
        self.assertFalse(r["tables"])
        self.assertIn("pageGap", [x["kind"] for x in a.analyze(sample())["warnings"]])

    def test_resource(self):
        wire = json.dumps(document([(None, "x\n"*20001)])).encode()
        self.assertEqual(a.run(wire), dict(version=a.VERSION, ok=False, reason="LIMIT"))
        r = a.analyze(document([(None, "x"*8193)]))
        self.assertIn("oversizeLineSkipped", [x["kind"] for x in r["warnings"]])

    def test_quantity_not_clause(self):
        r = a.analyze(document([(None, "3 rounds\n4.5 hours")]))
        self.assertEqual([p["attributes"]["literal"] for p in r["proposals"]], ["3", "4.5"])
        self.assertEqual(r["clauses"], [])

    def test_rc3_cli(self):
        import subprocess, sys
        from pathlib import Path
        from audit import audit
        rc3 = Path(__file__).resolve().parents[2]/"rc3"/"ingestion"
        for fmt in ("txt", "pdf", "docx"):
            wire = subprocess.check_output([sys.executable, "-B", rc3/"fixtures.py", fmt])
            raw = subprocess.check_output([sys.executable, "-B", rc3/"ingest.py"], input=wire)
            result = subprocess.check_output([sys.executable, "-B", "analyze.py"], input=raw)
            self.assertGreater(audit(json.loads(raw), json.loads(result)), 0)

    def test_unsupported_adapter_layout(self):
        import subprocess, sys, base64
        from docx_adapter import RC3, recover
        code = """import fixtures as f, sys
sys.stdout.buffer.write(f.docx('<w:tbl><w:tr><w:tc>'+f.para('a')+f.para('b')+'</w:tc></w:tr></w:tbl>'))"""
        data = subprocess.check_output([sys.executable, "-B", "-c", code], cwd=RC3)
        wire = dict(id="demo", revision="1", v=1, format="docx", base64=base64.b64encode(data).decode())
        d = json.loads(subprocess.check_output([sys.executable, "-B", RC3/"ingest.py"],
                                               input=json.dumps(wire).encode()))
        self.assertTrue(d["ok"])
        with self.assertRaises(ValueError):
            recover(d, data)
