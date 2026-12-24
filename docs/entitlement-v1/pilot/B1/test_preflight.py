"""Mutation tests use temporary copies of public templates."""
import shutil
import tempfile
import unittest
from pathlib import Path
from preflight import ROOT, check


class PilotChecks(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name) / "pilot"
        for name in ("B1", "B2", "P1", "P2", "../P2"):
            shutil.copytree(ROOT / name, self.root / name)
        self.assertEqual(check(self.root), [])

    def test_missing_aid(self):
        (self.root / "B2/AUTHORITY.md").unlink()
        self.assertTrue(check(self.root))

    def test_missing_evidence_field(self):
        path = self.root / "B2/EVIDENCE.csv"
        path.write_text(path.read_text().replace("polarity,", ""))
        self.assertIn("evidence fields missing", check(self.root))

    def test_changed_arm(self):
        path = self.root / "B1/SESSIONS.csv"
        path.write_text(path.read_text().replace(",A,600", ",B,600", 1))
        self.assertIn("schedule mismatch", check(self.root))

    def test_sensitive_column(self):
        path = self.root / "P2/RESPONSE.csv"
        path.write_text(path.read_text().strip() + ",gold\n")
        self.assertIn("response fields changed", check(self.root))

    def test_populated_form(self):
        with (self.root / "P2/RESPONSE.csv").open("a") as f:
            f.write("\nexample,,,,,\n")
        self.assertIn("P2/RESPONSE.csv must be empty", check(self.root))

    def test_false_approval(self):
        path = self.root / "B1/READINESS.csv"
        path.write_text(path.read_text().replace("pending", "approved"))
        self.assertTrue(check(self.root))


if __name__ == "__main__":
    unittest.main()
