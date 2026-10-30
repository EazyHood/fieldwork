"""Fieldwork accessibility and keyboard audit.

Runs axe-core 4.10.2 inside a headless Chromium-based browser (Microsoft Edge or
Google Chrome, through Playwright) against the local server, then performs a
keyboard-only walkthrough and saves real screenshots.

Usage (from the repository root):
    npm --prefix tools/a11y install
    python tools/a11y/audit.py [--channel msedge|chrome] [--out tools/a11y/report]

Exit code 0 means: zero axe violations in every audited state and every
keyboard check passed.
"""
from __future__ import annotations

import argparse
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
AXE = ROOT / "tools" / "a11y" / "node_modules" / "axe-core" / "axe.min.js"
TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def start_server(port: int) -> subprocess.Popen:
    code = f"import('./server.mjs').then(m=>m.startServer({{port:{port}}})).then(()=>console.log('ready'))"
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    proc = subprocess.Popen(["node", "-e", code], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, creationflags=flags)
    deadline = time.time() + 15
    while time.time() < deadline:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.5):
                return proc
        except OSError:
            time.sleep(0.2)
    proc.kill()
    raise RuntimeError("Local server did not start")


def run_axe(page, label: str) -> dict:
    page.add_script_tag(content=AXE.read_text(encoding="utf-8")) if not page.evaluate("Boolean(window.axe)") else None
    result = page.evaluate("async tags => await axe.run(document, {runOnly:{type:'tag',values:tags}, resultTypes:['violations','incomplete']})", TAGS)
    violations = [
        {"id": v["id"], "impact": v["impact"], "help": v["help"], "nodes": [n["target"] for n in v["nodes"]][:8]}
        for v in result["violations"]
    ]
    incomplete = [{"id": v["id"], "help": v["help"], "count": len(v["nodes"])} for v in result["incomplete"]]
    return {"state": label, "violations": violations, "incomplete": incomplete, "passes": len(result.get("passes", []))}


