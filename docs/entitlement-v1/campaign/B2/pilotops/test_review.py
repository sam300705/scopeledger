from http.client import HTTPConnection
from threading import Thread
import json
import unittest

import review


class Operator(unittest.TestCase):
    def test_no_file_or_report_disclosure(self):
        with review.server([]) as service:
            thread = Thread(target=service.serve_forever, daemon=True)
            thread.start()
            try:
                def request(path, **headers):
                    conn = HTTPConnection(*service.server_address, timeout=3)
                    conn.request('GET', path, headers=headers)
                    response = conn.getresponse()
                    data = response.read()
                    conn.close()
                    return response, data

                for path in ('/result', '/pin.blank.json', '/packet.py', '/history', '/?path=x'):
                    self.assertEqual(request(path)[0].status, 404)
                self.assertEqual(request('/', Host='invalid')[0].status, 404)
                self.assertIn(b'Built-in public example', request('/')[1])
                response, data = request('/result', **{'X-Rehearsal':'1'})
                self.assertEqual(response.getheader('Cache-Control'), 'no-store')
                self.assertEqual(json.loads(data), dict(ok=True, records=1, size=2002))
            finally:
                service.shutdown()
                thread.join()

    def test_unreadable(self):
        self.assertEqual(review.check(['CANARY-MISSING']*3),
                         dict(ok=False, issue='unreadable UTF-8 JSON'))
