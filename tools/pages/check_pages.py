"""Local GitHub Pages check: serve the same five files under /fieldwork/ (the project-site
subpath) with a plain static server, then load them in headless Edge and use the app.

Usage: python tools/pages/check_pages.py [--channel msedge|chrome]
"""
from __future__ import annotations

import functools
import http.server
import shutil
import sys
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
FILES = ["index.html", "styles.css", "app.mjs", "planner.mjs", "sample.mjs"]


class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def log_message(self, *args):
        pass


def main(channel: str) -> int:
    site = Path(tempfile.mkdtemp(prefix="fieldwork-pages-"))
    try:
        target = site / "fieldwork"
        target.mkdir()
        for name in FILES:
            shutil.copy2(ROOT / name, target / name)
        (target / ".nojekyll").touch()
        httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(site)))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{httpd.server_address[1]}/fieldwork/"
        errors: list[str] = []
        checks = {}
        with sync_playwright() as p:
            browser = p.chromium.launch(channel=channel, headless=True)
            page = browser.new_page()
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_selector("#project-title:not(:empty)")
            checks["sample renders"] = page.locator("#project-title").inner_text() == "Campus water audit"
            checks["brand link stays inside /fieldwork/"] = page.evaluate("document.querySelector('.brand').href") == url
            checks["meta CSP present"] = page.locator("meta[http-equiv=Content-Security-Policy]").count() == 1
            page.click(".nav-item[data-view=plan]")
            checks["delivery plan shows the 30m deficit"] = "30m" in page.locator(".plan-alert").inner_text()
            page.click(".nav-item[data-view=evidence]")
            page.click("#new-project")
            page.click("#paste-criteria")
            page.fill("#editor-field-criteria-text", "1. Demo link\n2. Video (optional)")
            page.click("#editor-dialog button[type=submit]")
            checks["paste a checklist works"] = page.locator(".criterion h3").all_inner_texts() == ["Demo link", "Video"]
            browser.close()
        httpd.shutdown()
        checks["no console errors"] = not errors
        for name, ok in checks.items():
            print(("PASS " if ok else "FAIL ") + name)
        if errors:
            print("\n".join(errors))
        return 0 if all(checks.values()) else 1
    finally:
        shutil.rmtree(site, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main(sys.argv[sys.argv.index("--channel") + 1] if "--channel" in sys.argv else "msedge"))
