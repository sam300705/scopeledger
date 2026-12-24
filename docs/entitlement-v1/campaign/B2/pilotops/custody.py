"""Synthetic logical access checks inside one disposable OS account."""
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from stat import S_IMODE

GRANTS = {
    'owner': {'aggregate'},
    'writer': {'original', 'visible'},
    'expert': {'visible', 'key'},
    'adjudicator': {'visible', 'key'},
    'reviewer': {'visible'},
    'custodian': {'original', 'visible', 'mapping', 'identity'},
    'monitor': {'aggregate'},
    'development': {'aggregate'},
    'scorer': {'visible', 'key', 'response'},
}
PRIVATE = {'original', 'visible', 'key', 'mapping', 'identity', 'response'}
KINDS = PRIVATE | {'aggregate'}


class Rehearsal:
    def __init__(self, root):
        self.root = root
        self.revoked = set()
        self.locked = False
        self.released = False
        self.assignments = {role: ('T', 'A') for role in GRANTS}
        for kind in KINDS:
            path = root / kind
            path.mkdir(mode=0o700)
            file = path / 'dummy'
            file.touch(mode=0o600)
            file.write_bytes(b'PUBLIC-' + kind.encode())

    def read(self, principal, tenant, slot, kind):
        # Only fixed synthetic principals. No caller-supplied path is opened.
        if (principal not in GRANTS or principal in self.revoked
                or self.assignments.get(principal) != (tenant, slot)
                or kind not in GRANTS[principal]
                or (principal == 'scorer' and not self.locked)
                or (kind == 'aggregate' and not self.released)):
            raise PermissionError('Unavailable')
        path = self.root / kind / 'dummy'
        if (path.is_symlink() or path.parent.is_symlink() or not path.is_file()
                or S_IMODE(path.stat().st_mode) != 0o600
                or S_IMODE(path.parent.stat().st_mode) != 0o700):
            raise PermissionError('Unavailable')
        return path.read_bytes()


@contextmanager
def rehearsal():
    with TemporaryDirectory() as name:
        yield Rehearsal(Path(name))


if __name__ == '__main__':
    import unittest
    unittest.main(module='test_custody')
