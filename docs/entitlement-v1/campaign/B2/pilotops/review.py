"""Read only public files selected at startup. No web uploads or file browsing."""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

from packet import Invalid, load, validate
from practice import example


def check(paths):
    try:
        inputs = [load(path) for path in paths] if paths else example()
        result = validate(*inputs)
        return dict(ok=True, records=result['records'], size=result['source_bytes'])
    except Invalid as error:
        return dict(ok=False, issue=str(error))


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}':
            self.send_error(404)
            return
        if self.path == '/result' and self.headers.get('X-Rehearsal') == '1':
            data = json.dumps(check(self.server.paths)).encode()
            mime = 'application/json'
        elif self.path in ('/', '/review.css', '/review.js'):
            name = 'index.html' if self.path == '/' else self.path[1:]
            data = Path(__file__).with_name(name).read_bytes()
            if self.path == '/':
                mode = b'Local public files' if self.server.paths else b'Built-in public example'
                data = data.replace(b'PUBLIC_MODE', mode)
            mime = {'/': 'text/html', '/review.css': 'text/css', '/review.js': 'text/javascript'}[self.path]
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; "
                         "connect-src 'self'; img-src data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(data)


def server(paths):
    service = HTTPServer(('127.0.0.1', 0), Handler)
    service.paths = paths
    return service


if __name__ == '__main__':
    paths = sys.argv[1:]
    if paths == ['--demo']:
        paths = []
    elif len(paths) != 3:
        sys.exit('Use review.py --demo or review.py PIN HISTORY PACKET')
    with server(paths) as http:
        print(f'http://127.0.0.1:{http.server_port}/', flush=True)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass
