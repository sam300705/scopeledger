import unittest
from custody import rehearsal, KINDS, GRANTS


class Custody(unittest.TestCase):
    def setUp(self):
        self.vault = self.enterContext(rehearsal())

    def denied(self, *args):
        with self.assertRaisesRegex(PermissionError, '^Unavailable$'):
            self.vault.read(*args)

    def test_assignment(self):
        self.assertEqual(self.vault.read('reviewer','T','A','visible'), b'PUBLIC-visible')
        for principal, tenant, slot in [('unknown','T','A'), ('reviewer','X','A'),
                                        ('reviewer','T','B')]:
            self.denied(principal, tenant, slot, 'visible')
        del self.vault.assignments['reviewer']
        self.denied('reviewer','T','A','visible')

    def test_revoke_after_open(self):
        self.vault.read('reviewer','T','A','visible')
        self.vault.revoked.add('reviewer')
        self.denied('reviewer','T','A','visible')

    def test_separation(self):
        for role in GRANTS:
            self.denied(role, 'T', 'A', 'aggregate')
        self.vault.locked = self.vault.released = True
        for kind in KINDS - {'visible'} | {'../key', 'metadata', 'unknown'}:
            self.denied('reviewer','T','A',kind)
        for kind in KINDS - {'aggregate'}:
            self.denied('development','T','A',kind)
        for role in ('owner','custodian','writer','monitor','development'):
            self.denied(role,'T','A','key')
        self.assertEqual(self.vault.read('development','T','A','aggregate'), b'PUBLIC-aggregate')

    def test_lock(self):
        self.denied('scorer','T','A','response')
        self.vault.locked = True
        self.assertEqual(self.vault.read('scorer','T','A','response'), b'PUBLIC-response')
        self.denied('expert','T','A','response')
        self.denied('scorer','T','A','identity')

    def test_permissions(self):
        target = self.vault.root/'visible'/'dummy'
        target.chmod(0o644)
        self.denied('reviewer','T','A','visible')
        target.chmod(0o600)
        target.parent.chmod(0o755)
        self.denied('reviewer','T','A','visible')

    def test_deletion(self):
        with rehearsal() as vault:
            path = vault.root/'visible'/'dummy'
            path.unlink()
            with self.assertRaisesRegex(PermissionError, "^Unavailable$"):
                vault.read("reviewer", "T", "A", "visible")
        self.assertFalse(vault.root.exists())
