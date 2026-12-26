"""Offline protocol 1 intake. No parser diagnostics cross the process boundary."""
import base64
import hashlib
import json
import re
import sys
import os
import resource
import subprocess
from formats import extract

MIB = 1024 ** 2
WIRE, RAW, EXPANDED, TEXT = 8*MIB, 5*MIB, 32*MIB, MIB
PAGES, BLOCKS = 200, 10000


class Reject(Exception):
    pass


def require(condition, reason="INVALID"):
    if not condition:
        raise Reject(reason)


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs))
    return result


def digest(data):
    return hashlib.sha256(data).hexdigest()


def decode(wire):
    require(len(wire) <= WIRE, "LIMIT")
    q = json.loads(wire.decode("utf-8"), object_pairs_hook=unique)
    require(type(q) is dict and q.keys() == {"v", "id", "revision", "format", "base64"})
    require(type(q["v"]) is int and q["v"] == 1)
    for name in ("id", "revision", "format", "base64"):
        require(type(q[name]) is str)
        q[name].encode("utf-8")
    for name in ("id", "revision"):
        require(re.fullmatch("[A-Za-z0-9_-]{1,64}", q[name]))
    require(q["format"] in ("txt", "pdf", "docx"), "UNSUPPORTED")
    encoded = q["base64"].encode("ascii")
    require(len(encoded) <= 4*((RAW+2)//3), "LIMIT")
    data = base64.b64decode(encoded, validate=True)
    require(base64.b64encode(data) == encoded)
    require(len(data) <= RAW, "LIMIT")
    return q, data, digest(data)


def failure(reason):
    return {"v": 1, "ok": False, "reason": reason}


def document(q, sha, parts):
    blocks = []
    end = 0
    for page, text in parts:
        if not text.strip():
            continue
        start = end + int(bool(blocks))
        end = start + len(text.encode())
        require(end <= TEXT and len(blocks) < BLOCKS, "LIMIT")
        blocks.append(dict(index=len(blocks), page=page, startByte=start, endByte=end, text=text))
    require(blocks, "EMPTY")
    text = "\n".join(b["text"] for b in blocks)
    return dict(v=1, ok=True, id=q["id"], revision=q["revision"], rawSha256=sha,
                textSha256=digest(text.encode()), text=text, blocks=blocks)


def handle(wire):
    try:
        q, data, sha = decode(wire)
        require(data, "EMPTY")
        return document(q, sha, extract(q["format"], data, require, PAGES, EXPANDED))
    except Reject as error:
        return failure(str(error))
    except (MemoryError, RecursionError):
        return failure("LIMIT")
    except Exception:
        return failure("INVALID")


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode() + b"\n"


MEMORY = 384*MIB
CPU = 5
WALL = 9


def offline(event, args):
    # Defense in depth for Python APIs. No document path needs sockets or helpers.
    if event.startswith(("socket.", "subprocess.", "os.exec", "os.spawn",
                         "os.posix_spawn", "os.system", "os.fork")):
        raise Reject("UNSUPPORTED")


def limits(memory=MEMORY, cpu=CPU):
    for kind, value in ((resource.RLIMIT_CORE, 0), (resource.RLIMIT_AS, memory),
                        (resource.RLIMIT_CPU, cpu), (resource.RLIMIT_FSIZE, 0)):
        resource.setrlimit(kind, (value, value))


def supervise(wire, timeout=WALL):
    if len(wire) > WIRE:
        return encode(failure("LIMIT"))
    try:
        proc = subprocess.run([sys.executable, "-B", os.path.abspath(__file__), "--worker"],
                              input=wire, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                              timeout=timeout)
        if proc.returncode == 0 and proc.stdout.endswith(b"\n"):
            return proc.stdout
    except (subprocess.TimeoutExpired, OSError, MemoryError):
        pass
    return encode(failure("LIMIT"))


if __name__ == "__main__":
    if sys.argv[1:] == ["--worker"]:
        limits()
        sys.addaudithook(offline)
        result = encode(handle(sys.stdin.buffer.read(WIRE+1)))
    else:
        result = supervise(sys.stdin.buffer.read(WIRE+1))
    sys.stdout.buffer.write(result)
