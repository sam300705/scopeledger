import threading
import unittest
from http.client import HTTPConnection
from serve import ThreadingHTTPServer, Worksheet, ASSETS


class LocalOnly(unittest.TestCase):
    def test_allowlist(self):
        with ThreadingHTTPServer(('127.0.0.1', 0), Worksheet) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                for path in [*ASSETS, '/', '/cite.py', '/../B2.md', '/index.html?query']:
                    conn = HTTPConnection(*server.server_address, timeout=3)
                    conn.request('GET', path)
                    response = conn.getresponse()
                    self.assertEqual(response.status, 200 if path in ASSETS else 404)
                    if path in ASSETS:
                        self.assertEqual(response.getheader('Cache-Control'), 'no-store')
                    response.read()
                    conn.close()
            finally:
                server.shutdown()
                thread.join()