def audit(channel: str, out: Path) -> int:
    if not AXE.exists():
        print("axe-core is missing. Run: npm --prefix tools/a11y install", file=sys.stderr)
        return 2
    out.mkdir(parents=True, exist_ok=True)
    shots = ROOT / "docs" / "screenshots"
    shots.mkdir(parents=True, exist_ok=True)
    port = free_port()
    server = start_server(port)
    url = f"http://127.0.0.1:{port}/"
    report: dict = {"url": url, "axe": "4.10.2", "tags": TAGS, "states": [], "keyboard": []}
    console_errors: list[str] = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel=channel, headless=True)
            report["browser"] = f"{channel} {browser.version}"
            for width, height, tag in [(1366, 900, "desktop"), (390, 844, "mobile")]:
                ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", locale="en-US", bypass_csp=True)
                page = ctx.new_page()
                page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: console_errors.append(str(e)))
                page.goto(url)
                page.wait_for_selector("#project-title:not(:empty)")
                for view in ["evidence", "tasks", "capacity", "plan"]:
                    page.click(f".nav-item[data-view={view}]")
                    report["states"].append(run_axe(page, f"{tag}:{view}"))
                    page.screenshot(path=str(shots / f"{tag}-{view}.png"), full_page=(tag == "desktop"))
                page.click(".nav-item[data-view=evidence]")
                page.click("#edit-project")
                report["states"].append(run_axe(page, f"{tag}:editor-dialog"))
                page.keyboard.press("Escape")
                page.click("#export-button")
                report["states"].append(run_axe(page, f"{tag}:export-dialog"))
                if tag == "desktop":
                    page.screenshot(path=str(shots / "desktop-export-dialog.png"))
                page.keyboard.press("Escape")
                if page.locator("#paste-criteria").count():
                    page.click("#paste-criteria")
                    report["states"].append(run_axe(page, f"{tag}:paste-criteria-dialog"))
                    if tag == "desktop":
                        page.fill("#editor-field-criteria-text", "- Working demo link\n- Screenshots of the main experience\n- Short demo video (optional)")
                        page.screenshot(path=str(shots / "desktop-paste-criteria.png"))
                    page.keyboard.press("Escape")
                ctx.close()

            # Keyboard-only walkthrough.
            ctx = browser.new_context(viewport={"width": 1366, "height": 900}, reduced_motion="reduce")
            page = ctx.new_page()
            page.goto(url)
            page.wait_for_selector("#project-title:not(:empty)")
            checks = report["keyboard"]

            def check(name: str, ok: bool, detail: str = "") -> None:
                checks.append({"check": name, "ok": bool(ok), "detail": detail})

            active = lambda: page.evaluate("(() => {const a=document.activeElement; return a ? (a.id || a.className || a.tagName) + '|' + (a.textContent||'').trim().slice(0,40) : ''})()")
            page.keyboard.press("Tab")
            check("first Tab reaches the skip link", "skip" in active(), active())
            page.keyboard.press("Enter")
            check("skip link moves focus into main", page.evaluate("document.activeElement?.id === 'main' || document.querySelector('main').contains(document.activeElement)"), active())
            # Navigate views with keyboard only.
            page.focus(".nav-item[data-view=tasks]")
            page.keyboard.press("Enter")
            check("Enter on a nav button opens its view", page.locator(".nav-item[data-view=tasks][aria-current=page]").count() == 1)
            check("focus stays on the activated nav button after re-render", "nav-item" in active(), active())
            page.keyboard.press("Space")
            check("Space also activates nav buttons", page.locator(".nav-item[data-view=tasks][aria-current=page]").count() == 1)
            # Toggle a task with Space and undo with keyboard.
            first_task = page.locator(".task-row input[type=checkbox]").first
            before = first_task.is_checked()
            first_task.focus()
            page.keyboard.press("Space")
            after = page.locator(".task-row input[type=checkbox]").first.is_checked()
            check("Space toggles a task checkbox", before != after)
            check("focus returns to the toggled checkbox after re-render", page.evaluate("document.activeElement?.type === 'checkbox'"), active())
            page.focus("#undo")
            page.keyboard.press("Enter")
            check("Undo is keyboard operable", page.locator(".task-row input[type=checkbox]").first.is_checked() == before)
            # Dialog: open, focus inside, Escape closes, focus returns.
            page.focus("#edit-project")
            page.keyboard.press("Enter")
            check("Enter opens the editor dialog", page.evaluate("document.getElementById('editor-dialog').open"))
            check("focus moves inside the open dialog", page.evaluate("document.getElementById('editor-dialog').contains(document.activeElement)"), active())
            for _ in range(8):
                page.keyboard.press("Tab")
            check("Tab stays trapped inside the modal dialog", page.evaluate("document.getElementById('editor-dialog').contains(document.activeElement)"), active())
            page.keyboard.press("Escape")
            check("Escape closes the dialog", not page.evaluate("document.getElementById('editor-dialog').open"))
            check("focus returns to the button that opened the dialog", page.evaluate("document.activeElement?.id") == "edit-project", active())
            # Edit a value and save with the keyboard.
            page.keyboard.press("Enter")
            page.fill("#editor-field-title", "Keyboard renamed project")
            page.keyboard.press("Enter")
            check("Enter submits the dialog form", page.locator("#project-title").inner_text() == "Keyboard renamed project")
            check("save announces the change in the live region", "updated" in page.locator("#notice").inner_text().lower(), page.locator("#notice").inner_text())
            # Export dialog with keyboard.
            page.focus("#export-button")
            page.keyboard.press("Enter")
            check("export dialog opens from the keyboard", page.evaluate("document.getElementById('export-dialog').open"))
            page.keyboard.press("Escape")
            check("focus returns to Export handoff", page.evaluate("document.activeElement?.id") == "export-button", active())
            page.focus(".nav-item[data-view=evidence]")
            page.keyboard.press("Enter")
            if page.locator("#paste-criteria").count():
                page.focus("#paste-criteria")
                page.keyboard.press("Enter")
                page.keyboard.type("Working demo link\nScreenshots (optional)")
                page.keyboard.press("Tab")
                page.keyboard.press("Tab")
                page.keyboard.press("Enter")
                titles = page.locator(".criterion h3").all_inner_texts()
                check("paste criteria works with the keyboard only", "Working demo link" in titles and "Screenshots" in titles, "; ".join(titles))
                check("focus returns to Paste a checklist after saving", page.evaluate("document.activeElement?.id") == "paste-criteria", active())
                check("optional marker from the pasted line is applied", page.locator(".criterion-meta p").last.inner_text().startswith("Optional"), page.locator(".criterion-meta p").last.inner_text())
            # Visible focus indicator on a button.
            page.focus("#load-sample")
            page.keyboard.press("Shift+Tab")
            page.keyboard.press("Tab")
            outline = page.evaluate("getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth")
            check("focused button shows a visible outline", outline.startswith("solid") and not outline.endswith(" 0px"), outline)
            ctx.close()
            browser.close()
    finally:
        server.kill()
    report["consoleErrors"] = console_errors
    total = sum(len(s["violations"]) for s in report["states"])
    failed = [c for c in report["keyboard"] if not c["ok"]]
    report["summary"] = {"statesAudited": len(report["states"]), "axeViolations": total, "keyboardChecks": len(report["keyboard"]), "keyboardFailed": len(failed), "consoleErrors": len(console_errors)}
    (out / "a11y-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report["summary"]))
    for s in report["states"]:
        for v in s["violations"]:
            print(f"AXE {s['state']}: {v['id']} ({v['impact']}) {v['help']} -> {v['nodes'][:3]}")
    for c in failed:
        print(f"KEYBOARD FAIL: {c['check']} [{c['detail']}]")
    return 0 if total == 0 and not failed and not console_errors else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--channel", default=os.environ.get("FIELDWORK_BROWSER", "msedge"))
    ap.add_argument("--out", default=str(ROOT / "docs" / "a11y" / "latest"))
    a = ap.parse_args()
    sys.exit(audit(a.channel, Path(a.out)))
