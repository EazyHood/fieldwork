import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProject, validateDate, planProject, buildHandoffMarkdown, buildCalendarICS } from './planner.mjs';

const options = { today: '2026-10-16' };
function fixture() { return { project: { id: '8ed03fe7-6093-4b73-a2e2-4033e0bf3614', title: 'Fieldwork demo', deadline: '2026-10-18' }, members: [{ id: 'ana', name: 'Ana' }, { id: 'ben', name: 'Ben' }], capacity: [{ memberId: 'ana', date: '2026-10-17', minutes: 60 }, { memberId: 'ana', date: '2026-10-16', minutes: 30 }, { memberId: 'ben', date: '2026-10-16', minutes: 240 }], criteria: [{ id: 'demo', title: 'Working demo', required: true }, { id: 'readme', title: 'Instructions', required: true }, { id: 'extra', title: 'Optional polish', required: false }], tasks: [{ id: 't1', title: 'Build flow', criterionId: 'demo', ownerId: 'ana', minutes: 100, status: 'todo' }, { id: 't2', title: 'Write instructions', criterionId: 'readme', ownerId: 'ben', minutes: 40, status: 'done' }], evidence: [{ id: 'e1', criterionId: 'demo', title: 'Demo capture', location: 'demo.webm', verified: false, note: '' }] }; }

test('splits a task across days, reports deficit and never borrows another owner capacity', () => {
  const result = planProject(fixture(), options);
  assert.deepEqual(result.allocations, [{ taskId: 't1', memberId: 'ana', date: '2026-10-16', minutes: 30 }, { taskId: 't1', memberId: 'ana', date: '2026-10-17', minutes: 60 }]);
  assert.deepEqual(result.unscheduled, [{ taskId: 't1', minutes: 10 }]);
  assert.equal(result.summary.unscheduledMinutes, 10);
  assert.equal(result.summary.remainingCapacityMinutes, 240);
  assert.equal(result.memberCapacity.find(m => m.memberId === 'ana').unscheduledMinutes, 10);
});

test('done is independent from verified evidence; required and optional statuses stay distinct', () => {
  const data = fixture();
  let plan = planProject(data, options);
  assert.equal(plan.coverage.find(c => c.criterionId === 'readme').status, 'missing');
  assert.equal(plan.coverage.find(c => c.criterionId === 'readme').tasksDone, 1);
  assert.deepEqual(plan.unchecked, ['demo']);
  assert.deepEqual(plan.missing, ['readme', 'extra']);
  assert.equal(plan.summary.tasksDone, 1);
  assert.equal(plan.summary.todoMinutes, 100);
  assert.equal(plan.summary.requiredCriteria, 2);
  data.evidence[0].verified = true;
  plan = planProject(data, options);
  assert.equal(plan.coverage[0].status, 'covered');
  assert.equal(plan.summary.coveredRequired, 1);
  assert.equal(plan.summary.tasksTodo, 1);
});

test('today and deadline bound the inclusive schedule; past/late capacity cannot hide a deficit', () => {
  const data = fixture();
  data.capacity = [{ memberId: 'ana', date: '2026-10-15', minutes: 100 }, { memberId: 'ana', date: '2026-10-18', minutes: 10 }, { memberId: 'ana', date: '2026-10-19', minutes: 100 }];
  const plan = planProject(data, options);
  assert.deepEqual(plan.allocations, [{ taskId: 't1', memberId: 'ana', date: '2026-10-18', minutes: 10 }]);
  assert.equal(plan.summary.availableMinutes, 10);
  assert.equal(plan.summary.unscheduledMinutes, 90);
  const expired = planProject(data, { today: '2026-10-19' });
  assert.equal(expired.allocations.length, 0);
  assert.equal(expired.summary.deadlinePassed, true);
});

test('same inputs give identical plans and do not mutate source; task order is priority', () => {
  const data = fixture();
  data.tasks.push({ id: 't3', title: 'Polish', criterionId: 'extra', ownerId: 'ana', minutes: 20, status: 'todo' });
  const before = JSON.stringify(data);
  assert.deepEqual(planProject(data, options), planProject(JSON.parse(before), options));
  assert.equal(JSON.stringify(data), before);
  const plan = planProject(data, options);
  assert.deepEqual(plan.unscheduled, [{ taskId: 't1', minutes: 10 }, { taskId: 't3', minutes: 20 }]);
  assert.ok(Object.isFrozen(plan) && Object.isFrozen(plan.allocations));
  const reversedCapacity = structuredClone(data); reversedCapacity.capacity.reverse();
  assert.deepEqual(planProject(reversedCapacity, options), plan);
});

