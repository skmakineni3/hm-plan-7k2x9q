// Plan assistant core (no file or network access): prompt, parsing, validation, apply and undo.
// Runs in Node (assistant.js adds the model call) and in the phone app (the page adds its own model call).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./plan-data.js'));
  else root.Assistant = factory({ PLAN: root.PLAN_DATA, PLAN_META: root.PLAN_META });
})(typeof self !== 'undefined' ? self : this, function (D) {
const { PLAN, PLAN_META } = D;
const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(pd(s)) === s;
const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const byId = Object.fromEntries(PLAN.map(([date, name, mi, kind]) => [date, { id: date, orig: date, name, mi, kind }]));
byId['2026-12-15'].name = '2mi Easy Run';

// The schedule as the user sees it: moves, removals and mileage changes applied, with a done/partial/missed status.
function schedule(state, today, runs) {
  const ov = state.runOverrides || {}, ran = {};
  for (const r of runs) { const o = ov[r.id]; const mi = o && r.sec ? r.sec / o.pace : r.mi; ran[r.date] = (ran[r.date] || 0) + mi; }
  const items = PLAN.map(([orig]) => {
    const p = byId[orig], date = (state.moves || {})[p.id] || p.orig;
    return { id: p.id, name: p.name, kind: p.kind, date, orig: p.orig, miles: (state.miles || {})[p.id] ?? p.mi, removed: !!(state.removed || {})[p.id] };
  });
  const plannedOn = {};
  for (const i of items) if (!i.removed) plannedOn[i.date] = (plannedOn[i.date] || 0) + i.miles;
  for (const i of items) {
    if (i.removed) { i.status = 'removed'; continue; }
    const got = ran[i.date] || 0, pl = plannedOn[i.date];
    i.status = got >= pl * 0.9 ? 'done' : got > 0 ? 'partial' : i.date < today ? 'missed' : 'upcoming';
  }
  return items;
}

function buildPrompt(state, message, today, runs) {
  const from = addDays(today, -10), to = addDays(today, 28);
  const items = schedule(state, today, runs).filter(i => i.date >= from && i.date <= to || (i.orig >= from && i.orig <= to))
    .sort((a, b) => a.date < b.date ? -1 : 1)
    .map(i => ({ id: i.id, date: i.date, day: DN[pd(i.date).getDay()], name: i.name, miles: i.miles, kind: i.kind, status: i.status, ...(i.date !== i.orig ? { movedFrom: i.orig } : {}) }));
  const hist = (state.chat || []).slice(-8).map(m => `${m.role === 'user' ? 'Runner' : 'Assistant'}: ${m.text}`).join('\n');
  const p = state.paces;
  return `You are the training-plan assistant for a runner following a 19-week half marathon plan (race ${PLAN_META.race}, goal 9:00-9:30/mi).
Today is ${today} (${DN[pd(today).getDay()]}). Weeks run Monday to Sunday. Paces (sec/mi): easy ${p.E}, interval ${p.I}, tempo ${p.T}, race ${p.R}.

The runner's schedule from 10 days ago to 4 weeks ahead, as they currently see it. "id" identifies a workout and never changes when it is moved. kind is easy, long, tempo, int, hill or race. status is done, partial, missed, upcoming or removed.
${JSON.stringify(items)}

Rules for changes:
- Make the smallest change that does what the runner asked. If the request is unclear, ask one short question and return no actions.
- Quality sessions are tempo, int, hill, long and race. Keep at least one easy or rest day between two of them. Never put two workouts on the same day unless the runner asks.
- Do not move a workout to a date before today. Missed workouts can be moved forward, shortened (setMiles) or removed. Do not cram a missed run on top of a hard day. A missed easy run is usually just skipped.
- If a long run was missed, prefer moving it to the nearest free day with an easy or rest day on each side. If that is not possible, shorten or move the next long run rather than stacking mileage, and keep any week's total within about 10% of the plan.
- The race (${PLAN_META.race}) cannot be changed. Dates must be inside ${PLAN_META.start} to ${PLAN_META.race}.
- You cannot add new workouts. You can only: move, remove, restore (undo a removal), setMiles, setPace (key E, I, T or R, only when the runner asks to change a pace).
- Mention in the reply exactly what you changed and why, in plain language, 1 to 4 short sentences. No markdown.

Reply with ONLY a JSON object, no code fences, in this shape:
{"reply":"...","actions":[{"type":"move","id":"2026-12-24","to":"2026-12-26"},{"type":"remove","id":"..."},{"type":"restore","id":"..."},{"type":"setMiles","id":"...","miles":3.5},{"type":"setPace","key":"E","sec":720}]}
"actions" may be empty.
${hist ? `\nConversation so far:\n${hist}\n` : ''}
Runner: ${message}`;
}

function parseReply(text) {
  const t = String(text || '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return { reply: t || 'Sorry, I could not read that answer.', actions: [], parseError: true };
  try {
    const j = JSON.parse(t.slice(a, b + 1));
    return { reply: String(j.reply || '').trim() || 'Done.', actions: Array.isArray(j.actions) ? j.actions : [] };
  } catch (e) { return { reply: t.slice(0, 500), actions: [], parseError: true }; }
}

// Returns {ok:[...normalized actions], errors:[strings]}
function validate(actions, state, today) {
  const ok = [], errors = [];
  for (const a of actions.slice(0, 20)) {
    const w = byId[a && a.id];
    const need = () => { if (!w) { errors.push(`Unknown workout "${a && a.id}".`); return false } if (w.kind === 'race') { errors.push('The race cannot be changed.'); return false } return true };
    if (!a || typeof a !== 'object') continue;
    if (a.type === 'move') {
      if (!need()) continue;
      if (!isDate(a.to) || a.to < PLAN_META.start || a.to >= PLAN_META.race) { errors.push(`${w.name}: "${a.to}" is not a valid date inside the plan.`); continue; }
      if (a.to < today) { errors.push(`${w.name}: can't move it to a past date (${a.to}).`); continue; }
      ok.push({ type: 'move', id: w.id, to: a.to });
    } else if (a.type === 'remove' || a.type === 'restore') {
      if (!need()) continue;
      ok.push({ type: a.type, id: w.id });
    } else if (a.type === 'setMiles') {
      if (!need()) continue;
      const m = Math.round(Number(a.miles) * 100) / 100;
      if (!(m >= 0.5 && m <= 26.2)) { errors.push(`${w.name}: ${a.miles} miles is out of range.`); continue; }
      ok.push({ type: 'setMiles', id: w.id, miles: m });
    } else if (a.type === 'setPace') {
      const s = Math.round(Number(a.sec));
      if (!['E', 'I', 'T', 'R'].includes(a.key) || !(s >= 360 && s <= 1200)) { errors.push(`Pace change for "${a.key}" is invalid.`); continue; }
      ok.push({ type: 'setPace', key: a.key, sec: s });
    } else errors.push(`Unknown action "${a.type}".`);
  }
  return { ok, errors };
}

function describe(a, state) {
  const w = byId[a.id] || {};
  const day = s => DN[pd(s).getDay()] + ' ' + s.slice(5);
  if (a.type === 'move') return `Moved ${w.name} (${day((state.moves || {})[a.id] || w.orig)} → ${day(a.to)})`;
  if (a.type === 'remove') return `Removed ${w.name} (${day((state.moves || {})[a.id] || w.orig)})`;
  if (a.type === 'restore') return `Put back ${w.name}`;
  if (a.type === 'setMiles') return `${w.name}: ${((state.miles || {})[a.id] ?? w.mi)} → ${a.miles} mi`;
  if (a.type === 'setPace') return `${{ E: 'Easy', I: 'Interval', T: 'Tempo', R: 'Race' }[a.key]} pace ${mmss(state.paces[a.key])} → ${mmss(a.sec)}`;
}

// Applies actions to a copy of state. Records the previous value of every key it touches so the turn can be undone.
function apply(state, actions, today) {
  const s = JSON.parse(JSON.stringify(state));
  s.moves = s.moves || {}; s.removed = s.removed || {}; s.miles = s.miles || {};
  const prev = { moves: {}, removed: {}, miles: {}, paces: {} }, lines = [];
  const keep = (bag, k, cur) => { if (!(k in prev[bag])) prev[bag][k] = cur === undefined ? null : cur; };
  for (const a of actions) {
    lines.push(describe(a, s));
    if (a.type === 'move') { keep('moves', a.id, s.moves[a.id]); if (a.to === byId[a.id].orig) delete s.moves[a.id]; else s.moves[a.id] = a.to; keep('removed', a.id, s.removed[a.id]); delete s.removed[a.id]; }
    if (a.type === 'remove') { keep('removed', a.id, s.removed[a.id]); s.removed[a.id] = true; }
    if (a.type === 'restore') { keep('removed', a.id, s.removed[a.id]); delete s.removed[a.id]; }
    if (a.type === 'setMiles') { keep('miles', a.id, s.miles[a.id]); if (a.miles === byId[a.id].mi) delete s.miles[a.id]; else s.miles[a.id] = a.miles; }
    if (a.type === 'setPace') {
      keep('paces', a.key, s.paces[a.key]);
      (s.paceHistory = s.paceHistory || []).push({ date: today, source: 'manual', paces: { ...s.paces, [a.key]: a.sec }, changes: [{ k: a.key, from: s.paces[a.key], to: a.sec }] });
      s.paces[a.key] = a.sec;
    }
  }
  return { state: s, prev, lines };
}

function undo(state, prev) {
  const s = JSON.parse(JSON.stringify(state));
  for (const bag of ['moves', 'removed', 'miles', 'paces']) for (const [k, v] of Object.entries(prev[bag] || {})) {
    s[bag] = s[bag] || {};
    if (v === null) delete s[bag][k]; else s[bag][k] = v;
  }
  return s;
}

// getState() reads the current plan-state.json. It is read again after the model answers, so edits made meanwhile are not overwritten.
async function handle(getState, message, today, runs, callModel) {
  const before = getState();
  const raw = await callModel(buildPrompt(before, message, today, runs));
  const parsed = parseReply(raw), state = getState(), { ok, errors } = validate(parsed.actions, state, today);
  const { state: next, prev, lines } = apply(state, ok, today);
  const id = Date.now().toString(36);
  const at = new Date().toISOString().slice(0, 19);
  const reply = parsed.reply + (errors.length ? ' (Not applied: ' + errors.join(' ') + ')' : '');
  next.chat = [...(state.chat || []), { id: id + 'u', role: 'user', text: message, at }, { id, role: 'assistant', text: reply, at, changes: lines }].slice(-40);
  next.lastAssistant = ok.length ? { id, prev } : null;
  next.rev = state.rev + 1; next.updated = at;
  return { state: next, reply, changes: lines, errors };
}

return { schedule, buildPrompt, parseReply, validate, apply, undo, handle, byId };
});
