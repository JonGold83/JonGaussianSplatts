"""Lokální přijímač náhledů: POST /<nazev>.jpg s tělem obrázku -> uloží do OUT_DIR."""
import http.server
import os
import re
import sys
import urllib.parse

OUT_DIR = sys.argv[1]


class H(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_POST(self):
        name = os.path.basename(urllib.parse.unquote(self.path.split("?")[0]))
        if not re.fullmatch(r"[\w,.\- ]+\.(jpg|webp|png)", name):
            self.send_response(400); self._cors(); self.end_headers(); return
        data = self.rfile.read(int(self.headers["Content-Length"]))
        os.makedirs(OUT_DIR, exist_ok=True)
        with open(os.path.join(OUT_DIR, name), "wb") as f:
            f.write(data)
        self.send_response(200); self._cors(); self.end_headers()
        self.wfile.write(f"ok {len(data)}".encode())


http.server.ThreadingHTTPServer(("127.0.0.1", 8766), H).serve_forever()
