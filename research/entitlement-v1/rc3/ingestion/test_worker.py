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
