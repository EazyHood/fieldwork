# Fieldwork — recorded demonstration and reproduction guide

A real walkthrough of the [public Fieldwork application](https://fieldwork-eazyhood.chicridge11.chatgpt.site/) was recorded on October 16, 2026. The reviewed local file `fieldwork-demo-final.mp4` is **2:42.33**, 1920×1080, H.264/AAC. It uses the fictional sample and locally generated Microsoft Zira synthetic narration. Only selected idle pauses were removed; actions retain their original order and speed. No results or intermediate motion were manufactured. The 30 fps export repeats captured frames; acquisition cadence was variable.

The final MP4 passed full decoding, three final frames were reviewed for composition and caption legibility, and the audio stream is present without clipping. Those technical/editorial checks are separate from a human listening review or a study with real students. Original capture, captions, edit receipt and validation are retained with the delivery artifacts. The video is a separate local delivery file, not included inside the source ZIP. The same recording is public on YouTube: https://youtu.be/1QTEH5Anfo8 (checked October 29, 2026). It predates the October 29 improvements and does not show *Paste a checklist*.

Video SHA-256: `e32f25fc0d9aa1674f819e354ed290bca813059631dc365d053af4af0cd9d552`. The steps below reproduce the demonstrated workflow; their time ranges are a guide, not exact timestamps of the edited file. [Source and local build](https://fieldwork-eazyhood.chicridge11.chatgpt.site/source.zip).

## 0:00–0:20 — The decision

Open the public app or local build with the synthetic example visible. Say:

> “Fieldwork helps a team prepare a submission with checked evidence and a workload that fits. This is a synthetic example. A task can be done while its required evidence is still missing.”

Point to the project's deadline and the evidence status. Keep the relevant section large enough to read.

## 0:20–0:55 — Done does not create proof

Select a required criterion with a completed task and missing or unchecked evidence. Show its evidence location field and verification control. Say:

> “The task records completed work. Evidence has its own review state. Marking the task done does not assert that a recording, document or link has been checked.”

If demonstrating verification, open and inspect the real demonstration artifact first. Otherwise leave it unchecked. Do not mark a nonexistent sample artifact verified merely to improve the display.

## 0:55–1:35 — Find the capacity gap

Show a pending task whose owner lacks enough available minutes before the deadline. Point to the unscheduled minutes and compare them with that owner's dates. Say:

> “This owner's remaining work does not fit. Another person's spare time does not silently cover it.”

Add an actual planning capacity entry or increase an existing entry for that owner on a date between the planning date and deadline. Show the recalculated allocation and deficit. Describe the values actually displayed. An estimate fitting into a plan is not a claim that the work has been completed.

## 1:35–2:15 — Carry the plan forward

Download the JSON and import that file to demonstrate the portable manual handoff. Export the Markdown handoff and show criteria, evidence status and remaining work. Download the calendar file and explain:

> “The calendar uses all-day workload reminders. It lists minutes and tasks without inventing meeting times or sending invitations.”

If opening a calendar application would add events, preview the file instead or clearly label the import as a separate user action.

## 2:15–2:40 — Limits and close

Say:

> “Everything here runs locally. Evidence verification is a team declaration, and duration estimates remain estimates. Fieldwork makes missing proof and capacity gaps visible so the team can decide what to do next.”

Show the final app state, then the source or downloadable artifact link only once those artifacts exist.

## Capture checks

- State that the example is synthetic. Do not imply a real participant study.
- Use a required criterion with completed work but missing or unchecked proof.
- Show a real deficit, then add capacity for the same owner within the planning window.
- Keep the exact deadline hour limitation visible in the product or mention that event closing times must be checked separately.
- Capture a real screenshot from the same version used for the recording.
- Run the tests for that version and retain the actual result with the submission evidence.
- Do not display personal files, secrets or unrelated browser tabs during recording.
- Keep the actual MP4, captions and evidence together. A locally prepared video does not establish a public video upload or a Devpost submission.
