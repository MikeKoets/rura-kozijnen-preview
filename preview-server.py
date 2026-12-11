"""Serveer de winkelpreview op de Mac met Rura's publieke maatwerkprijs."""
import sys
import os
sys.dont_write_bytecode = True
import team
import gevel_ai
from http.cookies import SimpleCookie
import html
import json
import re
from decimal import Decimal
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
ADDRESS = "127.0.0.1:8786"
SPACE = os.environ.get("CODESPACE_NAME") if os.environ.get("CODESPACES") == "true" else None
SPACE_HOST = f"{SPACE}-8786.app.github.dev" if SPACE else None
DATA = json.loads((ROOT / "maatwerk-data.js").read_text().split("=", 1)[1].strip().rstrip(";"))

PRODUCTS = {str(p["id"]): p["name"] for p in json.loads(
    (ROOT / "catalogus.js").read_text().split("=", 1)[1].strip().rstrip(";"))}


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def permitted_host(self):
        host = self.headers.get("Host", "")
        if SPACE:
            return host in (SPACE_HOST, ADDRESS, "localhost:8786")
        return host == ADDRESS

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/gevel" and self.permitted_host():
            return self.send_quote({"enabled": gevel_ai.enabled()})
        if not SPACE and path == "/api/team" and self.headers.get("Host")==ADDRESS:
            return self.team_request(None)
        if path == "/":
            if SPACE:
                self.send_response(302)
                self.send_header("Location", "/product.html?id=487#gevel")
                self.end_headers()
                return
            self.path = "/index.html"
        elif not re.fullmatch(r"/(?:[a-z-]+\.(?:html|css|js)|assets/[\w./-]+\.(?:jpg|png|webp|css|woff2|pdf|js|wasm|tflite))", path) or ".." in path:
            return self.send_error(404)
        super().do_GET()

    def do_POST(self):
        allowed = ("/api/gevel",) if SPACE else ("/prijs","/api/team","/api/gevel")
        origin = "https://" + SPACE_HOST if SPACE else "http://" + ADDRESS
        if self.path not in allowed or not self.permitted_host() or self.headers.get("Origin") != origin:
            return self.send_error(403)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if self.path == "/api/gevel":
                return gevel_ai.edit(self, length, DATA, PRODUCTS, limited=bool(SPACE))
            if self.path == "/api/team":
                if not 0 < length <= 1500000:
                    return self.send_error(413)
                body = json.loads(self.rfile.read(length))
                if not isinstance(body,dict):
                    raise ValueError()
                return self.team_request(body)
            if not 0 < length < 16000:
                raise ValueError()
            request = json.loads(self.rfile.read(length))
            model = str(request["id"])
            payload = {"action":"nls_fetch_price_data", "productId": model, "quantity":"1"}
            for index in DATA["models"][model]:
                field = DATA["fields"][index]
                key = field["key"]
                if key not in request["values"]:
                    continue
                value = str(request["values"][key])
                if len(value)>180 or ("codes" in field and value not in field["codes"]):
                    raise ValueError()
                payload[key] = value
            if request.get("lacquerChanged") is True and payload.get("type_lak") == "window_alu_type_of_lacquer_outside_ST":
                payload["is_type_lak_changed"] = "true"
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        try:
            with urlopen("https://rurakozijnen.nl/wp-admin/admin-ajax.php", data=urlencode(payload).encode(),timeout=12) as result:
                quote = json.load(result)
            price = re.search(r'class="sticky-main-price".*?</span>\s*(?:&nbsp;|\s)*([\d.,]+)',quote["sticky_price"])
            if not price or str(quote["product_id"]) != model:
                raise ValueError()
            cents = int(Decimal(price[1].replace(".", "").replace(",", "."))*100)
            if cents <= 0:
                raise ValueError()
        except (OSError, KeyError, ValueError, ArithmeticError):
            return self.send_quote({"unavailable": True})
        description = html.unescape(re.sub(r"<[^>]+>", " ", quote.get("woo_price", "")))
        lead = re.search(r"Verwachte levertijd\s*([^.<]+)", description, re.I)
        date = re.search(r"Verwachte datum\s*:\s*(\d{1,2}\s+[a-z]+\s+\d{4})", description, re.I)
        discount = re.search(r"(\d+(?:[,.]\d+)?)%\s*korting", description, re.I)
        result=({"cents": cents, "exCents": int((Decimal(cents)/Decimal("1.21")).quantize(Decimal("1"))),
                         "discount": discount[1] if discount else "",
                         "deliveryDate": date[1] if date else "",
                         "lead": lead[1].strip() if lead else ""})
        self.send_quote(result)

    def team_request(self, data):
        cookies = SimpleCookie(self.headers.get('Cookie',''))
        token = cookies.get('rura_session')
        try:
            result,cookie = team.handle(data,token.value if token else '')
            self.send_quote(result,cookie=cookie)
        except team.TeamError as error:
            self.send_quote({'error':str(error)},error.status)
        except (ValueError,TypeError,KeyError,AttributeError):
            self.send_quote({'error':'Controleer uw gegevens.'},400)

    def send_quote(self, result, status=200, cookie=None):
        body=json.dumps(result).encode()
        self.send_response(status)
        if cookie is not None:
            self.send_header('Set-Cookie',f'rura_session={cookie}; HttpOnly; SameSite=Strict; Path=/api/team; Max-Age={43200 if cookie else 0}')
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 128
    with ThreadingHTTPServer(("127.0.0.1", 8786), Preview) as server:
        if "--ai" in sys.argv:
            import getpass
            import os
            import subprocess
            if not gevel_ai.enabled():
                os.environ["OPENAI_API_KEY"] = getpass.getpass("OpenAI API-sleutel (verborgen, alleen deze sessie): ").strip()
            if not gevel_ai.enabled():
                sys.exit("Geen sleutel ingevuld. De AI-preview is niet gestart.")
            subprocess.run(["open", "http://" + ADDRESS + "/product.html?id=487#gevel"],
                           env={"PATH": "/usr/bin:/bin"})
            print("AI-preview actief. Stop met Ctrl+C.")
        server.serve_forever()
