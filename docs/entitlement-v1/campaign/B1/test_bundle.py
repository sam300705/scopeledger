import contextlib
import csv
import io
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile
from bundle import build, collect
import test_browser


class Packages(unittest.TestCase):
    def test_isolation(self):
        with tempfile.TemporaryDirectory() as directory, contextlib.redirect_stdout(io.StringIO()):
            path = Path(directory)
            build(path)
            with ZipFile(path/"scopeledger-practice.zip") as neutral:
                self.assertEqual({Path(n).name for n in neutral.namelist()},
                                 {"REVIEWER-CANDIDATE.md","RESPONSE.csv","review.js",
                                  "review.css","rehearsal.html"})
            with ZipFile(path/"scopeledger-checklist.zip") as aids:
                self.assertFalse(any("SESSIONS" in n or "QA." in n for n in aids.namelist()))

    def test_reject_populated_form(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name,data in collect().items():
                target = root/name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            (root/"pilot/P2/RESPONSE.csv").write_text("field\nexample\n")
            with self.assertRaises(ValueError):
                collect(root)


class Handoff(unittest.TestCase):
    setUp = test_browser.Browser.setUp
    tearDown = test_browser.Browser.tearDown

    def test_manual_handoff(self):
        page = self.page
        files = collect()
        header = next(csv.reader([files["pilot/P2/RESPONSE.csv"].decode()]))
        fields = page.locator("form [name]").evaluate_all("nodes=>nodes.map(n=>n.name)")
        self.assertEqual(header, ["display_id", *fields])
        self.assertIn("DEMO-01",page.inner_text("header"))
        self.assertEqual(page.locator("a").count(), 0)
        operator = page.context.new_page()
        operator.goto(page.url.rsplit("/",1)[0]+"/index.html")
        for link in operator.locator("a").all():
            url = link.evaluate("a=>a.href")
            self.assertIn(url.split("/",3)[-1],files)
        evidence = page.context.new_page()
        evidence.goto(operator.get_by_text("Authority worksheet", exact=True).evaluate("a=>a.href"))
        evidence.fill("#request_id","DEMO-01")
        evidence.fill("#decision","unknown")
        operator.get_by_text("Manual balance worksheet",exact=True).click()
        self.assertEqual(operator.input_value("[name=authority_status]"), "")
        for name,value in [("review_id","DEMO-01"),("authority_status","unknown"),
                           ("completeness_status","incomplete")]:
            operator.fill(f'[name="{name}"]', value)
        self.assertTrue(operator.is_visible("#add"))
        self.assertEqual(page.input_value("[name=answer]"), "")
        self.assertEqual(page.input_value("[name=disposition]"), "")
