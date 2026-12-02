# Devpost story (LaunchPad Hacks 2026)

Text for https://devpost.com/software/fieldwork-ba0fn7 . Updated 2026-12-02 after every number and link was checked again against this repository and the live sites (earlier sceptic review: 2026-10-29). Every number below comes from a file in this repository.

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

That is the difference from a to-do list: finishing every task still leaves a criterion open until someone reviews its evidence.

You can paste a whole rubric at once, record evidence, plan the work, and export a JSON workspace, a Markdown handoff or an all-day `.ics` workload calendar. Everything runs in the browser: no account, no API key, no server-side data.

## Using it on this entry (added Oct 29)

On Oct 29 the LaunchPad Hacks submission requirements, paraphrased as 10 lines (9 required, 1 optional), went into a new Fieldwork project. Playwright scripts in the repo (`tools/dogfood/`) entered them through the real interface, so the steps could be counted the same way before and after the change.

- **The problem it showed:** the only way in was one dialog per criterion, 43 interface steps for 10 lines, including deleting the starter criterion by hand.
- **The change:** **Paste a checklist**. Paste the list as it comes from a syllabus or contest page; bullets, numbers and `[ ]` boxes are stripped, `(optional)` marks optional lines, duplicates are skipped and an untouched starter criterion is replaced.
- **After:** the same list takes 1 dialog and 5 steps. This is a count of interface steps for one list, measured by a script in the repo, not a timed user study.

The workspace also showed gaps in my own entry on Oct 29: 3 of 9 required criteria had reviewed evidence, this story did not name its users or say what I learned, the source was not on GitHub yet, and none of the 65 minutes of remaining work was scheduled, because no available time had been declared. This version fixes the story and the source link.

## How I built it

Plain HTML, CSS and browser JavaScript modules; no runtime dependencies. The planner validates the portable JSON (dates, references, duplicate IDs, limits), schedules tasks in priority order against each owner's capacity, splits them across days and reports deficits. Exports escape and fold calendar text. A small Node.js server runs it locally; a self-contained Worker serves the original link (still the Oct 16 build), and GitHub Pages hosts the current build. Both public sites set a Content Security Policy with `connect-src 'none'`, which blocks data connections (fetch, XHR, WebSocket) from the page.

## Testing and accessibility

- **27/27 automated tests:** owner-specific capacity, splitting, deficits, done-versus-evidence, leap days, malformed input, calendar escaping, the checklist parser, the local server allowlist and the Worker build.
- **axe-core 4.10.2 in headless Edge** on the four views and three dialog states, desktop and mobile. The first run found 2 contrast violations (criterion numbers, desktop and mobile); the keyboard pass found that the skip link did not move focus. After the fixes: 0 violations in 14 states.
- **Keyboard-only walkthrough:** 21/21 checks, including focus trapped in dialogs, Escape closing them, focus returning to the opener, and pasting a checklist without a mouse.

## Challenges

Keeping "done", "proved" and "submitted" as three different things. It is tempting to tick evidence when a task is ticked. Fieldwork refuses to: a changed criterion even clears its evidence review flags.

## What I learned

- Typing the rubric in took 43 steps before any planning could start. One paste box cut that to 5.
- Using the tool on my own entry found gaps in my own Devpost story that I had missed.
- Automated tests did not catch the contrast and focus problems. axe and a keyboard pass did.
- Being honest about the numbers is easier when they come from a script that anyone can rerun.

## Limits

- Evidence flags are declarations. Fieldwork never opens files, tests links, grades quality or decides eligibility.
- No task dependencies and no productivity model; deadlines are dates, not times.
- Nothing is saved automatically; export before closing the tab. No live collaboration.
- The only real use so far is on my own entry, with an AI assistant scripting the steps. No other users, adoption or time savings are claimed.
- The video shows the Oct 16 version, before Paste a checklist and the accessibility fixes.

## Built during the event

LaunchPad Hacks opened on Oct 16, 2026. The first version (planner, interface, exports, tests, public build) was built and committed on Oct 16 (3 commits, 15:39–16:17, Colombia time, UTC-5). Its two build files (`build-site.mjs`, `site-worker.mjs`) share their base with another project I built that same day. The Devpost entry and video followed on Oct 21. On Oct 29 (Colombia time) I added the accessibility fixes, Paste a checklist, the real-use workspace, screenshots, the GitHub repository and the GitHub Pages site. On Dec 2 this story and the README were checked against the repository and the live sites and corrected; the app code did not change. The README has the dated build log, and `git log` has every commit.

## AI assistance and credits

OpenAI Codex assisted with the implementation, documentation and tests of the Oct 16 version under my direction. Claude Code (Anthropic) did the Oct 29 accessibility audit and fixes, the Paste a checklist feature, the measurement scripts and the repository documentation, and the Dec 2 check of this text. axe-core and Playwright are used only for the development audit. No third-party images, fonts or datasets; sample names are fictional.

## What's next

Ask two classmates to plan a real end-of-semester delivery with it and change one thing based on what they hit. That has not happened yet.

## Which link is which

- [Latest app on GitHub Pages](https://eazyhood.github.io/fieldwork/) (includes Paste a checklist): press **Load sample**, then **Delivery plan**.
- [Original link on ChatGPT Sites](https://fieldwork-eazyhood.chicridge11.chatgpt.site/): my Oct 16 build, without Paste a checklist.
- [Source on GitHub](https://github.com/EazyHood/fieldwork). To run it locally, clone the repository and run `npm start` (Node.js 22 or newer, no dependencies), then open `http://127.0.0.1:4174`.
- [Video](https://youtu.be/1QTEH5Anfo8): the Oct 16 version.

---

**Built with (Devpost field):** html, css, javascript, node.js, github, axe-core, playwright (entered as `github-pages`; Devpost stores that tag as `github`)

**"Try it out" links (Devpost field):** https://eazyhood.github.io/fieldwork/ · https://github.com/EazyHood/fieldwork · https://fieldwork-eazyhood.chicridge11.chatgpt.site/
