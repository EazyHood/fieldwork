# Devpost story (LaunchPad Hacks 2026)

Text for https://devpost.com/software/fieldwork-ba0fn7 . Updated 2026-10-29 (sceptic review 2026-10-29: dogfooding disclosed as scripted; no step count presented as time). Every number below comes from a file in this repository.

---

**Tagline:** Plan the work, prove each criterion, and see what will not fit before the deadline.

## Inspiration

A submission checklist can look complete while its proof is missing. A finished demo task may still lack a link that opens, a screenshot or a README a judge can follow. And "we have time" is often true for the team but false for the one person who owns the remaining work.

## Who it is for

Students handing in a course project or a hackathon entry, alone or in a small team, in the last days before a deadline. I'm an agronomy student finishing my degree in December 2026 and I enter hackathons while studying. The first real project I planned with Fieldwork is this entry.

## What it does

Fieldwork keeps two questions apart:

1. **Which required criterion has no reviewed evidence?** Each criterion gets evidence items with a location and an explicit "reviewed by our team" flag. Marking a task done never creates evidence.
2. **Does the remaining work fit the people who own it?** Each pending task has an owner and an estimate. A deterministic planner fills that owner's declared minutes up to the deadline and lists the work that does not fit.

You can paste a whole rubric at once, record evidence, plan the work, and export a JSON workspace, a Markdown handoff or an all-day `.ics` workload calendar. Everything runs in the browser: no account, no API key, no server-side data.

## Using it on this entry (new since the first submission)

On Oct 29 I put the 10 LaunchPad Hacks submission requirements into a new Fieldwork project. So the steps could be counted the same way twice, the entry was replayed through the real interface by a Playwright script in the repo (`tools/dogfood/`).

- **The problem I hit:** the only way in was one dialog per criterion, 43 interface steps for 10 lines, plus deleting the starter criterion by hand.
- **The change:** **Paste a checklist**. Paste the list as it comes from a syllabus or contest page; bullets, numbers and `[ ]` boxes are stripped, `(optional)` marks optional lines, duplicates are skipped and an untouched starter criterion is replaced.
- **After:** the same list takes 1 dialog and 5 steps. This is a count of interface steps for one list, measured by a script in the repo, not a timed user study.

The workspace also told me the truth about my own entry: 3 of 9 required criteria had reviewed evidence, this story did not name its users or say what I learned, the source was not on GitHub yet, and 65 minutes of remaining work had no time declared. This update fixes the story and the source link; the rest is on my task list in Fieldwork.

## How I built it

Plain HTML, CSS and browser JavaScript modules; no runtime dependencies. The planner validates the portable JSON (dates, references, duplicate IDs, limits), schedules tasks in priority order against each owner's capacity, splits them across days and reports deficits. Exports escape and fold calendar text. A small Node.js server runs it locally; a self-contained Worker serves the public site, and GitHub Pages hosts a mirror. Both block all network connections from the page through a Content Security Policy.

## Testing and accessibility

- **27/27 automated tests:** owner-specific capacity, splitting, deficits, done-versus-evidence, leap days, malformed input, calendar escaping, the checklist parser, the local server allowlist and the Worker build.
- **axe-core 4.10.2 in headless Edge** on every view and dialog, desktop and mobile. The first run found 2 problems (low contrast on criterion numbers; the skip link did not move focus). After the fixes: 0 violations in 14 states.
- **Keyboard-only walkthrough:** 21/21 checks, including focus trapped in dialogs, Escape closing them, focus returning to the opener, and pasting a checklist without a mouse.

## Challenges

Keeping "done", "proved" and "submitted" as three different things. It is tempting to tick evidence when a task is ticked. Fieldwork refuses to: a changed criterion even clears its evidence review flags.

## What I learned

- Most of the steps went into typing the rubric in, not into planning. One paste box cut them from 43 to 5.
- Using the tool on my own entry found gaps in my own Devpost story that I had missed.
- Automated tests did not catch the contrast and focus problems. axe and a keyboard pass did.
- Being honest about the numbers is easier when they come from a script that anyone can rerun.

## Limits

- Evidence flags are declarations. Fieldwork never opens files, tests links, grades quality or decides eligibility.
- No task dependencies and no productivity model; deadlines are dates, not times.
- Nothing is saved automatically; export before closing the tab. No live collaboration.
- The only real use so far is on my own entry, with an AI assistant scripting the steps. No other users, adoption or time savings are claimed.
- The video shows the October 16 version, before Paste a checklist and the accessibility fixes.

## Built during the event

LaunchPad Hacks opened on Oct 16, 2026. The first version (planner, interface, exports, tests, public build) was built and committed on Oct 16 (3 commits, 15:39–16:17 UTC−5). The Devpost entry and video followed on Oct 21. On Oct 29 I added the accessibility fixes, Paste a checklist, the real-use workspace, screenshots, the GitHub repository and the Pages mirror. The README has the dated commit list.

## AI assistance and credits

OpenAI Codex assisted with the implementation, documentation and tests of the Oct 16 version under my direction. Claude Code (Anthropic) did the Oct 29 accessibility audit and fixes, the Paste a checklist feature, the measurement scripts and the repository documentation. axe-core and Playwright are used only for the development audit. No third-party images, fonts or datasets; sample names are fictional.

## What's next

Ask two classmates to plan a real end-of-semester delivery with it and change one thing based on what they hit. That has not happened yet.

## Try it

- Latest app (GitHub Pages, includes Paste a checklist): https://eazyhood.github.io/fieldwork/ — press **Load sample**, then **Delivery plan**.
- Original link (ChatGPT Sites, Oct 16 build): https://fieldwork-eazyhood.chicridge11.chatgpt.site/
- Source: https://github.com/EazyHood/fieldwork
- Video (Oct 16 version): https://youtu.be/1QTEH5Anfo8

**Built with:** html, css, javascript, node.js, github-pages, axe-core, playwright
