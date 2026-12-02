# Fieldwork

**Plan the work, prove each criterion, and see what will not fit before the deadline.**

A submission checklist can look complete while its proof is missing: the demo task is done, but nobody recorded where the demo is or checked that it opens. Fieldwork keeps two questions apart for a student handing in a course project or a hackathon entry:

1. **Which required criterion has no reviewed evidence?** Each criterion gets evidence items with a location and an explicit "reviewed by our team" flag. Marking a task done never creates evidence.
2. **Does the remaining work fit the people who own it?** Each pending task has an owner and an estimate. A deterministic planner fills that person's declared minutes up to the deadline and shows the work that does not fit.

It runs entirely in the browser. No account, no API key, no server-side data.

## Try it

- **Latest app (GitHub Pages):** https://eazyhood.github.io/fieldwork/ (the five static files of `main`, deployed by `.github/workflows/pages.yml` after the tests pass)
- **Original link (ChatGPT Sites):** https://fieldwork-eazyhood.chicridge11.chatgpt.site/ (submitted on Oct 21; serves the Oct 16 build until it is redeployed)
- **Fastest path:** press **Load sample** (fictional "Campus water audit"), then open **Delivery plan**. It shows a task marked done whose criterion still has no evidence, and 30 minutes of Maya's work that does not fit her time.
- **Your own rubric:** press **New project**, then **Paste a checklist** on the Evidence view and paste your syllabus or contest list, one criterion per line.

Run locally (Node.js 22 or newer, no dependencies):

```sh
npm start        # http://127.0.0.1:4174
npm test         # 27 tests: planner, checklist parser, exports, local server, Worker build
```

## Use

1. **New project** → **Edit title & deadline**. The deadline is a calendar date; check the contest's exact closing hour yourself.
2. **Paste a checklist** (or **+ Add criterion** one at a time). Bullets, numbers and `[ ]` boxes are removed; end a line with `(optional)` to mark it optional; lines already in the rubric are skipped. Undo is available.
3. **+ Record evidence** for each criterion: a file path or link and what a reviewer should check. Tick the review box only after opening it.
4. **Tasks**: add the remaining work with an owner and an estimate in minutes. List order is priority.
5. **Capacity**: enter each person's free minutes per day.
6. **Delivery plan**: read the gaps, then **Export handoff** as JSON (to continue later), Markdown (to share) or an all-day `.ics` workload calendar.

## Real use: this project's own LaunchPad Hacks entry

The only real case behind this release is the author's own. On 2026-10-29 the LaunchPad Hacks 2026 submission requirements (10 lines, one optional, paraphrased from the [event page](https://launchpad-hacks.devpost.com/) into [`examples/launchpad-hacks-2026-requirements.txt`](examples/launchpad-hacks-2026-requirements.txt)) were entered into a new Fieldwork project by clicking through the UI with Playwright ([`tools/dogfood/real_workspace.py`](tools/dogfood/real_workspace.py)). The exported workspace and handoff are in [`examples/`](examples/).

What it surfaced:

| | Before (commit `7cc3b31`) | After (`Paste a checklist`) |
|---|---|---|
| Entering the 10 requirements | 10 dialogs, **43 actions** (copy, type, toggle optional, save per line, then delete the starter criterion) | 1 dialog, **5 actions** |
| Starter criterion | had to be removed by hand | replaced automatically when untouched |

Measured with [`tools/dogfood/enter_rubric.py`](tools/dogfood/enter_rubric.py); raw results in [`docs/improvement/`](docs/improvement/). An "action" is one click, one field fill or one copy from the source page. This is a count of interface steps for one person and one list, not a timed user study.

The workspace also showed real gaps in the entry itself: 3 of 9 required criteria had reviewed evidence, the Devpost story did not name its intended users or say what was learned, the source link was not public yet, and 65 minutes of remaining work had no declared time. Those findings drove the repository, the GitHub Pages site and the updated story.

## Accessibility

[`tools/a11y/audit.py`](tools/a11y/audit.py) runs **axe-core 4.10.2** (WCAG 2.0/2.1/2.2 A and AA plus best practices) in headless Microsoft Edge through Playwright on the four views and three dialog states at 1366×900 and 390×844, then a keyboard-only walkthrough.

