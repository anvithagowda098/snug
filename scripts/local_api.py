"""Run the Lambda handlers locally for frontend development: python scripts/local_api.py [port]

Only /forecast, /plan and /calibrate work offline-ish (they need Open-Meteo unless "demo": true).
/rooms and /admin need AWS and are not wired up here.
"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
from functions import calibrate, explain, forecast, plan  # noqa: E402

ROUTES = {("GET", "/forecast"): forecast.handler, ("POST", "/plan"): plan.handler,
          ("POST", "/calibrate"): calibrate.handler, ("POST", "/explain"): explain.handler}


class H(BaseHTTPRequestHandler):
    def _send(self, res):
        self.send_response(res["statusCode"])
        self.send_header("content-type", "application/json")
        self.send_header("access-control-allow-origin", "*")
        self.send_header("access-control-allow-headers", "content-type")
        self.end_headers()
        self.wfile.write(res["body"].encode())

    def do_OPTIONS(self):
        self._send({"statusCode": 204, "body": ""})

    def _route(self, method):
        u = urlparse(self.path)
        fn = ROUTES.get((method, u.path))
        if not fn:
            return self._send({"statusCode": 404, "body": json.dumps({"error": "not_found"})})
        n = int(self.headers.get("content-length") or 0)
        event = {"body": self.rfile.read(n).decode() if n else None,
                 "queryStringParameters": {k: v[0] for k, v in parse_qs(u.query).items()},
                 "headers": dict(self.headers)}
        self._send(fn(event))

    def do_GET(self):
        self._route("GET")

    def do_POST(self):
        self._route("POST")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3001
    print(f"local API on http://localhost:{port}")
    HTTPServer(("127.0.0.1", port), H).serve_forever()
