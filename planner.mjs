/** Portable, deterministic scheduling and evidence accounting. No network or persistence. */
export const LIMITS = Object.freeze({ members: 50, capacity: 5000, criteria: 200, tasks: 2000, evidence: 2000, taskMinutes: 10080 });
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const encoder = new TextEncoder();

function error(path, message) { throw new Error(`${path}: ${message}`); }

function object(value, keys, path, optional = []) {
  if (!value || typeof value !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) error(path, 'expected a plain object');
  const own = Reflect.ownKeys(value);
  if (own.some(key => typeof key !== 'string' || ![...keys, ...optional].includes(key)) || keys.some(key => !own.includes(key))) error(path, 'unexpected or missing fields');
  for (const key of own) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) error(path, 'only ordinary JSON fields are accepted');
  }
}

function list(value, min, max, path) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length < min || value.length > max) error(path, `expected ${min}–${max} items`);
  if (Reflect.ownKeys(value).length !== value.length + 1) error(path, 'sparse arrays and extra fields are not accepted');
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !d.enumerable || !Object.hasOwn(d, 'value')) error(path, 'only ordinary JSON array entries are accepted');
  }
  return value;
}

function text(value, max, path, empty = false) {
  if (typeof value !== 'string' || value.length > max || (!empty && !value.trim()) || CONTROLS.test(value) || !value.isWellFormed()) error(path, `expected ${empty ? '0' : '1'}–${max} characters of valid text`);
  return value;
}

function identifier(value, path) {
  if (typeof value !== 'string' || !ID.test(value)) error(path, 'use 1–64 letters, digits, underscores or hyphens');
  return value;
}

function minutes(value, max, path, min = 0) {
  if (!Number.isSafeInteger(value) || value < min || value > max) error(path, `expected an integer between ${min} and ${max} minutes`);
  return value;
}

/** Calendar dates only, not timestamps. Range leaves room for the exclusive ICS end date. */
export function validateDate(value, path = 'date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) error(path, 'use a real date in YYYY-MM-DD format');
  const year = Number(value.slice(0, 4));
  const parsed = new Date(`${value}T00:00:00Z`);
  if (year < 1900 || year > 9998 || !Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) error(path, 'use a real date between 1900 and 9998');
  return value;
}

