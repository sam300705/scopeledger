import unittest
from examples import record, request
import build_graph as b


def kinds(g, key="nodes"):
    return {x["kind"] for x in g[key]}


class Tests(unittest.TestCase):
    def test_identity(self):
        x, y = record("1. Café 🌙"), record("1. Text", rev="r2")
        g = b.build(request(x, y))
        self.assertEqual(g, b.build(request(y, x, x)))
        self.assertFalse(g["authority"])
        self.assertEqual(len([n for n in g["nodes"] if n["kind"]=="revision"]), 2)
        ids = {n["id"] for n in g["nodes"]}
        self.assertEqual(len(ids), len(g["nodes"]))
        self.assertTrue(all(e["from"] in ids and e["to"] in ids for e in g["edges"]))
        self.assertIn("clause", kinds(g))

    def test_validation(self):
        for q, reason in [(request(record("x"), record("y")), "CONFLICT"),
                          (dict(request(), T="2026"), "INVALID"), (dict(request(), extra=0), "INVALID")]:
            self.assertEqual(b.reply(b.pack(q).encode()), dict(version=b.V, ok=False, reason=reason))
        self.assertFalse(b.reply(b'{"a":1,"a":2}')["ok"])

    def test_scope(self):
        g = b.build(request(record('Article 1\nSection 1\n“Item” means A\nSection 1.1\n'
                                   'Item applies\nSection 2\nItem outside\nSee Schedule A\nSchedule A')))
        self.assertTrue({"article","section","definition","schedule"} <= kinds(g))
        self.assertEqual(sum(e["kind"]=="uses" for e in g["edges"]), 1)
        self.assertIn("references", kinds(g, "edges"))

    def test_grid(self):
        g = b.build(request(record("Name|Value\n雪|3\nSee Section 9")))
        self.assertTrue({"underHeader","rowLabel"} <= kinds(g, "edges"))
        self.assertIn("missingTarget", [w["code"] for w in g["warnings"]])

    def test_uncertain(self):
        g = b.build(request(record("Section 1\nSection 1\nSee Section 1\nA|B\nX|Y|Z")))
        self.assertTrue({"ambiguous","unsupportedLayout"} <= {w["code"] for w in g["warnings"]})
