"""One-day private invitation. Serve only AI jobs, never the project directory."""
import hashlib
import hmac
import json
import runpy
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import gevel_ai

SHOP = "https://mikekoets.github.io"
DIGEST = "f8ce9e896b287fde266a7a31d3ed17ef012762da2308064fad3b3821b88d2dc5"
EXPIRES = 1797112444
catalog = runpy.run_path(str(Path(__file__).with_name("preview-server.py")))
jobs = {}
lock = threading.Lock()


def process(job, payload):
    try:
        result = gevel_ai.generate(payload)
    except Exception:
        result = ({"error": "De bewerking is mislukt."}, 502)
    finally:
        gevel_ai.busy.release()
    with lock:
        jobs[job] = result
    # Keep a result only in memory for up to five minutes.
    def discard():
        with lock:
            jobs.pop(job, None)
    threading.Timer(300, discard).start()


def handle(data):
    if time.time() >= EXPIRES:
        return {"error": "Deze testlink is verlopen."}, 410
    if not isinstance(data, dict) or not isinstance(data.get("token"), str) or not hmac.compare_digest(
            hashlib.sha256(data["token"].encode()).hexdigest(), DIGEST):
        return {"error": "Ongeldige testlink."}, 403
    if data.get("action") == "status":
        return {"enabled": gevel_ai.enabled()}, 200
    if data.get("action") == "result":
        with lock:
            return jobs.get(str(data.get("job")), ({"error": "Het resultaat is verlopen."}, 404))
    if data.get("action") != "edit" or not gevel_ai.enabled():
        return {"error": "De test is niet beschikbaar."}, 503
    try:
        payload = gevel_ai.prepare(data["payload"], catalog["DATA"], catalog["PRODUCTS"])
    except (ValueError, KeyError, TypeError, AttributeError):
        return {"error": "Controleer de foto, het model en de kleur."}, 400
    if not gevel_ai.busy.acquire(False):
        return {"error": "Er loopt al een bewerking. Probeer het straks opnieuw."}, 429
    try:
        if not gevel_ai.reserve(Path.home() / ".rura-demo-requests.json"):
            gevel_ai.busy.release()
            return {"error": "De tien bewerkingen van deze testlink zijn gebruikt."}, 429
        job = secrets.token_urlsafe(24)
        with lock:
            jobs[job] = ({"job": job}, 202)
        threading.Thread(target=process, args=(job, payload), daemon=True).start()
        return {"job": job}, 202
    except Exception:
        gevel_ai.busy.release()
        raise


class Demo(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path != "/edit" or self.headers.get("Origin") != SHOP:
            return self.send_error(403)
        try:
            self.connection.settimeout(30)
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 6000000:
                return self.send_error(413)
            value, status = handle(json.loads(self.rfile.read(length)))
        except (ValueError, RecursionError):
            value, status = {"error": "Ongeldige aanvraag."}, 400
        binary = isinstance(value, bytes)
        body = value if binary else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Access-Control-Allow-Origin", SHOP)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "image/jpeg" if binary else "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__" and time.time() < EXPIRES:
    with ThreadingHTTPServer(("127.0.0.1", 8787), Demo) as server:
        server.timeout = 2
        while time.time() < EXPIRES:
            server.handle_request()
