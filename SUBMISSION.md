# Fieldwork — draft submission copy

**Event:** LaunchPad Hacks  
**Author:** EazyHood — Universidad del Magdalena (UMagdalena)  
**Build date:** October 16, 2026  
**Status:** Local project and draft copy. This document does not confirm a Devpost submission.

## Tagline

Plan the work, prove each criterion, and see what will not fit before the deadline.

## Inspiration

A submission checklist can look complete while its proof is missing. A finished demo task may still lack a recording, an accessible artifact or a reviewed README. Teams also need to know whether the remaining work fits the people who actually own it. Fieldwork keeps those two questions visible in one project.

## What it does

Fieldwork connects rubric criteria to evidence and separately tracks the tasks needed to prepare a submission. Each evidence item has a location and an explicit team-reported verification state. Each pending task has an owner and a duration estimate. A deterministic planner distributes the work across that person's available dates and minutes through the deadline and reports any unscheduled remainder.

The project can be carried as a JSON file. A Markdown handoff gathers evidence, workload and remaining gaps. An iCalendar download creates date-only workload reminders for import into the user's calendar; it sends no invitations and invents no appointment hours.

## How it was built

The implementation uses browser JavaScript modules, plain HTML and CSS, and a small Node.js static server. The planner and exporters use no external dependencies. The local server has a fixed file allowlist, no project-data endpoints, and a browser policy that blocks network connections.

The planning contract is portable JSON. Validation rejects invalid dates, unknown references, duplicate IDs and duplicate person/date capacity. Scheduling preserves task priority, respects ownership and capacity, splits tasks across dates and exposes deficits. Calendar text is escaped and folded for iCalendar compatibility.

## What makes it useful

The main decision is concrete: which criterion lacks checked proof, and which owner's remaining work does not fit? Marking a task done changes work accounting without manufacturing evidence. Conversely, an evidence item marked verified records that declaration without pretending that all related tasks are done. The synthetic example makes both situations visible.

## Challenges and limits

Task completion, evidence verification and an actual contest submission are different events. Fieldwork preserves that distinction. It does not inspect files, test link access, evaluate rubric quality or determine eligibility. Durations are estimates; the planner has no task dependencies or productivity model. Deadlines are calendar dates, so users must check the contest's exact closing hour separately.

All included names, tasks, schedules and evidence artifacts are synthetic demonstration data. No participant testing, adoption figures, time savings or competition results are claimed.

## Testing

The automated suites check owner-specific capacity, splitting work across dates, overbooking prevention, deficits, done-versus-evidence behavior, reproducibility, leap days and malformed inputs. They also check calendar escaping and date-only events, plus the local server's file allowlist, accepted methods and browser policy. Run `npm test` against the exact submitted version and preserve its output with the final evidence package.

## AI assistance disclosure

OpenAI Codex assisted with implementation, documentation and automated testing under EazyHood's direction. AI assistance is part of the development process. This project does not claim independently conducted user research or human-only authorship.

## Next steps

Evaluate the workflow with real teams, measure whether the evidence/capacity distinction helps their decisions, and use that feedback before adding task dependencies or shared editing. These are proposed next steps, not completed work.

## Submission fields still requiring final artifacts

- Source repository URL: add the actual public repository for the submitted version.
- Demo or downloadable build: attach or link the final accessible artifact.
- Screenshot: attach a real screenshot of that version.
- Optional video: follow `DEMO.md` if recording a 2–3 minute walkthrough.

Reviewed event summary: useful working technology; source where possible; demo/downloadable build; screenshot; optional 2–3 minute video; innovation, usefulness, implementation and presentation rated 1–5. Stated deadline: November 20, 2026. Recheck the [official event](https://launchpad-hacks.devpost.com/) and [rules](https://launchpad-hacks.devpost.com/rules) before the final submission.
