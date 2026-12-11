"""Serveer de winkelpreview op de Mac met Rura's publieke maatwerkprijs."""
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
DATA = json.loads((ROOT / "maatwerk-data.js").read_text().split("=", 1)[1].strip().rstrip(";"))

class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/":
            self.path = "/index.html"
        elif not re.fullmatch(r"/(?:[a-z-]+\.(?:html|css|js)|assets/[\w./-]+\.(?:jpg|png|webp|css|woff2|pdf))", path) or ".." in path:
            return self.send_error(404)
        super().do_GET()

    def do_POST(self):
        if self.path != "/prijs" or self.headers.get("Host") != ADDRESS or self.headers.get("Origin") != "http://" + ADDRESS:
            return self.send_error(403)
        try:
            length = int(self.headers.get("Content-Length", "0"))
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

    def send_quote(self, result):
        body=json.dumps(result).encode()
        self.send_response(200)
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer(("127.0.0.1",8786),Preview).serve_forever()
