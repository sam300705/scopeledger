import base64
import hashlib
import json
import subprocess
import sys
import unittest

import ingest as w


def request(data=b"private", fmt="txt", **patch):
    q = dict(v=1, id="demo", revision="r1", format=fmt,
             base64=base64.b64encode(data).decode())
    q.update(patch)
    return json.dumps(q).encode()


def cli(wire):
    p = subprocess.run([sys.executable, "-B", "ingest.py"], input=wire,
                       capture_output=True, check=True, timeout=20)
    assert p.stderr == b"" and p.stdout.count(b"\n") == 1
    return p.stdout


class Intake(unittest.TestCase):
    def test_identity(self):
        data = b"\xff\r\n"
        for rev in ("1", "-"*64):
            q, raw, sha = w.decode(request(data, revision=rev, id="_"*64))
            self.assertEqual((q["revision"], raw, sha),
                             (rev, data, hashlib.sha256(data).hexdigest()))

    def test_schema(self):
        for patch in (dict(v=True), dict(v=1.0), dict(id="a\n"), dict(id=""),
                      dict(revision="x"*65), dict(extra=None), dict(format=1),
                      dict(revision=None), dict(base64=False), dict(id="\ud800")):
            self.assertEqual(w.handle(request(**patch)), w.failure("INVALID"))

    def test_base64(self):
        for value in ("YQ", "YR==", "YQ== ", "YQ===", "AA-_", "!!!!", "é"):
            self.assertEqual(w.handle(request(base64=value)), w.failure("INVALID"))

    def test_wire(self):
        wire = request()
        exact = wire.ljust(w.WIRE)
        self.assertEqual(w.decode(exact)[1], b"private")
        self.assertEqual(w.handle(exact+b" "), w.failure("LIMIT"))

    def test_raw(self):
        self.assertEqual(len(w.decode(request(b"x"*w.RAW))[1]), w.RAW)
        for n in (1, 2):
            self.assertEqual(w.handle(request(b"x"*(w.RAW+n))), w.failure("LIMIT"))

    def test_bad_cli(self):
        for wire in (b"{}", b"[]", b"\xff", b"{", request()*2,
                     b'{"\\u0069d":"private",' + request()[1:]):
            self.assertEqual(cli(wire), b'{"v":1,"ok":false,"reason":"INVALID"}\n')
        self.assertEqual(json.loads(cli(request(fmt="csv"))), w.failure("UNSUPPORTED"))


import fixtures as f


class Formats(unittest.TestCase):
    def test_txt(self):
        self.assertEqual(w.handle(request(f.TXT))["text"], " A\u0301 🪐 \nRepeated\nRepeated")
        self.assertEqual(w.handle(request(b"\xff")), w.failure("INVALID"))

    def test_pdf(self):
        blocks = w.handle(request(f.pdf(), "pdf"))["blocks"]
        self.assertEqual([(b["page"], b["text"]) for b in blocks],
                         [(i, t) for i, t in enumerate(f.PAGES, 1) if t])

    def test_pdf_limits(self):
        for n in (200, 201):
            d = w.handle(request(f.pdf(["x"]*n), "pdf"))
            if n == 200:
                self.assertEqual(len(d["blocks"]), n)
            else:
                self.assertEqual(d, w.failure("LIMIT"))

    def test_pdf_failures(self):
        for data, reason in [(f.pdf([]), "EMPTY"), (f.pdf([""]), "EMPTY"),
                             (f.pdf(protected=True), "UNSUPPORTED"),
                             (f.pdf(active=True), "UNSUPPORTED"),
                             (b"%PDF-1.7\n%%EOF", "INVALID"), (f.pdf()[:-10], "INVALID")]:
            self.assertEqual(w.handle(request(data, "pdf")), w.failure(reason))

    def test_docx(self):
        d = w.handle(request(f.docx(), "docx"))
        self.assertEqual(d["text"], " First \nRepeated\nRepeated\nEnd 🪐")
        self.assertEqual(w.handle(request(f.docx(""), "docx")), w.failure("EMPTY"))
        self.assertEqual(w.handle(request(b"bad", "docx")), w.failure("INVALID"))


from reader import check


class Mapping(unittest.TestCase):
    def test_unicode(self):
        raw = "\u2003\r\n  a\u0301 🛰️ \r\u200b\n\u00a0\r\n\tX\u2028Y\t".encode()
        check(cli(request(raw)), raw, [(None, "  a\u0301 🛰️ "), (None, "\u200b"),
                                      (None, "\tX\u2028Y\t")])

    def test_page_reader(self):
        raw = f.pdf()
        check(cli(request(raw, "pdf")), raw, [(1, "Page one"), (3, "Repeated"),
                                              (4, "Page four"), (5, "Repeated")])

    def test_body_reader(self):
        raw = f.docx(f.BODY+'<w:p><w:r><w:t>A</w:t><w:tab/><w:br/><w:t>B</w:t></w:r></w:p>')
        check(cli(request(raw, "docx")), raw, [(None, s) for s in
              [" First ", "Repeated", "Repeated", "End 🪐", "A\t\nB"]])

    def test_unsupported_docx(self):
        rel = (f'<Relationships xmlns="{f.REL}"><Relationship Id="x" Type="link" '
               'TargetMode="External" Target="https://example.invalid/"/></Relationships>')
        for data in [f.docx(f.BODY+"<w:altChunk/>"), f.docx("<w:p><w:drawing/></w:p>"),
                     f.docx("<w:p><w:hyperlink/></w:p>"),
                     f.docx(extra={"word/vbaProject.bin": "private"}),
                     f.docx(extra={"word/_rels/document.xml.rels": rel}),
                     f.docx(extra={"word/header1.xml": "private"}),
                     f.docx(extra={"word/settings.xml": "<!DOCTYPE doc><doc/>"}),
                     f.docx(extra={"../escape": "private"})]:
            self.assertEqual(json.loads(cli(request(data, "docx"))), w.failure("UNSUPPORTED"))

    def test_no_partial(self):
        for fmt, data in (("txt", b"private\n\xff"), ("pdf", f.pdf()[:-5]),
                          ("docx", f.docx(f.BODY+"<bad>"))):
            self.assertEqual(cli(request(data, fmt)), b'{"v":1,"ok":false,"reason":"INVALID"}\n')

    def test_timeout(self):
        self.assertEqual(json.loads(w.supervise(request(), timeout=0)), w.failure("LIMIT"))
        self.assertTrue(json.loads(cli(request()))["ok"])
