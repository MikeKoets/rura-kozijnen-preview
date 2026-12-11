"""Local photo edits. No photo files or keys are persisted."""
import base64
import json
import os
import time
from pathlib import Path
from threading import Lock
from urllib.request import Request, urlopen
from urllib.error import HTTPError

busy = Lock()


def enabled():
    return bool(os.environ.get("OPENAI_API_KEY", "").strip())


def prepare(data, catalog, products):
    if not isinstance(data, dict) or data.get("consent") is not True:
        raise ValueError()
    model = str(data["model"])
    fields = [catalog["fields"][i] for i in catalog["models"][model]]
    color = data["color"]
    if not any(f["key"] in ("prod_color_profile_exterior", "aluminum_product_extirior_color")
               and color in f["options"] for f in fields):
        raise ValueError()
    targets = data.get("targets", [data.get("target")])
    if not isinstance(targets, list) or not 1 <= len(targets) <= 6:
        raise ValueError()
    points = []
    for pair in targets:
        if not isinstance(pair, list) or len(pair) != 2 or not all(
                type(v) in (int, float) and 0 <= v <= 1 for v in pair):
            raise ValueError()
        points.append(f"({pair[0]:.1%} from left, {pair[1]:.1%} from top)")
    images = []
    for key in ("photo", "reference"):
        url = data[key]
        prefix = "data:image/jpeg;base64,"
        if not url.startswith(prefix) or not base64.b64decode(url[len(prefix):], validate=True).startswith(b'\xff\xd8\xff'):
            raise ValueError()
        images.append({"image_url": url})
    prompt = f"""Photorealistic architectural renovation. Edit image 1 in place.
Replace exactly {len(points)} distinct openings, one per point: {", ".join(points)}.
For EACH point, replace the ENTIRE opening. Use the same model independently in each opening.
Do not merge adjacent openings. Leave every unmarked opening unchanged.
Trace the full outside perimeter at the masonry, sill and lintel, not an individual pane.
Remove all existing frames, transoms, bars and their shadows in that opening.
Rebuild it with the product in image 2: {products[model]}, exterior {color}.
Match that reference's exact pane count, divider positions, sash layout and finish.
Fit it into the original reveals in perspective. Reconstruct natural glass reflections,
contact shadows and recessed depth. Never superimpose a second frame.
Keep the identical camera, crop, unmarked openings, masonry and surroundings.
Return only the edited photograph, no labels, annotations or comparison."""
    return {"model": "gpt-image-2.6-flare", "images": images, "prompt": prompt,
            "quality": "medium", "size": "auto", "output_format": "jpeg"}


def reserve(path):
    # One preview process per Codespace. The edit lock serializes updates.
    now = time.time()
    times = json.loads(path.read_text()) if path.exists() else []
    recent = [t for t in times if t > now - 86400]
    if len(recent) >= 10:
        return False
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(recent + [now]))
    tmp.replace(path)
    return True


def edit(handler, length, catalog, products, limited=False):
    if not enabled():
        return handler.send_quote({"error": "Start de AI-preview met een API-sleutel."}, 503)
    if not 0 < length <= 6000000 or handler.headers.get_content_type() != "application/json":
        return handler.send_quote({"error": "Kies een kleinere foto."}, 413)
    if not busy.acquire(False):
        return handler.send_quote({"error": "Er loopt al een bewerking. Probeer het straks opnieuw."}, 429)
    try:
        try:
            payload = prepare(json.loads(handler.rfile.read(length)), catalog, products)
        except (ValueError, KeyError, TypeError, AttributeError):
            return handler.send_quote({"error": "Controleer de foto, het model en de kleur."}, 400)
        if limited and not reserve(Path.home() / ".rura-gevel-requests.json"):
            return handler.send_quote({"error": "De 10 aanvragen voor deze testomgeving zijn gebruikt. Probeer het later opnieuw."}, 429)
        image, status = generate(payload)
        if status != 200:
            return handler.send_quote(image, status)
        handler.send_response(200)
        handler.send_header("Content-Type", "image/jpeg")
        handler.send_header("Cache-Control", "no-store")
        handler.send_header("Content-Length", str(len(image)))
        handler.end_headers()
        handler.wfile.write(image)
    finally:
        busy.release()


def generate(payload):
    request = Request("https://api.openai.com/v1/images/edits",
                      data=json.dumps(payload).encode(),
                      headers={"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"].strip(),
                               "Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=180) as response:
            image = base64.b64decode(json.load(response)["data"][0]["b64_json"], validate=True)
        if not image.startswith(b'\xff\xd8\xff'):
            raise ValueError()
    except HTTPError as exc:
        message = {401: "Controleer uw OpenAI API-sleutel en herstart de preview.",
                   403: "Dit API-project heeft geen toegang tot het beeldmodel.",
                   429: "Controleer uw OpenAI-tegoed of probeer het later opnieuw."}
        return ({"error": message.get(exc.code, "OpenAI kon deze foto niet bewerken.")}, 502)
    except (OSError, ValueError, TypeError, KeyError, IndexError):
        return ({"error": "Geen bruikbaar beeld ontvangen. Probeer het later opnieuw."}, 502)
    return image, 200
