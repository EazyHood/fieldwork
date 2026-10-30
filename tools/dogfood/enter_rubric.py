"""Measure how many UI actions it takes to enter a real rubric into Fieldwork.

The rubric is examples/launchpad-hacks-2026-requirements.txt: the ten submission
requirements of LaunchPad Hacks 2026 (the hackathon this project is entered in),
paraphrased from https://launchpad-hacks.devpost.com/ and /rules on 2026-10-29.

Modes:
  one-by-one  "+ Add criterion" -> type title -> toggle optional -> Save, per line
              (the only path available up to commit b4b80f3)
  paste       "Paste a checklist" -> paste the whole list -> Save

An "action" is one click, one field fill/paste or one key press a person would do.
Typing a title counts as one fill; in one-by-one mode each title must also be copied
from the source separately, which is counted as one extra action per line.

Usage: python tools/dogfood/enter_rubric.py one-by-one|paste [--channel msedge]
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "a11y"))
from audit import free_port, start_server  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "examples" / "launchpad-hacks-2026-requirements.txt"


def lines() -> list[tuple[str, bool]]:
    out = []
    for raw in SOURCE.read_text(encoding="utf-8").splitlines():
        t = re.sub(r"^\s*[-*]\s*", "", raw).strip()
        if not t:
            continue
        optional = bool(re.search(r"\(optional\)\s*$", t, re.I))
        out.append((re.sub(r"\s*\(optional\)\s*$", "", t, flags=re.I), not optional))
    return out


def main(mode: str, channel: str = "msedge") -> dict:
    port = free_port()
    server = start_server(port)
    actions = {"clicks": 0, "fills": 0, "copies": 0, "dialogs": 0}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel=channel, headless=True)
            page = browser.new_page(viewport={"width": 1366, "height": 900})
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#project-title:not(:empty)")
            page.click("#new-project"); actions["clicks"] += 1
            wanted = lines()
            if mode == "one-by-one":
                for title, required in wanted:
                    page.click("#add-criterion" if page.locator("#add-criterion").count() else ".view-heading button.secondary"); actions["clicks"] += 1; actions["dialogs"] += 1
                    actions["copies"] += 1
                    page.fill("#editor-field-title", title); actions["fills"] += 1
                    if not required:
                        page.uncheck("#editor-field-required"); actions["clicks"] += 1
                    page.click("#editor-dialog button[type=submit]"); actions["clicks"] += 1
                # The blank project starts with a placeholder criterion that must be removed by hand.
                page.locator("article.criterion").first.get_by_role("button", name="Remove").click(); actions["clicks"] += 1
            elif mode == "paste":
                page.click("#paste-criteria"); actions["clicks"] += 1; actions["dialogs"] += 1
                actions["copies"] += 1
                page.fill("#editor-field-criteria-text", SOURCE.read_text(encoding="utf-8")); actions["fills"] += 1
                page.click("#editor-dialog button[type=submit]"); actions["clicks"] += 1
            else:
                raise SystemExit("mode must be one-by-one or paste")
            titles = page.locator(".criterion h3").all_inner_texts()
            metas = page.locator(".criterion-meta p").all_inner_texts()
            browser.close()
    finally:
        server.kill()
    expected = [t for t, _ in wanted]
    required_ok = [m.startswith("Required") for m in metas] == [r for _, r in wanted]
    result = {
        "mode": mode,
        "criteriaEntered": len(titles),
        "matchesSource": titles == expected and required_ok,
        "actions": actions,
        "totalActions": sum(v for k, v in actions.items() if k != "dialogs"),
    }
    print(json.dumps(result))
    return result


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "one-by-one"
    channel = sys.argv[sys.argv.index("--channel") + 1] if "--channel" in sys.argv else "msedge"
    r = main(mode, channel)
    sys.exit(0 if r["matchesSource"] else 1)
