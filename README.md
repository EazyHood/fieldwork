# Fieldwork

Fieldwork helps a small team turn a submission rubric into evidence and a feasible daily workload. A task marked done does not make its criterion ready: the evidence has its own location and verification state. Pending work is allocated to each owner's available minutes before the deadline, and any remaining deficit stays visible.

Built on October 16, 2026, for the LaunchPad Hacks submission workflow. Author: **EazyHood — Universidad del Magdalena (UMagdalena)**. Development used **OpenAI Codex assistance**. The included example is synthetic; no user study, adoption, prize or measured productivity outcome is claimed.

## Public app and source

[Open Fieldwork](https://fieldwork-eazyhood.chicridge11.chatgpt.site/) or [download the source and local build](https://fieldwork-eazyhood.chicridge11.chatgpt.site/source.zip). The page, browser modules and source ZIP were accessible through anonymous HTTP requests on October 16, 2026. The public Worker serves the same application locally in the browser, without a project-data API or account.

A **2:42** walkthrough of the actual app has been recorded and edited with synthetic narration and captions. It shows the fictional example, the capacity change, and exporting/importing the workspace. The reviewed final MP4 is still local; no public video URL or completed Devpost submission is claimed yet.

## Run locally

Requires Node.js 22 or newer. No dependencies, account, API key or external service are needed.

```sh
npm start
```

Open [Fieldwork on localhost](http://127.0.0.1:4174). Stop the server with Ctrl+C. The equivalent command is `node server.mjs`.

```sh
npm test
```

The dependency-free test suite exercises planning, date validation, evidence accounting, calendar escaping, the local static server and the public Worker/source package. The equivalent command is `node --test *.test.mjs`.

The current suite passed **25/25 tests**. The recorded browser walkthrough and anonymous HTTP access checks are separate evidence; automated tests alone do not establish usability or real-world productivity gains.

## Use

1. Start with the synthetic example or enter a project title and deadline.
2. Add members and each person's available minutes on individual dates.
3. Record rubric criteria, task owners, estimates and task status.
4. Record each criterion's evidence location and explicitly mark it verified after reviewing the actual artifact. Fieldwork records that declaration; it does not open or evaluate the evidence.
5. Review scheduled work, missing or unchecked evidence, and the minutes that do not fit.
6. Export the portable project JSON, a Markdown handoff or a calendar file. Import a saved JSON manually to resume or move between computers.

The deadline is a **calendar date**; capacity on that date is included. Fieldwork does not model the exact time or timezone of a contest's closing hour. Check the event's official deadline and leave a buffer.

## Data and exports

The static server serves a fixed set of local application files. It has no API, upload or save endpoint and writes no project data. Browser policy blocks network connections. JSON import/export, handoff and calendar downloads happen locally in the browser. Treat exported files as documents that may contain private names, links and plans; share them deliberately.

Do not rely on a tab as your only copy. Use **Export JSON** to save a durable backup before closing, clearing browser data or moving devices. Sharing a JSON file is a manual handoff, not synchronized collaboration. Each project keeps a persistent UUID in that file; editing its name does not make it a new project or reset its calendar identity.

For a reproducible synthetic walkthrough, import `example.fieldwork.json` and set the planning date to October 16, 2026. It starts with a 30-minute capacity deficit and an analysis task marked done without evidence. `example-handoff.md` and `example-workload.ics` are matching example exports. All names, review flags and locations are illustrative; referenced files are not attached. The calendar's export timestamp is fixed fixture metadata, not a scheduled appointment. The UI accepts JSON imports up to 32 MB.

The Markdown handoff lists criteria, evidence states, daily workloads and unscheduled minutes. It makes no claim that evidence was independently evaluated or that a submission was accepted. JSON, Markdown and calendar exports include evidence references, not the referenced files.

The `.ics` calendar contains one all-day workload reminder per person/date. Each reminder lists its allocated tasks and minutes, uses a transparent calendar status and has no invented start time or invitees. Downloading the file does not send invitations or modify a calendar. Review your calendar application's import behavior to avoid duplicate reminders.

## Scheduling rules

- Only pending tasks consume future capacity; tasks marked done do not.
- Tasks follow the order entered and can be divided across available dates.
- A task uses only its owner's capacity. Another member's free time cannot conceal that owner's shortfall.
- The planning date and deadline bound the schedule inclusively. Past and later capacity entries are retained in data but excluded from allocations.
- Each person/date has one capacity entry. Minutes are integers; invalid dates, unknown owners and duplicate IDs are rejected.
- Evidence marked verified can cover a criterion even when related tasks remain pending. Task progress and evidence are deliberately separate records.

This is a feasibility aid based on estimates. It does not optimize dependencies, predict productivity, establish evidence quality or guarantee contest eligibility.

## Source map

`planner.mjs` contains validation, scheduling and text exports. `PLANNER.md` documents its portable contract. `app.mjs`, `index.html` and `styles.css` implement the interface. `sample.mjs` contains the synthetic starting data. `server.mjs` serves only those application files on `127.0.0.1:4174` with a restrictive content security policy. Test files cover the core and server independently.

`site-worker.mjs` serves the published application and source download. `build-site.mjs` embeds the allowed files into one Worker while preserving the existing Sites project identity. See `HOSTING.md` for the build process and its limits.

## LaunchPad submission preparation

The reviewed event checklist calls for useful working technology, a demo or downloadable build, at least one screenshot, and source where possible. A 2–3 minute video is optional. The supplied judging summary rates innovation, usefulness, implementation and presentation from 1 to 5. The stated deadline is **November 20, 2026**; verify the exact displayed closing time on [LaunchPad Hacks](https://launchpad-hacks.devpost.com/) before submitting. `SUBMISSION.md` is draft submission copy and `DEMO.md` is the recording guide. Publishing the app and producing the local video do not establish a completed Devpost submission.

Licensed under MIT; see `LICENSE`.
