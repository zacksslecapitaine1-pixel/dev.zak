"""Refait les images tirées de l'univers en relief : affiches, quartiers et image de partage.

À lancer après une modification de la scène : python3 tools/snapshots.py
Il faut Google Chrome, Playwright et Pillow.
"""

import base64
import functools
import io
import shutil
import subprocess
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from content.domains import DOMAINS  # noqa: E402

ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
HIDE = ".universe__stops, .universe__labels, .universe__hint { visibility: hidden !important; }"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def save(png, target, size=None, quality=80):
    image = Image.open(io.BytesIO(png)).convert("RGB")
    if size:
        image = image.resize(size, Image.LANCZOS)
    path = ROOT / target
    path.parent.mkdir(parents=True, exist_ok=True)
    options = {"optimize": True} if path.suffix == ".png" else {"quality": quality, "method": 6}
    image.save(path, **options)
    print(target, f"{path.stat().st_size // 1024} Ko")


def poster(browser, base, target, **view):
    page = browser.new_page(**view)
    page.goto(base, wait_until="load")
    page.wait_for_selector(".universe.is-live")
    page.wait_for_timeout(4000)
    page.add_style_tag(content=HIDE)
    page.wait_for_timeout(600)
    save(page.locator(".universe__canvas").screenshot(), target)
    page.close()


def districts(browser, base, bundle):
    page = browser.new_page()
    page.goto(f"{base}contact.html", wait_until="load")
    page.add_script_tag(path=str(bundle))
    page.evaluate("document.fonts.load('800 132px Archivo')")
    domains = [{"id": d["id"], "color": d["color"]} for d in DOMAINS]
    slugs = {d["id"]: d["slug"] for d in DOMAINS}
    for shot in page.evaluate("(domains) => Snapshot.districtImages(domains, 900, 720)", domains):
        save(base64.b64decode(shot["data"].split(",", 1)[1]), f"assets/domains/{slugs[shot['id']]}.webp")
    page.close()


def share_image(browser, base):
    page = browser.new_page(viewport={"width": 1200, "height": 630})
    page.goto(f"{base}contact.html", wait_until="load")
    page.evaluate("""() => {
      document.body.innerHTML = `<div style="position:relative;width:1200px;height:630px;background:#07182B;color:#fff;overflow:hidden">
        <img src="assets/universe-poster.webp" style="position:absolute;left:10px;top:0;height:630px;width:auto;max-width:none">
        <div style="position:absolute;left:64px;top:64px;width:520px;font-stretch:118%">
          <p style="font-size:40px;font-weight:850;color:#FFB020">Dev.zak</p>
          <h1 style="margin-top:28px;font-size:62px;line-height:1.08">Du site web au logiciel, tout se construit ici</h1>
          <p style="margin-top:28px;font-size:28px;color:#B8C7D6">Lomé, Togo</p>
        </div></div>`;
    }""")
    page.wait_for_timeout(800)
    save(page.screenshot(), "assets/og-image.png")
    page.close()


def main():
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    chrome = shutil.which("google-chrome") or shutil.which("chromium")
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as playwright:
        bundle = Path(folder) / "snapshot.js"
        subprocess.run(
            ["npx", "esbuild", "src/universe/snapshot.js", "--bundle", "--format=iife",
             "--global-name=Snapshot", f"--outfile={bundle}", "--log-level=warning"],
            cwd=ROOT, check=True,
        )
        browser = playwright.chromium.launch(executable_path=chrome, args=ARGS)
        poster(browser, base, "assets/universe-poster-phone.webp",
               viewport={"width": 390, "height": 784}, device_scale_factor=2)
        poster(browser, base, "assets/universe-poster.webp", viewport={"width": 1440, "height": 860})
        districts(browser, base, bundle)
        share_image(browser, base)
        browser.close()
    server.shutdown()


if __name__ == "__main__":
    main()
