# Fieldwork validation record

> Dated record from October 16, 2026, kept as written. It lists 19 tests (planner and server); the commits of that day contain 25, counting the 6 Worker build tests, and the current suite has 27 (see the README).

## Final browser verification by the primary agent

The final desktop build was exercised in Edge on October 16, 2026. A synthetic evidence reference was added and marked reviewed; the required-criterion count changed from 1/4 to 2/4. Maya's remaining daily capacity was changed from 60 to 90 minutes; the 30-minute deficit became zero, while other evidence gaps stayed visible. The actual downloaded workspace JSON was imported back through the file picker and restored the evidence and capacity. Editing that evidence's location cleared its review flag. Marking every task done resulted in 4/4 done while the delivery plan still reported missing/unreviewed evidence. Screenshots and the browser-exported synthetic JSON are included in the delivery package. No actual evidence file was evaluated or attached, and no invitations were sent.

Desktop visual inspection completed. Responsive CSS, keyboard focus and reduced-motion handling are implemented; a separate mobile-device visual test was not performed. This is functional verification with fictional data, not a user study.

Date: October 16, 2026. Environment: Windows, Node.js v24.16.0. These are local automated and source-level checks, not a user study or a competition evaluation.

## Executed checks

| Check | Observed result |
|---|---|
| `npm test` | 19 tests passed, 0 failed: 13 planner tests and 6 server tests. Exit 0. |
| `npm run check` | Syntax checks for `app.mjs`, `planner.mjs` and `server.mjs` passed. Exit 0. |
| Runtime schema check of `exampleProject('2026-10-16')` | Passed `validateProject`. Project ID is a valid persistent UUID v4. |
| Runtime schema check of `blankProject('2026-10-16')` | Passed `validateProject`; project ID differs from the example's ID. |
| JSON serialization/parsing of the example | Preserved `project.id` and the complete deterministic plan for the same planning date. |
| Synthetic example behavior | 30 unscheduled minutes. The analysis task is done while its criterion has missing evidence. These are fixture values, not participant outcomes. |
| Markdown and calendar generation after JSON round trip | Both returned the expected output; handoff contains the 30-minute deficit and calendar contains date-only workload events. |
| Source review of application export controls | Three formats: workspace JSON, handoff Markdown and workload ICS. No ZIP export is claimed or implemented in the application. |

## Automated coverage

Planner checks cover owner-specific capacity, splitting tasks across dates, deficits, preserved task order, no overbooking, minute conservation, reproducibility, real dates/leap days, invalid references, duplicate person/date entries, and task completion separate from evidence flags. Empty workspaces remain valid without inventing evidence.

The calendar checks cover date-only starts, exclusive next-day ends, transparent workload reminders, absent invitees/organizers, escaped text and 75-byte UTF-8 line folding. Project UUIDs keep event IDs stable on renaming or deadline changes and separate distinct projects with otherwise identical details.

Server checks cover the static file allowlist, HEAD behavior, content types, browser policy, local Host/Origin checks, rejected write methods/payloads and refused traversal/proxy paths. No project-save endpoint or outbound service integration exists.

## Browser verification still separate

The checks above do not establish that every interactive control works in a real browser. The integrating agent owns that verification and reported observing the rendered sample and adding evidence with its checkbox. Capacity interaction was still pending at that report. This agent did not independently perform browser interaction, visual/mobile review, keyboard navigation checks, dialog focus checks, actual file downloads/imports, or calendar-application import. Update this section only with observed browser results and the tested version.

The UI source creates a fresh UUID for a new/sample project and retains it through edits and validated JSON import/export. This was checked in source and through the runtime schema round trip, not by clicking the browser import dialog.

The UI import limit was raised from 2 MB to 32 MB during integration after source review identified that a schema-valid export could exceed the smaller limit. The current source check confirmed the 32 MB limit. No large-file browser round trip has been performed by this agent.

## Reproducible synthetic exports

`example.fieldwork.json`, `example-handoff.md` and `example-workload.ics` were generated from the validated sample with planning date October 16, 2026, deadline October 21, 2026, and persistent project UUID `1f5609cd-7f38-46bd-9457-76824f75bfb2`. The project title explicitly identifies it as a synthetic example. The plan has three allocations and a 30-minute deficit. Calendar `DTSTAMP` is fixed to October 16, 2026 at 00:00 UTC solely for reproducible fixture metadata; events themselves remain all-day workload entries. These exports contain references and declarations, not real participant artifacts.

## Scope limits

Evidence `verified` flags record team declarations; the app does not inspect artifacts, validate access, grade their contents or confirm submission eligibility. The built-in example includes illustrative names, locations and flags. No participants, testimonials, productivity gains, contest submission, award or payment have been established by these checks.

The Markdown and video files are preparation materials. No recorded video, published repository, packaged ZIP or completed Devpost delivery is proven by this validation record.

## Tested source fingerprints

SHA-256 fingerprints captured after the passing test run:

| File | SHA-256 |
|---|---|
| `planner.mjs` | `9933E25A357821EBCDFA68CB26CB7E94B8D21C26BC002D8FF2A9043F0B63F1A2` |
| `planner.test.mjs` | `76231C211B83CBF6A072664166451DC9E671CD9D254C962FF40C7339A07C4D23` |
| `server.mjs` | `E721C13AA9B3EC61FB7C9E4EBC24CF6F32B41A33B17340D3888CD792943C5FF3` |
| `server.test.mjs` | `55E78DE052383AEC5F70D853CF10D7BD1EB7C4B97A70598A1BB83A4E88DF6D40` |

Changes after this record require checks appropriate to those changes; these fingerprints identify what this record actually tested.
