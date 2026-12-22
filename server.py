"""Local dashboard and read-only Home Assistant bridge. Python 3.9+."""
import json, os, re, urllib.request, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1:8765"
BASE = os.getenv("HA_URL", "").rstrip("/")
TOKEN = os.getenv("HA_TOKEN", "")
FILES = {"index.html":"text/html", "app.js":"text/javascript", "model.js":"text/javascript",
         "devices.js":"text/javascript","style.css":"text/css","assets/home.png":"image/png"}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def ha(path):
    url = urllib.parse.urlsplit(BASE)
    if url.scheme != "https" and not (url.scheme == "http" and url.hostname in ("127.0.0.1","localhost")):
        raise ValueError("Use HTTPS or loopback")
    req = urllib.request.Request(BASE + "/api/" + path,headers={"Authorization":"Bearer "+TOKEN})
    with urllib.request.build_opener(NoRedirect).open(req, timeout=6) as response:
        return response.read(), response.headers.get_content_type()

class Panel(BaseHTTPRequestHandler):
    def reply(self, data, mime):
        self.send_response(200)
        self.send_header("Content-Type",mime)
        self.send_header("Cache-Control","no-store")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("X-Frame-Options","DENY")
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get("Host") != HOST or self.headers.get("Sec-Fetch-Site") in ("cross-site","same-site"):
            return self.send_error(403)
        path = self.path.split("?")[0][1:] or "index.html"
        if path in FILES:
            return self.reply((ROOT/path).read_bytes(),FILES[path])
        if not BASE or not TOKEN:
            return self.send_error(503)
        try:
            if path == "bridge/states":
                data = {e["entity_id"]:[e["state"],e.get("attributes",{}).get("unit_of_measurement","")]
                        for e in json.loads(ha("states")[0])
                        if e["entity_id"].startswith(("sensor.","binary_sensor.","camera.","device_tracker.","light.","switch."))}
                return self.reply(json.dumps(data).encode(),"application/json")
            if re.fullmatch(r"bridge/camera[.][a-z0-9_]+",path):
                data,mime = ha("camera_proxy/"+path.split("/")[1])
                if mime in ("image/jpeg","image/png","image/webp"):
                    return self.reply(data,mime)
        except Exception:
            return self.send_error(502)
        self.send_error(404)

if __name__ == "__main__":
    print("http://"+HOST,flush=True)
    ThreadingHTTPServer(("127.0.0.1",8765),Panel).serve_forever()
