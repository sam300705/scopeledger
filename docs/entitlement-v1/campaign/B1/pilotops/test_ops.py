import contextlib
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

import build
import review


class Operations(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.files = build.snapshot()

    def test_release(self):
        folder = self.root / "first"
        build.release(folder)
        build.release(self.root / "second")
        self.assertEqual(len(list(folder.glob("*.zip"))), 5)
        for entry in folder.iterdir():
            self.assertEqual(entry.read_bytes(), (self.root/"second"/entry.name).read_bytes())
        with self.assertRaises(FileExistsError):
            build.release(folder)
        with zipfile.ZipFile(folder/"owner.zip") as z:
            self.assertIsNone(z.testzip())
            data = list(csv.DictReader(io.StringIO(z.read("CONTROL.csv").decode())))
            self.assertEqual(len({r["session_id"] for r in data}), 48)
            self.assertTrue(all(not r["private_display_id"] for r in data))

    def test_roles(self):
        packs = build.assemble(self.files)
        self.assertEqual(set(packs["reviewer"]), {"REVIEWER-CANDIDATE.md", "RESPONSE.csv"})
        self.assertEqual(set(packs["expert"]), {"KEY.csv"})
        for role in "XY":
            files = packs["writer-"+role]
            self.assertEqual(set(files), {"AUTHOR.md", f"WRITER-{role}.txt"})
            self.assertEqual(len(files[f"WRITER-{role}.txt"].splitlines()), 6)

    def test_changed_file_and_link(self):
        for name in build.PATHS:
            path = self.root/name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(self.files[path.name])
        self.assertEqual(self.files, build.snapshot(self.root))
        path.write_bytes(b"modified")
        with self.assertRaises(ValueError):
            build.snapshot(self.root)
        path.unlink()
        path.symlink_to(build.ROOT/name)
        with self.assertRaises(ValueError):
            build.snapshot(self.root)

    def test_legacy_output(self):
        path = self.root/"kit.zip"
        build.kit(path)
        with self.assertRaises(FileExistsError):
            build.kit(path)

    def test_invalid_templates(self):
        for name in ("RESPONSE.csv","KEY.csv","OPERATIONS.csv","RESULTS.csv","SESSIONS.csv"):
            with self.assertRaises(ValueError):
                build.assemble({**self.files,name:self.files[name]+b"\nfilled\n"})

    def test_readiness(self):
        template = self.files["READINESS.csv"]
        self.assertEqual(len(review.readiness(template)["pending"]),13)
        done = b",operator,verified,proof,owner,2025-01-01T00:00:00Z"
        full = template.replace(b",,pending,,,", done)
        self.assertEqual(review.readiness(full)["state"],"MANUAL_REVIEW")
        for bad in (full.replace(done,b",,pending,,,",1), full.replace(b"2025",b"2999"),
                    full.replace(b"proof",b""),full.replace(b"timing_rehearsal",b"unknown")):
            with self.assertRaises(ValueError):
                review.readiness(bad)

    def test_redaction(self):
        path = self.root/"private"
        for payload in [b'{"x":"canary","x":2}', b'["canary"]', b"canary"*12000]:
            path.write_bytes(payload)
            with contextlib.redirect_stdout(io.StringIO()) as output:
                self.assertEqual(review.main(["aggregate",path]),2)
            self.assertNotIn("canary",output.getvalue())


class DecisionRules(unittest.TestCase):
    def setUp(self):
        self.data = dict(safety_stop=False,controls_verified=True,adjudication_complete=True,
                         time_rule_approved=False,paired=12,both_correct=10,only_a=2,
                         only_b=0,neither=0,missing_timing=0,largest_repeated_b_failure=2,
                         both_at_least_480s=0,all_flagged_a_safe_correct_under_300s=True)

    def run_case(self, **delta):
        return review.screen({**self.data,**delta})

    def test_stop(self):
        self.assertEqual(review.screen({"safety_stop": True}), "STOP")

    def test_missing(self):
        blank = json.loads((build.HERE/"aggregate-template.json").read_text())
        self.assertEqual(review.screen(blank), "INCONCLUSIVE")
        self.assertEqual(self.run_case(missing_timing=1), "INCONCLUSIVE")
        self.assertEqual(self.run_case(controls_verified=False), "INCONCLUSIVE")
        self.assertEqual(self.run_case(paired=11,both_correct=9), "INCONCLUSIVE")

    def test_bad_counts(self):
        for change in (dict(paired=True),dict(both_correct=9),dict(neither=-1),
                       dict(largest_repeated_b_failure=3),dict(extra=0),
                       dict(time_rule_approved=True,both_at_least_480s=2)):
            with self.assertRaises(ValueError):
                self.run_case(**change)

    def test_triggers(self):
        self.assertEqual(self.run_case(),"RETAIN_CHECKLIST")
        self.assertEqual(self.run_case(all_flagged_a_safe_correct_under_300s=False),
                         "DESIGN_REVIEW_ONLY")
        self.assertEqual(self.run_case(largest_repeated_b_failure=1,both_at_least_480s=2),
                         "NO_TRIGGER")
        self.assertEqual(self.run_case(largest_repeated_b_failure=1,both_at_least_480s=2,
                                      time_rule_approved=True,
                                      all_flagged_a_safe_correct_under_300s=False),
                         "DESIGN_REVIEW_ONLY")
