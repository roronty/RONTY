"""Local RONTY HOUSE recovery server. Only docs/ is served."""
import json
import os
import re
import secrets
import sys
import tempfile
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / 'docs'
CONTENT = ROOT / 'archive.json'
KEY = secrets.token_urlsafe(32)
LIMIT = 32 * 1024 * 1024


def valid(data):
    if not isinstance(data, dict):
        return False
    tracks = data.get('tracks')
    if not isinstance(tracks, list) or len(tracks) > 5:
        return False
    if any(not isinstance(v, str) or not re.fullmatch('[a-zA-Z0-9_-]{11}', v) for v in tracks):
        return False
    fields = {'people': ('en', 'name', 'pic', 'info', 'look', 'dress', 'etc', 'bg'),
              'posts': ('title', 'prompt', 'pic'), 'gallery': ('title', 'pic'),
              'stories': ('world', 'title', 'text')}
    for section, names in fields.items():
        if not isinstance(data.get(section), list):
            return False
        for record in data[section]:
            if not isinstance(record, dict) or not all(isinstance(record.get(k), str) for k in names):
                return False
            if not record.get('en', record.get('title', '')).strip():
                return False
            if section == 'posts' and not record['prompt'].strip():
                return False
    return all(isinstance(data.get(k), str) for k in ('owner', 'bio', 'profilePic'))


class Handler(SimpleHTTPRequestHandler):
    extensions_map = dict(SimpleHTTPRequestHandler.extensions_map, **{'.js': 'text/javascript', '.webp': 'image/webp'})

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def do_GET(self):
        if self.path != '/api/content':
            return super().do_GET()
        body = (CONTENT if CONTENT.exists() else PUBLIC / 'content.json').read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_PUT(self):
        if self.path != '/api/content':
            return self.send_error(404)
        if not secrets.compare_digest(self.headers.get('Authorization', '').encode(), ('Bearer ' + KEY).encode()):
            return self.send_error(403)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= LIMIT:
                return self.send_error(413)
            data = json.loads(self.rfile.read(length))
            if not valid(data):
                return self.send_error(400)
        except (ValueError, RecursionError):
            return self.send_error(400)
        with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=CONTENT.parent, delete=False) as tmp:
            json.dump(data, tmp, ensure_ascii=False, indent=2)
        os.replace(tmp.name, CONTENT)
        self.send_response(204)
        self.end_headers()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        url = 'http://127.0.0.1:%d/' % server.server_port
        print('RONTY HOUSE', url)
        print('Admin (private)', url + '#' + KEY, flush=True)
        if '--no-browser' not in sys.argv:
            webbrowser.open(url + '#' + KEY)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
