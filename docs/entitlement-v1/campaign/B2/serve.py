"""Optional loopback fallback for managed browsers. No directory or access logs."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ASSETS = {'/index.html': 'text/html', '/review.js': 'text/javascript', '/review.css': 'text/css'}


class Worksheet(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}' or self.path not in ASSETS:
            self.send_error(404)
            return
        body = Path(__file__).with_name(self.path[1:]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', ASSETS[self.path] + '; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Worksheet) as server:
        print(f'http://127.0.0.1:{server.server_port}/index.html', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