test('multiple tasks share a daily cap without overbooking or losing minutes', () => {
  for (let run = 1; run <= 30; run++) {
    const data = fixture();
    data.tasks = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, title: `Task ${i}`, criterionId: 'demo', ownerId: i % 2 ? 'ana' : 'ben', minutes: ((run * 17 + i * 13) % 70) + 1, status: i === 8 ? 'done' : 'todo' }));
    const plan = planProject(data, options);
    for (const slot of data.capacity) assert.ok(plan.allocations.filter(a => a.memberId === slot.memberId && a.date === slot.date).reduce((sum, a) => sum + a.minutes, 0) <= slot.minutes);
    for (const task of data.tasks) {
      const allocated = plan.allocations.filter(a => a.taskId === task.id).reduce((sum, a) => sum + a.minutes, 0);
      const residual = plan.unscheduled.find(a => a.taskId === task.id)?.minutes ?? 0;
      assert.equal(allocated + residual, task.status === 'todo' ? task.minutes : 0);
      assert.ok(plan.allocations.filter(a => a.taskId === task.id).every(a => a.memberId === task.ownerId));
    }
  }
});

test('real date validation rejects normalization, invalid leap days and timestamps', () => {
  for (const good of ['2024-02-29', '2026-01-31', '1900-01-01', '9998-12-31']) assert.equal(validateDate(good), good);
  for (const bad of ['2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01', '2026-00-01', '2026-10-00', '26-10-16', '2026-1-01', '2026-10-16T00:00:00Z', '1899-12-31', '9999-01-01', 123, null]) assert.throws(() => validateDate(bad), /date:/);
});

test('helpful rejection of invalid identities, references, limits and duplicate capacity', () => {
  const cases = [
    [d => { d.tasks[0].ownerId = 'missing'; }, /ownerId: unknown ID/],
    [d => { d.tasks[0].criterionId = 'missing'; }, /criterionId: unknown ID/],
    [d => { d.capacity[0].memberId = 'missing'; }, /memberId: unknown ID/],
    [d => { d.evidence[0].criterionId = 'missing'; }, /criterionId: unknown ID/],
    [d => { d.tasks[0].minutes = 1.5; }, /minutes: expected an integer/],
    [d => { d.tasks[0].minutes = 0; }, /minutes: expected an integer/],
    [d => { d.capacity[0].minutes = -1; }, /minutes: expected an integer/],
    [d => { d.capacity[0].minutes = 1441; }, /minutes: expected an integer/],
    [d => { d.capacity.push({ ...d.capacity[0] }); }, /duplicate person\/date/],
    [d => { d.members.push({ ...d.members[0] }); }, /duplicate ID/],
    [d => { d.tasks[0].status = 'doing'; }, /status: expected todo or done/],
    [d => { d.evidence[0].verified = 'yes'; }, /verified: expected true or false/],
    [d => { d.evidence[0].location = ' '; }, /location:/],
    [d => { d.project.deadline = '2026-02-30'; }, /project.deadline:/],
    [d => { delete d.project.id; }, /project: unexpected or missing/],
    [d => { d.project.id = ''; }, /project.id:/],
    [d => { d.project.id = 'same-title-project'; }, /project.id: expected a persistent/],
    [d => { d.project.title = '<\u0000>'; }, /project.title:/],
    [d => { d.secret = 'unrecognized'; }, /workspace: unexpected/],
    [d => { delete d.tasks[0]; }, /tasks:/],
  ];
  for (const [mutate, pattern] of cases) { const data = fixture(); mutate(data); assert.throws(() => validateProject(data), pattern); }
  assert.throws(() => planProject(fixture(), { today: '2026-02-29' }), /options.today:/);
});

test('zero capacity and no tasks/evidence remain honest valid workspaces', () => {
  const data = fixture(); data.capacity = []; data.tasks = []; data.evidence = [];
  const result = planProject(data, options);
  assert.equal(result.summary.todoMinutes, 0);
  assert.equal(result.summary.scheduledMinutes, 0);
  assert.equal(result.summary.coveredRequired, 0);
  assert.equal(result.summary.missingRequired, 2);
  assert.ok(buildHandoffMarkdown(data, options).includes('- No pending work.'));
  assert.ok(!buildHandoffMarkdown(data, options).includes('No pending work fits'));
});

test('handoff distinguishes reported verification, escapes content, and includes deficit', () => {
  const data = fixture(); data.project.title = '<script>alert(1)</script>'; data.evidence[0].location = '[evil](javascript:bad)\n# injected';
  const markdown = buildHandoffMarkdown(data, options);
  assert.ok(markdown.includes('Unscheduled: 10 min'));
  assert.ok(markdown.includes('Fieldwork has not opened or evaluated the evidence'));
  assert.ok(!markdown.includes('<script>'));
  assert.ok(!markdown.includes('[evil](javascript:bad)'));
  assert.ok(markdown.includes('Location (text only):'));
  assert.ok(markdown.includes('Missing evidence'));
});

