"""Build the real LaunchPad Hacks 2026 workspace through the Fieldwork UI and export it.

Everything is entered by clicking through the app (no JSON is written by hand):
title, deadline, the pasted requirement list, evidence that exists today, the
remaining tasks, then JSON + Markdown exports and screenshots.

Review flags are set only for evidence that Claude Code opened on 2026-10-29.
Task durations are Claude Code's estimates. No capacity is entered: EazyHood has
not declared his available time, so the plan honestly shows that work as unscheduled.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "a11y"))
from audit import free_port, start_server  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
REQ = ROOT / "examples" / "launchpad-hacks-2026-requirements.txt"
OUT = ROOT / "examples"
SHOTS = ROOT / "docs" / "screenshots"

EVIDENCE = [
    (0, "Devpost project page", "https://devpost.com/software/fieldwork-ba0fn7", "Checked by Claude Code on 2026-10-29: name, pitch and 'Created by Eazy Hood' are shown.", True),
    (1, "Devpost story sections", "https://devpost.com/software/fieldwork-ba0fn7", "Read on 2026-10-29: problem, solution, technologies and challenges are there; intended users are not named and there is no 'What I learned' section yet.", False),
    (2, "Public demo", "https://fieldwork-eazyhood.chicridge11.chatgpt.site/", "HTTP 200 on 2026-10-29. Setup steps are in the README.", True),
    (3, "New captures", "docs/screenshots/", "Real headless captures from 2026-10-29. Not uploaded to the Devpost gallery yet.", False),
    (4, "Walkthrough video", "https://youtu.be/1QTEH5Anfo8", "Public per the 2026-10-21 receipt. Not reopened today. It shows the Oct 16 version, without Paste a checklist.", False),
    (5, "GitHub repository", "https://github.com/EazyHood/fieldwork", "Prepared locally; returns 404 until it is published.", False),
    (6, "README credits", "README.md#credits", "Codex and Claude Code credited in the README. Devpost still credits only Codex.", False),
    (7, "README build log", "README.md#built-during-oct-16--nov-20-2026", "Commit dates listed. Not on the Devpost page yet.", False),
    (8, "Devpost 'Challenges and limits'", "https://devpost.com/software/fieldwork-ba0fn7", "Read on 2026-10-29: limits stated, no user testing claimed.", True),
]
TASKS = [
    ("Create EazyHood/fieldwork and push (PUBLICAR.md, step 1)", 5, 15),
    ("Turn on GitHub Pages and open the mirror (PUBLICAR.md, step 2)", 9, 10),
    ("Paste the new Devpost story and add the repo and mirror links", 1, 20),
    ("Upload three captures from docs/screenshots to Devpost", 3, 10),
    ("Re-open every judging link on Nov 21", 9, 10),
]


def main(channel: str = "msedge") -> None:
    SHOTS.mkdir(parents=True, exist_ok=True)
    port = free_port()
    server = start_server(port)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel=channel, headless=True)
            ctx = browser.new_context(viewport={"width": 1366, "height": 900}, accept_downloads=True, reduced_motion="reduce")
            page = ctx.new_page()
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#project-title:not(:empty)")
            page.click("#new-project")
            page.click("#edit-project")
            page.fill("#editor-field-title", "Fieldwork - LaunchPad Hacks 2026 entry")
            page.fill("#editor-field-deadline", "2026-11-20")
            page.click("#editor-dialog button[type=submit]")
            page.click(".nav-item[data-view=capacity]")
            page.get_by_role("button", name="Edit name").first.click()
            page.fill("#editor-field-name", "EazyHood")
            page.click("#editor-dialog button[type=submit]")
            page.click(".nav-item[data-view=evidence]")
            page.click("#paste-criteria")
            page.fill("#editor-field-criteria-text", REQ.read_text(encoding="utf-8"))
            page.screenshot(path=str(SHOTS / "real-1-paste-checklist.png"))
            page.click("#editor-dialog button[type=submit]")
            for index, title, location, note, verified in EVIDENCE:
                page.locator("article.criterion").nth(index).get_by_role("button", name="+ Record evidence").click()
                page.fill("#editor-field-title", title)
                page.fill("#editor-field-location", location)
                page.fill("#editor-field-note", note)
                if verified:
                    page.check("#editor-field-verified")
                page.click("#editor-dialog button[type=submit]")
            criteria = page.locator(".criterion h3").all_inner_texts()
            page.click(".nav-item[data-view=tasks]")
            for title, criterion_index, minutes in TASKS:
                page.click("#add-task")
                page.fill("#editor-field-title", title)
                page.select_option("#editor-field-criterion", label=criteria[criterion_index])
                page.fill("#editor-field-minutes", str(minutes))
                page.click("#editor-dialog button[type=submit]")
            page.click(".nav-item[data-view=evidence]")
            page.screenshot(path=str(SHOTS / "real-2-evidence.png"), full_page=True)
            page.click(".nav-item[data-view=plan]")
            page.screenshot(path=str(SHOTS / "real-3-plan.png"), full_page=True)
            page.click("#export-button")
            with page.expect_download() as d:
                page.click("#export-json")
            d.value.save_as(str(OUT / "launchpad-hacks-2026.fieldwork.json"))
            with page.expect_download() as d:
                page.click("#export-markdown")
            d.value.save_as(str(OUT / "launchpad-hacks-2026-handoff.md"))
            page.keyboard.press("Escape")
            summary = page.locator(".readiness").inner_text().replace("\n", " | ")
            print("readiness:", summary)
            print("plan:", page.locator(".plan-alert").inner_text().replace("\n", " | "))
            browser.close()
    finally:
        server.kill()


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--channel") + 1] if "--channel" in sys.argv else "msedge")
