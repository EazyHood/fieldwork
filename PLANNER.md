# Fieldwork planning core

Dependency-free ES module for modern browsers and Node 22+. Run `node --test planner.test.mjs`. There is no network access, persistence, external integration, invitation sending, or automatic evidence evaluation in this module.

## Input and API

The input is a portable JSON object:

```json
{
  "project": {"id":"8ed03fe7-6093-4b73-a2e2-4033e0bf3614","title":"Project title","deadline":"2026-10-18"},
  "members": [{"id":"ana","name":"Ana"}],
  "capacity": [{"memberId":"ana","date":"2026-10-16","minutes":60}],
  "criteria": [{"id":"demo","title":"Working demo","required":true}],
  "tasks": [{"id":"build","title":"Build the flow","criterionId":"demo","ownerId":"ana","minutes":90,"status":"todo"}],
  "evidence": [{"id":"capture","criterionId":"demo","title":"Demo recording","location":"demo.webm","verified":false,"note":"Review the final recording."}]
}
```

- `validateProject(input)` returns a deeply frozen, detached snapshot or throws an error with the offending field path. Unknown properties, duplicate IDs, unknown references, malformed text and non-JSON accessors are rejected. Evidence `note` may be omitted and defaults to an empty string.
- `planProject(input, {today})` returns `{project,today,allocations,unscheduled,coverage,missing,unchecked,summary,memberCapacity}`. `today` is an optional real calendar date. Its default is the runtime's local date; pass it explicitly for portable, reproducible planning.
- `buildHandoffMarkdown(input, {today})` returns escaped Markdown containing criterion/evidence status, task completion counts, workload and capacity deficits. Locations are escaped text, not executable links. It explicitly distinguishes the team's verification flags from independent evaluation.
- `buildCalendarICS(input, {today,generatedAt})` returns RFC 5545-style iCalendar text. `generatedAt` is an optional UTC ISO timestamp and defaults to the actual export time. Supply it along with `today` for byte-for-byte reproducible exports.
- `validateDate(value, path?)` validates actual dates in YYYY-MM-DD format, from 1900 through 9998 inclusive.

`allocations` contains `{taskId,memberId,date,minutes}`. `unscheduled` contains `{taskId,minutes}`. Task minutes may be split over days but never reassigned to another member. `coverage` entries contain `{criterionId,title,required,status,evidenceCount,verifiedCount,evidenceIds,tasksDone,tasksTotal}`. `missing` and `unchecked` are criterion ID lists, including optional criteria. `summary` separately counts required criteria so optional gaps are not confused with mandatory ones.

Create `project.id` once with `crypto.randomUUID()` when starting a distinct project, and preserve it when editing or importing/exporting that project. It is a required lowercase UUID v4. New projects must receive new IDs even when their titles and deadlines match. The sample should also generate a fresh ID when loaded as a new workspace.

## Rules and limits

Tasks in input order have priority. Capacity is considered in date order, only on/after `today` and on/before the inclusive deadline. The scheduler consumes only the task owner's declared daily capacity. A teammate's spare time cannot mask the owner's deficit. `done` tasks consume no future capacity. This is a deterministic feasibility plan based on estimates, not an optimizer or a prediction of actual productivity. There are no dependencies, working-hour assumptions, holidays or automatic weekend exclusions: a date is usable only when capacity has been entered.

Evidence status is independent of task completion. No evidence means `missing`; evidence with no verified flag means `unchecked`; at least one item the team marked verified means `covered`. This is a record of team declarations. The code does not open a file, check access, assess quality, establish authenticity, or infer rubric satisfaction. Completing tasks does not create verified evidence.

Up to 50 members, 5,000 daily capacity entries, 200 criteria, 2,000 tasks and 2,000 evidence entries. Capacity is an integer from 0 to 1,440 minutes per person/date; duplicate person/date entries are rejected. Task duration is 1–10,080 minutes. IDs use 1–64 ASCII letters, digits, underscores or hyphens. Titles and notes are bounded. Real calendar dates, leap days and bounds are checked; invalid dates cannot silently roll into another month. Known capacity outside the planning window remains in portable data but is ignored by scheduling.

## Calendar export

One all-day `VEVENT` per member/day aggregates that day's allocated tasks and minutes. `DTSTART` and exclusive next-day `DTEND` use `VALUE=DATE`; no clock times, `ATTENDEE`, `ORGANIZER` or invitation method are created. `TRANSP:TRANSPARENT` prevents the workload reminder from claiming the entire day as busy. Text escapes backslashes, commas, semicolons and newlines. Lines fold at 75 UTF-8 bytes without splitting a Unicode code point. Re-import behavior depends on the calendar application; review imports before duplication. UIDs derive deterministically from the persistent project UUID, member ID and day. Renaming a project or changing its deadline preserves the identity of events on unchanged dates. Distinct projects receive different event IDs even when their names match.

Specification reference: [IETF RFC 5545](https://www.rfc-editor.org/rfc/rfc5545) sections 3.1 (line folding), 3.3.11 (TEXT), and 3.6.1 (VEVENT). Export creates a file only; it does not send invitations or update any connected calendar.

## Pasted checklists

`parseCriteriaList(text, existingTitles)` turns pasted text into `{ criteria: [{ title, required }], skipped: [title] }`. One criterion per line; leading bullets (`-`, `*`, `+`, `•`, `·`, dashes), numbering (`1.`, `2)`, `a)`) and Markdown boxes (`[ ]`, `[x]`) are removed. A trailing `(optional)` sets `required: false`. Blank lines are ignored; titles that repeat within the paste or match `existingTitles` (case- and whitespace-insensitive) are returned in `skipped`. A line longer than 300 characters or containing control characters throws an error naming its line number. The interface adds the parsed criteria with new IDs through the normal validation and Undo path, and replaces the blank project's untouched starter criterion.
