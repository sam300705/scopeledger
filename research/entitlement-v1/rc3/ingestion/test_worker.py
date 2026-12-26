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


class Boundaries(unittest.TestCase):
    def test_empty(self):
        for fmt in ("txt", "pdf", "docx"):
            self.assertEqual(json.loads(cli(request(b"", fmt))), w.failure("EMPTY"))
        self.assertEqual(json.loads(cli(request(b"\t\r\n "))), w.failure("EMPTY"))

    def test_stdin_exact(self):
        wire = request().ljust(w.WIRE)
        self.assertTrue(json.loads(cli(wire))["ok"])
        self.assertEqual(json.loads(cli(wire+b" ")), w.failure("LIMIT"))

    def test_decoded_exact(self):
        raw = b"x\n"+b" "*(w.RAW-2)
        check(cli(request(raw)), raw, [(None, "x")])
        self.assertEqual(json.loads(cli(request(raw+b" "))), w.failure("LIMIT"))

    def test_text_bytes(self):
        raw = b"x\n"+"é".encode()*(w.TEXT//2-1)
        check(cli(request(raw)), raw, [(None, "x"), (None, raw[2:].decode())])
        self.assertEqual(json.loads(cli(request(raw+b"x"))), w.failure("LIMIT"))

    def test_blocks(self):
        raw = b"x\n"*w.BLOCKS
        check(cli(request(raw)), raw, [(None, "x")]*w.BLOCKS)
        self.assertEqual(json.loads(cli(request(raw+b"x"))), w.failure("LIMIT"))

    def test_archive_expansion(self):
        import zipfile
        import io
        with zipfile.ZipFile(io.BytesIO(f.docx())) as z:
            size = sum(i.file_size for i in z.infolist())
        for delta in (0, 1):
            raw = f.docx(extra={"docProps/thumbnail.jpeg": bytes(w.EXPANDED-size+delta)})
            self.assertLess(len(raw), 50000)
            response = json.loads(cli(request(raw, "docx")))
            if delta:
                self.assertEqual(response, w.failure("LIMIT"))
            else:
                self.assertEqual(response["text"], " First \nRepeated\nRepeated\nEnd 🪐")

    def test_memory_guard(self):
        script = """import ingest as w, resource
w.limits()
assert resource.getrlimit(resource.RLIMIT_AS) == (384*2**20,)*2
assert resource.getrlimit(resource.RLIMIT_CPU) == (5,5)
try:
    bytearray(w.MEMORY+1)
except MemoryError:
    print('limited')
"""
        self.assertEqual(subprocess.check_output([sys.executable, "-B", "-c", script]), b"limited\n")

    def test_cpu_guard(self):
        import signal
        script = "import ingest as w; w.limits(cpu=1)\nwhile True: pass"
        result = subprocess.run([sys.executable, "-B", "-c", script], timeout=6)
        self.assertEqual(result.returncode, -signal.SIGKILL)

    def test_determinism(self):
        for fmt, raw in (("txt", f.TXT), ("pdf", f.pdf()), ("docx", f.docx()),
                         ("txt", b"\xff"), ("docx", f.docx("<w:altChunk/>"))):
            wire = request(raw, fmt)
            self.assertEqual(len({cli(wire) for _ in range(3)}), 1)

    def test_protected_settings(self):
        settings = f'<w:settings xmlns:w="{f.W}"><w:documentProtection/></w:settings>'
        raw = f.docx(extra={"word/settings.xml": settings})
        self.assertEqual(json.loads(cli(request(raw, "docx"))), w.failure("UNSUPPORTED"))

    def test_image_resource(self):
        for text, reason in [("text", "UNSUPPORTED"), ("", "EMPTY")]:
            wire = request(f.pdf([text], image=True), "pdf")
            self.assertEqual(json.loads(cli(wire)), w.failure(reason))

    def test_offline(self):
        for event in ("socket.connect", "socket.getaddrinfo", "os.system", "subprocess.Popen"):
            with self.assertRaises(w.Reject):
                w.offline(event, ())

    def test_bibliography_and_duplicate_content(self):
        metadata = {"customXml/item1.xml":
                    '<b:Sources xmlns:b="http://schemas.openxmlformats.org/officeDocument/2006/bibliography"/>'}
        data = f.docx(extra=metadata)
        check(cli(request(data, "docx")), data, [(None, s) for s in
              [" First ", "Repeated", "Repeated", "End 🪐"]])
        wire = request(data, "docx", revision="r2")
        self.assertEqual(json.loads(cli(wire))["rawSha256"], hashlib.sha256(data).hexdigest())
