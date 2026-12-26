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

    def test_people(self):
        text = ("Provider: Orion\nClient: Oríon\nAlias: O = Orion\nRepresentative: Mira for Orion\n"
                "O must deliver designs for Oríon by 2026-06-03 if signed except when paused")
        g = b.build(request(record(text)))
        self.assertTrue({"organization","person","alias","deadline","obligation","exception",
                         "beneficiary","condition"} <= kinds(g))
        self.assertTrue({"aliasOf","actor","represents","benefits"} <= kinds(g, "edges"))
        self.assertEqual({w["code"] for w in g["warnings"]}, {"conditionEvidence"})

    def test_near_names(self):
        g = b.build(request(record("Client: Orb\nOrbs may use X\nAlias: O = Orbs")))
        self.assertFalse({"aliasOf","actor"} & kinds(g,"edges"))
        self.assertEqual(len(g["warnings"]), 2)

    def test_limits(self):
        g = b.build(request(record("Limit: 3 hours\nRevisions: 2 rounds\nDeliverable: Logo\n"
                                   "Orion must not edit logo after delivery\nAllow Orion view logo")))
        self.assertTrue({"serviceLimit","quantity","revisionAllowance","deliverable",
                         "dependency","prohibition","permission"} <= kinds(g))

    def test_lineage(self):
        x = record("Agreement: Design\n1. Deliverable: Original")
        y = record("Amendment: Later\n2. Replaces Atlas@r1 clause 1", rev="r2")
        g = b.build(request(x, y))
        self.assertTrue({"replaces","clauseLineage"} <= kinds(g,"edges"))
        self.assertIn("deliverable", kinds(g))
        self.assertFalse(g["warnings"])

    def test_links_and_cycle(self):
        x = record("Replaces B@r1\nIncorporates C@r1\nSupplements C@r1\nModifies C@r1")
        g = b.build(request(x, record("Replaces Atlas@r1","B"), record("C","C"), record("D","D")))
        self.assertEqual({w["code"] for w in g["warnings"]}, {"replacementCycle","disconnected"})
        self.assertTrue({"incorporates","supplements","modifies"} <= kinds(g,"edges"))

    def test_cutoffs(self):
        a = record("Amends B@r1")
        late = record("SECRET", "B", e=3, k=6)
        for t,k in [(2,6),(3,5)]:
            self.assertEqual(b.build(request(a, late, T=t, K=k)), b.build(request(a)))
        self.assertEqual(b.build(request(a))["warnings"][0]["code"], "missingDocument")
        self.assertIn("amends", kinds(b.build(request(a,late,T=3,K=6)),"edges"))
        self.assertEqual(b.build(request(record("secret", k=7), K=6)), b.build(request()))

    def test_operations(self):
        source = record("Provider: Atlas\n1. Atlas must deliver files")
        labels = ["Statement of work","Purchase order","Change request","Invoice","Payment",
                  "Expenditure","Delivery","Approval","Acknowledgment","Acceptance","Rejection"]
        events = record("\n".join(x+": USD 45.10 for Atlas@r1 clause 1" for x in labels), "Ops")
        g = b.build(request(source, events))
        self.assertEqual(sum(e["kind"]=="concerns" for e in g["edges"]), len(labels))
        self.assertTrue({"statementOfWork","purchaseOrder","changeRequest","invoice","payment",
                         "expenditure","delivery","approval","acceptance","rejection","acknowledgment"} <= kinds(g))
        self.assertEqual(next(n["attributes"]["amountLiteral"] for n in g["nodes"] if n["kind"]=="payment"), "45.10")
        self.assertFalse(g["authority"])
        self.assertFalse(g["warnings"])

    def test_messages(self):
        g = b.build(request(record("Message: Mira | 2026-01-01T12:00:00.000Z | Done\nMessage: bad")))
        self.assertIn("Mira", [n["attributes"].get("sender") for n in g["nodes"]])
        self.assertIn("messageMetadata", {w["code"] for w in g["warnings"]})

    def test_ambiguous_obligation(self):
        g = b.build(request(record("1. A must do X\n1. A must do Y"),
                            record("Delivery: Atlas@r1 clause 1","B")))
        self.assertNotIn("concerns", kinds(g,"edges"))

    def test_opposition(self):
        x = record("A may edit X\nLimit: 2 rounds\nDeadline: 2026-02-01")
        y = record("A may not edit X\nLimit: 3 rounds\nDeadline: 2026-03-01", rev="r2")
        g = b.build(request(x,y))
        self.assertTrue({"opposedModality","opposedDate","opposedQuantity"} <= {w["code"] for w in g["warnings"]})
        self.assertEqual(sum(e["kind"]=="possibleConflict" for e in g["edges"]), 3)
        self.assertNotIn("possibleConflict", kinds(b.build(request(x,record("Limit: 3 rounds","Other"))),"edges"))

    def test_prerequisites(self):
        import queries
        g = b.build(request(record("1. Deliverable: Art\n2. Mira shall deliver art after clause 1")))
        ns = {n["kind"]: n["id"] for n in g["nodes"]}
        self.assertIn("requiresReviewOf", kinds(g,"edges"))
        self.assertEqual(len(queries.path(g,ns["obligation"],ns["dependency"])),1)
        self.assertTrue(queries.path(g,ns["document"],ns["obligation"]))

    def test_history(self):
        from queries import historical
        from examples import at
        q = request(record("Provider: Mira\nLimit: 5 days\nAmendment: New", k=3))
        for group in ["people","terms","amendments","evidence"]:
            self.assertFalse(historical(q,at(1),at(2),group))
            self.assertTrue(historical(q,at(1),at(3),group))

    def test_index(self):
        idx = b.Index()
        x, y = record("Modifies B@r1"), record("Secret","B",k=5)
        q = request(x, y)
        prior = idx.snapshot(q)
        ev = next(n for n in prior["nodes"] if n["kind"]=="evidence")
        ev["attributes"].clear()
        ev["citations"][0]["quote"] = "damaged"
        self.assertEqual(idx.snapshot(q), b.build(q))
        self.assertEqual(idx.reused, 2)
        q["documents"][1] = record("Changed", "B",k=5)
        self.assertEqual(idx.snapshot(q), b.build(q))
        self.assertEqual(idx.reused, 1)
        self.assertEqual(idx.snapshot(request(x,y,K=4)), b.build(request(x)))
        self.assertEqual(len(idx._cache), 1)
        with self.assertRaises(b.Fault):
            idx.snapshot(request(x,record("bad")))
        self.assertEqual(idx.snapshot(request(x)), b.build(request(x)))

    def test_exact_identity(self):
        from examples import demo
        q = demo()
        g = b.build(q)
        self.assertEqual(len(g["nodes"]),len({n["id"] for n in g["nodes"]}))
        for group in ("nodes","edges"):
            ids = [x["id"] for x in g[group]]
            self.assertEqual(ids, sorted(set(ids)))
            for obj in g[group]:
                for c in obj["citations"]:
                    rows = [r for r in q["documents"] if (r["document"]["id"],r["document"]["revision"]) ==
                            (c["sourceId"],c["revision"])]
                    self.assertEqual(len(rows),1)
                    raw = rows[0]["document"]["text"].encode()
                    self.assertEqual(raw[c["startByte"]:c["endByte"]],c["quote"].encode())
                if group == "edges":
                    self.assertNotEqual(obj["from"],obj["to"])
                    self.assertEqual(obj["id"], b.uid(obj["kind"],obj["from"],obj["to"],obj["citations"]))
                elif obj["kind"] == "revision":
                    c = obj["citations"][0]
                    self.assertEqual(obj["id"], b.uid("revision",[c["sourceId"],c["revision"]]))
                    self.assertEqual(obj["attributes"]["recordedAt"],rows[0]["recordedAt"])

    def test_validation_edges(self):
        from examples import at
        for stamp in ["2026-02-30T00:00:00.000Z", "2026-01-01T00:00:00Z",
                      "2026-01-01T00:00:00.000+00:00", "2026-01-01T24:00:00.000Z", None]:
            for name in ("T", "K"):
                self.assertEqual(b.reply(b.pack(dict(request(), **{name:stamp})).encode())["reason"], "INVALID")
        for field, value in [("rawSha256","bad"),("revision","a b"),("text","different"),("ok",1)]:
            r = record("Café")
            r["document"][field] = value
            self.assertEqual(b.reply(b.pack(request(r)).encode())["reason"], "INVALID")
        self.assertFalse(b.reply(b.pack(dict(request(),version="other")).encode())["ok"])
        self.assertFalse(b.reply(b'{"documents":[],"T":"2026-01-01T00:00:00.000Z","K":"2026-01-01T00:00:00.000Z","version":"bad","version":"rc5.knowledge.1"}')["ok"])
        x = record("x",e=2,k=4)
        g = b.build(request(x,T=2,K=4))
        rev = next(n for n in g["nodes"] if n["kind"]=="revision")
        self.assertEqual((rev["attributes"]["effectiveAt"], rev["attributes"]["recordedAt"]), (at(2),at(4)))
        self.assertEqual(b.build(request(x,T=2,K=3)), b.build(request()))
        self.assertEqual(b.build(request(x,T=1,K=4)), b.build(request()))

    def test_endpoint_and_resource(self):
        with self.assertRaises(b.Fault):
            b.Graph().edge("missing","bad","bad")
        for n in (8192,8193):
            response = b.reply(b.pack(request(record("a"*n))).encode())
            if n == 8192:
                self.assertTrue(response["ok"])
            else:
                self.assertEqual(response,dict(version=b.V,ok=False,reason="LIMIT"))
        from unittest.mock import patch
        wire = b.pack(request(record("x"))).encode()
        with patch.object(b, "WIRE",len(wire)):
            self.assertTrue(b.reply(wire)["ok"])
            self.assertEqual(b.reply(wire+b" "), dict(version=b.V,ok=False,reason="LIMIT"))
        with patch.object(b,"local",side_effect=MemoryError()):
            self.assertEqual(b.reply(wire),dict(version=b.V,ok=False,reason="LIMIT"))

    def test_isolated_revisions(self):
        g = b.build(request(record("x","A"),record("x","B"),record("x","A","r2")))
        for kind,n in [("document",2),("revision",3),("evidence",3)]:
            self.assertEqual(sum(node["kind"]==kind for node in g["nodes"]),n)

    def test_contract(self):
        from jsonschema import Draft202012Validator
        from pathlib import Path
        import json
        from examples import demo
        from cases import audit
        schema = json.loads(Path("schema.json").read_text())
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema)
        for q in (demo(), request(record("Agreement: Alpha\nProvider: Mira\nClient: B\n"
                    "Representative: Jo for Mira\nArticle I\nSection 1\n1. Mira must deliver X for B "
                    "by 2026-03-01 if signed after clause 1 unless paused\nRevisions: 1 round\n"
                    "Annex A\nSee Clause 1\nDeadline: invalid"))):
            g = b.build(q)
            validator.validate(g)
            audit(q, g)
        validator.validate(b.reply(b"[]"))
