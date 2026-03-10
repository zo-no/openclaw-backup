#!/usr/bin/env python3
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse

PORT = int(os.environ.get("ALARM_CONFIG_PORT", "8765"))
CONFIG_FILE = os.path.expanduser(os.environ.get(
    "ALARM_CONFIG_FILE",
    "~/.openclaw/voice-alarm.json"
))
LOG_FILE = os.path.expanduser(os.environ.get(
    "ALARM_LOG_FILE",
    "~/.openclaw/agents/life-planner/workspace/memory/reminder.log"
))

INDEX_HTML = """<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Voice Alarm Config (Read-only)</title>
  <style>
    body { font-family: -apple-system, system-ui, Arial, sans-serif; margin: 24px; }
    pre { background: #111; color: #0f0; padding: 12px; border-radius: 8px; overflow:auto; }
    .row { display: flex; gap: 16px; }
    .card { flex: 1; }
    h2 { margin-bottom: 8px; }
    .muted { color: #666; font-size: 12px; }
    .ok { color: #0a0; }
    .warn { color: #c80; }
  </style>
</head>
<body>
  <h1>Voice Alarm - Read-only Config</h1>
  <p class="muted">This page shows current JSON config and recent logs. To modify, let the model update the JSON file directly.</p>
  <div class="row">
    <div class="card">
      <h2>Config</h2>
      <pre id="cfg">Loading...</pre>
    </div>
    <div class="card">
      <h2>Recent Logs</h2>
      <pre id="log">Loading...</pre>
    </div>
  </div>
  <script>
    async function refresh() {
      try {
        const c = await fetch('/config'); 
        const j = await c.json();
        document.getElementById('cfg').textContent = JSON.stringify(j, null, 2);
      } catch (e) {
        document.getElementById('cfg').textContent = 'Error loading config: ' + e;
      }
      try {
        const l = await fetch('/logs'); 
        const t = await l.text();
        document.getElementById('log').textContent = t;
      } catch (e) {
        document.getElementById('log').textContent = 'Error loading logs: ' + e;
      }
    }
    refresh();
    setInterval(refresh, 5000);
  </script>
</body>
</html>
"""


class Handler(BaseHTTPRequestHandler):
    def _set_headers(self, code=200, content_type="text/html; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/":
            self._set_headers(200, "text/html; charset=utf-8")
            self.wfile.write(INDEX_HTML.encode("utf-8"))
            return
        if parsed.path == "/config":
            try:
                with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                self._set_headers(200, "application/json; charset=utf-8")
                self.wfile.write(json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8"))
            except FileNotFoundError:
                self._set_headers(404, "application/json; charset=utf-8")
                self.wfile.write(json.dumps({"error": "config not found", "path": CONFIG_FILE}).encode("utf-8"))
            except Exception as e:
                self._set_headers(500, "application/json; charset=utf-8")
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))
            return
        if parsed.path == "/logs":
            try:
                if not os.path.exists(LOG_FILE):
                    self._set_headers(200, "text/plain; charset=utf-8")
                    self.wfile.write(b"(no logs)")
                    return
                with open(LOG_FILE, "r", encoding="utf-8", errors="ignore") as f:
                    lines = f.readlines()[-200:]
                self._set_headers(200, "text/plain; charset=utf-8")
                self.wfile.write("".join(lines).encode("utf-8"))
            except Exception as e:
                self._set_headers(500, "text/plain; charset=utf-8")
                self.wfile.write(str(e).encode("utf-8"))
            return
        self._set_headers(404, "text/plain; charset=utf-8")
        self.wfile.write(b"Not Found")

def run():
    host = "127.0.0.1"
    httpd = HTTPServer((host, PORT), Handler)
    print(f"Serving Voice Alarm Config at http://{host}:{PORT}/")
    print(f"Config file: {CONFIG_FILE}")
    httpd.serve_forever()

if __name__ == "__main__":
    try:
        run()
    except KeyboardInterrupt:
        sys.exit(0)
