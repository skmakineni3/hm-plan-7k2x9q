// Pace-update rules (pure, no file access). Used by pace-update.js in Node and by the phone app in the browser.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fitness.js'));
  else root.PaceCore = factory(root.Fitness);
})(typeof self !== 'undefined' ? self : this, function (F) {
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

function effortVdots(evidence, today, windowDays = 28) {
  const byDate = {};
  for (const e of evidence.efforts || []) {
    const d = F.DIST[e.type]; if (!d || d < 1000 || !(e.sec > 0)) continue;
    const age = days(e.date, today); if (age < 0 || age > windowDays) continue;
    const v = F.vdot(d, e.sec);
    if (!byDate[e.date] || v > byDate[e.date].vdot) byDate[e.date] = { date: e.date, type: e.type, sec: e.sec, vdot: v };
  }
  return Object.values(byDate).sort((a, b) => b.vdot - a.vdot);
}

// Pure: returns what should happen. state/evidence are plain objects; lastRun is YYYY-MM-DD or null.
function decide(state, evidence, today, lastRun) {
  const a = state.autoPaces || {}, hist = state.paceHistory || [];
  if (a.holdUntil && today < a.holdUntil) return { action: 'skip', reason: `Holding paces until ${a.holdUntil} (week 3).` };
  if (state.race && days(today, state.race) <= 14) return { action: 'skip', reason: 'Taper: paces are frozen in the 14 days before the race.' };
  if (lastRun && days(lastRun, today) > 7) return { action: 'skip', reason: 'No run in over a week: paces stay put until you are back at it.' };
  const last = hist.length ? hist[hist.length - 1].date : null;
  if (last && days(last, today) < (a.minDaysBetween ?? 6)) return { action: 'skip', reason: `Paces last changed ${last}.` };
  const eff = effortVdots(evidence, today);
  if (eff.length < 2) return { action: 'skip', reason: `Need 2 hard efforts on different days in the last 28 days, found ${eff.length}.` };
  const used = eff.slice(0, 2), cand = (used[0].vdot + used[1].vdot) / 2;
  const step = a.maxStepSec ?? 5, changes = [], slower = [], paces = { ...state.paces };
  for (const k of a.keys || ['I', 'T']) {
    const target = Math.round(F.paceAt(cand, F.FRAC[k])), cur = state.paces[k];
    if (target < cur) { const to = Math.max(target, cur - step); changes.push({ k, from: cur, to }); paces[k] = to; }
    else if (target > cur + step) slower.push({ k, from: cur, to: target });
  }
  return { action: changes.length || slower.length ? 'update' : 'none', vdot: cand, used, changes, slower, paces,
    reason: changes.length ? 'Faster hard efforts.' : slower.length ? 'Evidence says slower: needs your OK.' : 'Paces already match fitness.' };
}

function apply(state, d, today) {
  const s = JSON.parse(JSON.stringify(state));
  s.fitness = { vdot: Math.round(d.vdot * 10) / 10, asOf: today, source: 'Hard efforts: ' + d.used.map(u => `${u.type} ${mmss(u.sec)} (${u.date})`).join(', ') };
  if (d.changes.length) {
    s.paces = d.paces;
    s.paceHistory.push({ date: today, source: 'auto', paces: { ...s.paces }, vdot: s.fitness.vdot,
      changes: d.changes, evidence: d.used.map(u => ({ date: u.date, type: u.type, sec: u.sec })) });
  }
  if (d.slower.length) {
    s.proposals = (s.proposals || []).filter(p => p.type !== 'slower-pace');
    s.proposals.push({ id: 'slower-' + today, type: 'slower-pace', changes: d.slower, reason: 'Recent hard efforts point to slower paces than the current ones.' });
  }
  s.rev += 1; s.updated = new Date().toISOString().slice(0, 19);
  return s;
}

return { effortVdots, decide, apply, mmss };
});