- **Baseline (2026-10-29, before fixes):** 2 violations (`color-contrast` on the criterion numbers, desktop and mobile) and 1 keyboard failure (the skip link did not move focus into the main region). [Report](docs/a11y/2026-10-29-baseline.json).
- **After fixes:** 0 axe violations in 14 audited states and 21/21 keyboard checks passing, including Tab/Space/Enter on navigation, task checkboxes and Undo, focus trapped in modal dialogs, Escape closing them and focus returning to the button that opened them, and pasting a checklist with the keyboard only. [Report](docs/a11y/latest/a11y-report.json).

```sh
npm --prefix tools/a11y install          # axe-core only, development use
python tools/a11y/audit.py               # needs Python Playwright and Edge (or --channel chrome)
```

axe finds a subset of accessibility problems. No screen-reader session or testing with disabled users has been done.

## Limits

- Evidence flags are the team's own declarations. Fieldwork never opens files, tests links, grades quality or decides eligibility.
- Estimates are estimates: there are no task dependencies and no productivity model. Deadlines are dates, not times.
- Nothing is saved automatically. Export JSON before closing the tab. Sharing a JSON file is a manual handoff, not live collaboration.
- The only real use so far is the author's own entry. No other users, adoption or time savings are claimed.
- The walkthrough video (https://youtu.be/1QTEH5Anfo8) shows the October 16 version, before **Paste a checklist** and the accessibility fixes.

## Built during the event (Oct 16 – Dec 4, 2026)

LaunchPad Hacks opened on October 16, 2026 at 00:00 ET (October 15, 23:00 in Colombia). Submissions were first due on November 20; the organizers later moved the deadline to December 4, so the October 29 files in `examples/` still show the original date. The earliest commit and the earliest source-file timestamp are both from October 16. Times are UTC−5 (Colombia), from `git log`:

| Date | Commits | What |
|---|---|---|
| Oct 16, 15:39–16:17 | 3 | Whole first version: planner, interface, JSON/Markdown/ICS exports, local server, public Worker build, 25 tests, docs. Source files carry Oct 16 timestamps from 12:23 onwards. `build-site.mjs` and `site-worker.mjs` are shared with another project the same author built that day. |
| Oct 21 | — | Devpost entry and public video submitted (no code change). |
| Oct 29, from 20:44 | see `git log` | axe and keyboard audit with two fixes; **Paste a checklist** with 2 new tests; real-use workspace and captures; GitHub Pages workflow; this README. |
| Dec 2 | see `git log` | Devpost story and this README checked against the repository and the live sites and corrected: wording and dates only, no app code change. |

The first three commits were rewritten on Oct 29 only to replace the author email with GitHub's no-reply address and to drop the hosting project identifier; their dates and content are unchanged.

## Credits

- Author and direction: **EazyHood** (agronomy student, Universidad del Magdalena, Colombia).
- **OpenAI Codex** assisted with the implementation, documentation and tests of the October 16 version under EazyHood's direction.
- **Claude Code (Anthropic)** did the October 29 work: accessibility audit and fixes, **Paste a checklist**, the dogfooding scripts, the Pages workflow and this README. It also did the December 2 check of the Devpost story and this README.
- **axe-core** (Deque Systems, MPL-2.0) and **Playwright** (Microsoft, Apache-2.0) are used only by the development audit, never by the app.
- No third-party images, fonts or datasets. All names in the sample are fictional.

## Data and privacy

The local server and the public Worker serve a fixed allowlist of files, accept only GET/HEAD and set a Content Security Policy with `connect-src 'none'`; the GitHub Pages site carries the same policy as a `<meta>` tag. Project data stays in the tab until you export it. Exports contain your text and evidence locations, not the referenced files; review them before sharing.

## Scheduling rules

- Only pending tasks consume capacity, in list order, split across days if needed.
- A task uses only its owner's capacity; someone else's free time never hides an owner's shortfall.
- The planning date and the deadline bound the schedule inclusively; entries outside are kept but ignored.
- One capacity entry per person per day; invalid dates, unknown owners and duplicate IDs are rejected on import.
- Reviewed evidence can cover a criterion while related tasks are still pending, and vice versa.

## Source map

`planner.mjs` (validation, scheduling, exports, checklist parser; contract in `PLANNER.md`) · `app.mjs`, `index.html`, `styles.css` (interface) · `sample.mjs` (fictional sample) · `server.mjs` (local static server) · `site-worker.mjs`, `build-site.mjs` (public Worker build, see `HOSTING.md`) · `*.test.mjs` (tests) · `tools/` (accessibility audit and real-use scripts) · `examples/` (sample and real workspaces).

MIT licensed; see `LICENSE`.