test('ICS uses date-only workload, exclusive next-day end, no invitations, and reproducible timestamp', () => {
  const data = fixture();
  const opts = { ...options, generatedAt: '2026-10-16T15:30:00Z' };
  const calendar = buildCalendarICS(data, opts);
  assert.equal(calendar, buildCalendarICS(data, opts));
  assert.equal((calendar.match(/BEGIN:VEVENT/g) ?? []).length, 2);
  assert.ok(calendar.includes('DTSTART;VALUE=DATE:20261016\r\nDTEND;VALUE=DATE:20261017'));
  assert.ok(calendar.includes('DTSTAMP:20261016T153000Z'));
  assert.ok(!/ATTENDEE|ORGANIZER|METHOD:REQUEST|DTSTART:.*T/.test(calendar));
  assert.ok(calendar.includes('TRANSP:TRANSPARENT'));
  assert.throws(() => buildCalendarICS(data, { ...options, generatedAt: '2026-02-30T10:00:00Z' }), /generatedAt/);
  assert.throws(() => buildCalendarICS(data, { ...options, generatedAt: 'tomorrow' }), /generatedAt/);
});

test('ICS escapes newlines/commas/semicolons/backslashes and folds at 75 UTF-8 bytes', () => {
  const data = fixture();
  data.project.title = 'Proyecto; largo, ' + '🦜'.repeat(50);
  data.members[0].name = 'Ana\\Example';
  data.tasks[0].title = 'Work\r\nATTENDEE:malicious@example.test; a,b\\c';
  const calendar = buildCalendarICS(data, { ...options, generatedAt: '2026-10-16T15:30:00.123Z' });
  for (const line of calendar.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, `${Buffer.byteLength(line)} bytes`);
  const unfolded = calendar.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('Proyecto\\; largo\\,'));
  assert.ok(unfolded.includes('Ana\\\\Example'));
  assert.ok(unfolded.includes('Work\\nATTENDEE:malicious@example.test\\; a\\,b\\\\c'));
  assert.ok(!calendar.includes('\r\nATTENDEE:'));
  assert.equal((unfolded.match(/BEGIN:VEVENT/g) ?? []).length, 2);
});

test('ICS handles year/leap boundaries without inventing hours', () => {
  const data = fixture(); data.project.deadline = '2024-02-29'; data.capacity = [{ memberId: 'ana', date: '2024-02-29', minutes: 100 }];
  const calendar = buildCalendarICS(data, { today: '2024-02-29', generatedAt: '2024-02-29T00:00:00Z' });
  assert.ok(calendar.includes('DTSTART;VALUE=DATE:20240229\r\nDTEND;VALUE=DATE:20240301'));
});

test('calendar identity separates projects and survives renaming or deadline changes', () => {
  const opts = { ...options, generatedAt: '2026-10-16T15:30:00Z' };
  const data = fixture();
  const uids = value => [...buildCalendarICS(value, opts).replace(/\r\n /g, '').matchAll(/^UID:(.+)$/gm)].map(match => match[1]);
  const original = uids(data);
  data.project.title = 'Renamed project';
  data.project.deadline = '2026-10-20';
  assert.deepEqual(uids(data), original);
  data.project.id = '67feccf2-ad8d-43d2-ac37-3c17ad559b26';
  assert.ok(uids(data).every(id => !original.includes(id)));
});

test('parses a pasted checklist into criteria: bullets, numbers, checkboxes and optional markers', async () => {
  const { parseCriteriaList } = await import('./planner.mjs');
  const pasted = '- Working demo link\r\n2) Screenshots of the main experience\n\n* [ ] Short demo video (optional)\n• Source-code link\n  - working demo LINK  \nLimitations - (Optional).';
  const result = parseCriteriaList(pasted, ['Source-code link']);
  assert.deepEqual(result.criteria, [
    { title: 'Working demo link', required: true },
    { title: 'Screenshots of the main experience', required: true },
    { title: 'Short demo video', required: false },
    { title: 'Limitations', required: false },
  ]);
  assert.deepEqual(result.skipped, ['Source-code link', 'working demo LINK']);
});

test('pasted checklist rejects over-long lines and control characters with the line number', async () => {
  const { parseCriteriaList } = await import('./planner.mjs');
  assert.throws(() => parseCriteriaList('ok\n' + 'x'.repeat(301)), /checklist line 2/);
  assert.throws(() => parseCriteriaList('bad\u0007bell'), /checklist line 1/);
  assert.throws(() => parseCriteriaList(42), /checklist/);
  assert.deepEqual(parseCriteriaList(' \n\n- \n(optional)').criteria, []);
});
