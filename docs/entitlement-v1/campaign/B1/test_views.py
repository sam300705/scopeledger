import unittest
from budget import matched_views


class Views(unittest.TestCase):
    def setUp(self):
        day = "2026-03-20T23:59:59.999Z"
        self.context = dict(tenant="demo", cutoff=day, known=day)
        source = dict(tenant="demo", source="g", revision="r1", recorded=day,
                      effective=day, text="é"*1001)
        self.view = dict(records=[source], demand=6, request="Editing",
                         summary="", highlights=[])

    def check(self, **delta):
        return matched_views(self.view, dict(self.view, **delta), **self.context)

    def test_exact_caps(self):
        spans = [("g","r1",i*250,(i+1)*250,"é"*125,
                  "support" if i < 4 else "oppose") for i in range(8)]
        self.assertEqual(self.check(highlights=spans, summary="é"*500)[1], 2002)
        for extra in [spans+[spans[0]], [s[:-1]+("support",) for s in spans],
                      [("g","r1",0,2002,"é"*1001,"support")]]:
            with self.assertRaises(ValueError):
                self.check(highlights=extra)

    def test_mismatch(self):
        for change in [dict(summary="é"*501), dict(demand=True), dict(demand=5),
                       dict(request="Different"), dict(gold="hidden")]:
            with self.assertRaises(ValueError):
                self.check(**change)

    def test_span(self):
        span = ("g","r1",0,2,"é","support")
        for spans in [[span,span], [("g","r1",1,3,"é","support")],
                      [("g","r2",0,2,"é","support")]]:
            with self.assertRaises(ValueError):
                self.check(highlights=spans)

    def test_cutoff(self):
        self.context["known"] = "2026-03-21T00:00:00.000Z"
        with self.assertRaises(ValueError):
            self.check()

    def test_conflicts_use_only_visible_citations(self):
        from budget import conflict_excerpts
        view = dict(self.view, highlights=[("g","r1",0,2,"é","oppose")])
        self.assertEqual(conflict_excerpts(view, **self.context), ("é",))
        for patch in [dict(conflicts=["later text"]),
                      dict(highlights=[("later","r2",0,2,"é","oppose")]),
                      dict(highlights=[("g","r1",0,2,"other","oppose")])]:
            with self.assertRaises(ValueError):
                conflict_excerpts(dict(view, **patch), **self.context)