function boolean(value, path) { if (typeof value !== 'boolean') error(path, 'expected true or false'); return value; }
function freeze(value) { if (value && typeof value === 'object') { for (const item of Object.values(value)) freeze(item); Object.freeze(value); } return value; }
function compare(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
function unique(items, path) { const ids = new Set(); for (const item of items) { if (ids.has(item.id)) error(path, `duplicate ID ${item.id}`); ids.add(item.id); } return ids; }
function reference(id, ids, path) { identifier(id, path); if (!ids.has(id)) error(path, `unknown ID ${id}`); return id; }

export function validateProject(input) {
  object(input, ['project', 'members', 'capacity', 'criteria', 'tasks', 'evidence'], 'workspace');
  object(input.project, ['id', 'title', 'deadline'], 'project');
  if (typeof input.project.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(input.project.id)) error('project.id', 'expected a persistent lowercase UUID v4');
  const project = { id: identifier(input.project.id, 'project.id'), title: text(input.project.title, 160, 'project.title'), deadline: validateDate(input.project.deadline, 'project.deadline') };
  const members = list(input.members, 1, LIMITS.members, 'members').map((member, i) => {
    object(member, ['id', 'name'], `members[${i}]`);
    return { id: identifier(member.id, `members[${i}].id`), name: text(member.name, 120, `members[${i}].name`) };
  });
  const memberIds = unique(members, 'members');
  const criteria = list(input.criteria, 1, LIMITS.criteria, 'criteria').map((criterion, i) => {
    object(criterion, ['id', 'title', 'required'], `criteria[${i}]`);
    return { id: identifier(criterion.id, `criteria[${i}].id`), title: text(criterion.title, 300, `criteria[${i}].title`), required: boolean(criterion.required, `criteria[${i}].required`) };
  });
  const criterionIds = unique(criteria, 'criteria');
  const capacityKeys = new Set();
  const capacity = list(input.capacity, 0, LIMITS.capacity, 'capacity').map((entry, i) => {
    object(entry, ['memberId', 'date', 'minutes'], `capacity[${i}]`);
    const memberId = reference(entry.memberId, memberIds, `capacity[${i}].memberId`);
    const date = validateDate(entry.date, `capacity[${i}].date`);
    const key = `${memberId}:${date}`;
    if (capacityKeys.has(key)) error(`capacity[${i}]`, 'duplicate person/date capacity; combine it into one entry');
    capacityKeys.add(key);
    return { memberId, date, minutes: minutes(entry.minutes, 1440, `capacity[${i}].minutes`) };
  });
  const tasks = list(input.tasks, 0, LIMITS.tasks, 'tasks').map((task, i) => {
    object(task, ['id', 'title', 'criterionId', 'ownerId', 'minutes', 'status'], `tasks[${i}]`);
    if (!['todo', 'done'].includes(task.status)) error(`tasks[${i}].status`, 'expected todo or done');
    return { id: identifier(task.id, `tasks[${i}].id`), title: text(task.title, 300, `tasks[${i}].title`), criterionId: reference(task.criterionId, criterionIds, `tasks[${i}].criterionId`), ownerId: reference(task.ownerId, memberIds, `tasks[${i}].ownerId`), minutes: minutes(task.minutes, LIMITS.taskMinutes, `tasks[${i}].minutes`, 1), status: task.status };
  });
  unique(tasks, 'tasks');
  const evidence = list(input.evidence, 0, LIMITS.evidence, 'evidence').map((entry, i) => {
    object(entry, ['id', 'criterionId', 'title', 'location', 'verified'], `evidence[${i}]`, ['note']);
    return { id: identifier(entry.id, `evidence[${i}].id`), criterionId: reference(entry.criterionId, criterionIds, `evidence[${i}].criterionId`), title: text(entry.title, 300, `evidence[${i}].title`), location: text(entry.location, 2000, `evidence[${i}].location`), verified: boolean(entry.verified, `evidence[${i}].verified`), note: text(entry.note ?? '', 2000, `evidence[${i}].note`, true) };
  });
  unique(evidence, 'evidence');
  return freeze({ project, members, capacity, criteria, tasks, evidence });
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function settings(options = {}, calendar = false) {
  object(options, [], 'options', calendar ? ['today', 'generatedAt'] : ['today']);
  return { today: validateDate(options.today ?? localToday(), 'options.today') };
}

export function planProject(input, options = {}) {
  const data = validateProject(input);
  const { today } = settings(options);
  const slots = data.capacity.filter(entry => entry.date >= today && entry.date <= data.project.deadline).map(entry => ({ ...entry, remaining: entry.minutes })).sort((a, b) => compare(a.date, b.date) || compare(a.memberId, b.memberId));
  const taskOwners = new Map(data.tasks.map(task => [task.id, task.ownerId]));
  const byOwner = new Map(data.members.map(member => [member.id, slots.filter(slot => slot.memberId === member.id)]));
  const allocations = [];
  const unscheduled = [];
  for (const task of data.tasks) {
    if (task.status === 'done') continue;
    let remaining = task.minutes;
    for (const slot of byOwner.get(task.ownerId)) {
      if (!remaining) break;
      const take = Math.min(slot.remaining, remaining);
      if (!take) continue;
      allocations.push({ taskId: task.id, memberId: task.ownerId, date: slot.date, minutes: take });
      slot.remaining -= take;
      remaining -= take;
    }
    if (remaining) unscheduled.push({ taskId: task.id, minutes: remaining });
  }
  const coverage = data.criteria.map(criterion => {
    const evidence = data.evidence.filter(entry => entry.criterionId === criterion.id);
    const tasks = data.tasks.filter(task => task.criterionId === criterion.id);
    const verifiedCount = evidence.filter(entry => entry.verified).length;
    return { criterionId: criterion.id, title: criterion.title, required: criterion.required, status: !evidence.length ? 'missing' : verifiedCount ? 'covered' : 'unchecked', evidenceCount: evidence.length, verifiedCount, evidenceIds: evidence.map(entry => entry.id), tasksDone: tasks.filter(task => task.status === 'done').length, tasksTotal: tasks.length };
  });
  const missing = coverage.filter(entry => entry.status === 'missing').map(entry => entry.criterionId);
  const unchecked = coverage.filter(entry => entry.status === 'unchecked').map(entry => entry.criterionId);
  const availableMinutes = slots.reduce((sum, slot) => sum + slot.minutes, 0);
  const scheduledMinutes = allocations.reduce((sum, entry) => sum + entry.minutes, 0);
  const unscheduledMinutes = unscheduled.reduce((sum, entry) => sum + entry.minutes, 0);
  const memberCapacity = data.members.map(member => ({ memberId: member.id, availableMinutes: slots.filter(slot => slot.memberId === member.id).reduce((sum, slot) => sum + slot.minutes, 0), scheduledMinutes: allocations.filter(entry => entry.memberId === member.id).reduce((sum, entry) => sum + entry.minutes, 0), unscheduledMinutes: unscheduled.filter(entry => taskOwners.get(entry.taskId) === member.id).reduce((sum, entry) => sum + entry.minutes, 0) }));
  const summary = { availableMinutes, scheduledMinutes, unscheduledMinutes, todoMinutes: scheduledMinutes + unscheduledMinutes, remainingCapacityMinutes: availableMinutes - scheduledMinutes, tasksTodo: data.tasks.filter(task => task.status === 'todo').length, tasksDone: data.tasks.filter(task => task.status === 'done').length, requiredCriteria: coverage.filter(entry => entry.required).length, coveredRequired: coverage.filter(entry => entry.required && entry.status === 'covered').length, missingRequired: coverage.filter(entry => entry.required && entry.status === 'missing').length, uncheckedRequired: coverage.filter(entry => entry.required && entry.status === 'unchecked').length, deadlinePassed: today > data.project.deadline };
  return freeze({ project: data.project, today, allocations, unscheduled, coverage, missing, unchecked, summary, memberCapacity });
}

function markdown(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/[\\`*_{}\[\]()#+.!|~-]/g, '\\$&').replace(/\r\n|\r|\n/g, ' / ');
}

export function buildHandoffMarkdown(input, options = {}) {
  const data = validateProject(input);
  const plan = planProject(data, options);
  const members = new Map(data.members.map(member => [member.id, member.name]));
  const tasks = new Map(data.tasks.map(task => [task.id, task]));
  const state = { missing: 'Missing evidence', unchecked: 'Evidence awaiting verification', covered: 'Evidence marked verified by the team' };
  const lines = [`# ${markdown(data.project.title)} — handoff`, '', `Planning date: ${plan.today}. Deadline: ${data.project.deadline}.`, '', `Pending work: ${plan.summary.todoMinutes} min. Scheduled: ${plan.summary.scheduledMinutes} min. Unscheduled: ${plan.summary.unscheduledMinutes} min.`, '', 'Task completion and evidence verification are separate. Verification flags below are team declarations; Fieldwork has not opened or evaluated the evidence.', '', '## Criteria and evidence', ''];
  for (const criterion of plan.coverage) {
    lines.push(`### ${markdown(criterion.title)}${criterion.required ? ' (required)' : ' (optional)'}`, '', `Status: ${state[criterion.status]}. Tasks marked done: ${criterion.tasksDone}/${criterion.tasksTotal}.`, '');
    const evidence = data.evidence.filter(entry => entry.criterionId === criterion.criterionId);
    if (!evidence.length) lines.push('- No evidence recorded.');
    for (const entry of evidence) {
      lines.push(`- ${markdown(entry.title)} — ${entry.verified ? 'marked verified' : 'not yet verified'}`);
      lines.push(`  Location (text only): ${markdown(entry.location)}`);
      if (entry.note) lines.push(`  Note: ${markdown(entry.note)}`);
    }
    lines.push('');
  }
  lines.push('## Planned workload', '', 'Dates indicate daily workload, not meeting times or invitations.', '');
  if (!plan.allocations.length) lines.push(plan.summary.todoMinutes ? '- No pending work fits into the available dates.' : '- No pending work.');
  for (const allocation of plan.allocations) lines.push(`- ${allocation.date} · ${markdown(members.get(allocation.memberId))} · ${allocation.minutes} min · ${markdown(tasks.get(allocation.taskId).title)}`);
  lines.push('', '## Work without capacity', '');
  if (!plan.unscheduled.length) lines.push('- All pending minutes have capacity in this plan. This does not confirm submission readiness.');
  for (const entry of plan.unscheduled) { const task = tasks.get(entry.taskId); lines.push(`- ${markdown(task.title)} · ${markdown(members.get(task.ownerId))} · ${entry.minutes} min remaining`); }
  if (plan.summary.deadlinePassed) lines.push('', 'The deadline is before the planning date. No past workload has been scheduled.');
  return lines.join('\n') + '\n';
}

function icsText(value) { return value.replaceAll('\\', '\\\\').replace(/\r\n|\r|\n/g, '\\n').replaceAll(';', '\\;').replaceAll(',', '\\,'); }
function compact(date) { return date.replaceAll('-', ''); }
function nextDate(date) { const next = new Date(`${date}T00:00:00Z`); next.setUTCDate(next.getUTCDate() + 1); return next.toISOString().slice(0, 10); }
function foldLine(line) {
  const lines = [];
  let current = '';
  let length = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (length + bytes > 75) { lines.push(current); current = ' '; length = 1; }
    current += char; length += bytes;
  }
  lines.push(current);
  return lines.join('\r\n');
}
export function buildCalendarICS(input, options = {}) {
  const data = validateProject(input);
  const { today } = settings(options, true);
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  if (typeof generatedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(generatedAt) || !Number.isFinite(Date.parse(generatedAt)) || new Date(generatedAt).toISOString().replace('.000Z', 'Z') !== generatedAt.replace('.000Z', 'Z')) error('options.generatedAt', 'expected a valid UTC ISO timestamp');
  const stamp = new Date(generatedAt).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const plan = planProject(data, { today });
  const members = new Map(data.members.map(member => [member.id, member.name]));
  const tasks = new Map(data.tasks.map(task => [task.id, task.title]));
  const groups = new Map();
  for (const allocation of plan.allocations) {
    const key = `${allocation.date}:${allocation.memberId}`;
    if (!groups.has(key)) groups.set(key, { date: allocation.date, memberId: allocation.memberId, minutes: 0, allocations: [] });
    const group = groups.get(key); group.minutes += allocation.minutes; group.allocations.push(allocation);
  }
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fieldwork//Workload planner//EN', 'CALSCALE:GREGORIAN'];
  for (const group of [...groups.values()].sort((a, b) => compare(a.date, b.date) || compare(a.memberId, b.memberId))) {
    const description = ['Planned workload only; no appointment time or invitation.', `Deadline: ${data.project.deadline}`, ...group.allocations.map(allocation => `${allocation.minutes} min — ${tasks.get(allocation.taskId)}`)].join('\n');
    lines.push('BEGIN:VEVENT', `UID:fieldwork-${data.project.id}-${group.memberId}-${compact(group.date)}@fieldwork.local`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(group.date)}`, `DTEND;VALUE=DATE:${compact(nextDate(group.date))}`, `SUMMARY:${icsText(`${data.project.title} — ${members.get(group.memberId)} — ${group.minutes} min`)}`, `DESCRIPTION:${icsText(description)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/**
 * Turns a pasted checklist (one criterion per line, e.g. copied from a course syllabus or a
 * hackathon "What to submit" list) into rubric criteria. Bullets, numbering and Markdown
 * checkboxes are removed; a trailing "(optional)" marks the criterion optional. Blank lines,
 * repeated lines and titles already in the rubric (case-insensitive) are skipped, not merged.
 */
export function parseCriteriaList(input, existingTitles = []) {
  if (typeof input !== 'string' || input.length > 60000) error('checklist', 'expected up to 60000 characters of text');
  const key = value => value.normalize('NFC').toLocaleLowerCase('en').replace(/\s+/g, ' ').trim();
  const seen = new Set(existingTitles.map(key));
  const criteria = [], skipped = [];
  input.split(/\r\n|\r|\n/).forEach((raw, index) => {
    let title = raw.replace(/^\s*(?:[-*+•·–—]\s+|\d{1,3}[.)]\s+|[a-z][.)]\s+)?(?:\[[ xX]\]\s+)?/, '').trim();
    if (!title) return;
    let required = true;
    const optional = title.match(/^(.*?)[\s,;:\-–—]*\(\s*optional\s*\)\s*\.?$/i);
    if (optional) { title = optional[1].trim(); required = false; }
    if (!title) return;
    text(title, 300, `checklist line ${index + 1}`);
    if (seen.has(key(title))) { skipped.push(title); return; }
    seen.add(key(title)); criteria.push({ title, required });
  });
  return { criteria, skipped };
}
