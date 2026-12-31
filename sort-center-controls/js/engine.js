// The year model. No drawing. Same seed = same breakdowns, so two plans can be compared fairly.
export const WEEKS = 52;
export const FREEZE = 45;   // first week with no changes allowed
const SUMMER = [28, 29], HOURS_FREE = 215, ONE_MAX = 130, SWITCH = 0.1;
export const SITES = [
  { id: 1, area: 'Boston area', old: true, crew: 5, rate: 1.15 }, { id: 2, area: 'Boston area', crew: 5, rate: 1.1 },
  { id: 3, area: 'Boston area', crew: 4, rate: .9 }, { id: 4, area: 'Boston area', old: true, crew: 5, rate: 1.1 },
  { id: 5, area: 'Boston area', crew: 4, rate: .85 }, { id: 6, area: 'Canada', crew: 5, rate: 1.1 },
  { id: 7, area: 'Canada', old: true, crew: 4, rate: 1.05 }, { id: 8, area: 'Canada', crew: 5, rate: 1 },
  { id: 9, area: 'Canada', crew: 4, rate: .9 }, { id: 10, area: 'Canada', crew: 4, rate: .85 }];
export const TEAM = SITES.reduce((a, s) => a + s.crew, 0);
// hours = team hours to finish at all sites
export const PROJECTS = [
  { key: 'base', name: 'Know what we have', hours: 700 },
  { key: 'help', name: 'One team on call', hours: 350 },
  { key: 'spares', name: 'Share the spare parts', hours: 500 },
  { key: 'jams', name: 'Fix the worst jams', hours: 1200 },
  { key: 'skills', name: 'Two people for every skill', hours: 1400 },
  { key: 'plc', name: 'Replace the old controllers', hours: 1300 }];
export const KEYS = PROJECTS.map(p => p.key);
// share of breakdowns, minutes to fix, chance the shift is stuck, chance the part is missing
const KINDS = { jam: [.46, 18, .05, 0], sensor: [.2, 25, .22, .15], drive: [.19, 50, .28, .35], controller: [.15, 60, .5, .3] };
export const KIND_NAME = { jam: 'Parcel jam', sensor: 'Dead sensor', drive: 'Drive fault', controller: 'Controller down' };
export const load = w => w >= 47 ? 1.5 : SUMMER.includes(w) ? 1.35 : 1;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function makeEvents(seed = 5) {
  const r = rng(seed * 7919), out = [];
  for (let w = 1; w <= WEEKS; w++) for (const s of SITES) {
    let L = Math.exp(-1.7 * load(w) * s.rate), p = r(), n = 0; while (p > L) { p *= r(); n++; }
    for (let i = 0; i < n; i++) {
      let u = r(), kind = 'controller'; for (const k of ['jam', 'sensor', 'drive']) { if (u < KINDS[k][0]) { kind = k; break; } u -= KINDS[k][0]; }
      out.push({ week: w, at: r(), site: s.id, kind, uGone: r(), uStuck: r(), uPart: r(), spread: .6 + r() * .8 });
      if (kind === 'controller' && s.old && r() < .8) out.push({ week: w, at: r(), site: s.id, kind, extra: 1, uGone: r(), uStuck: r(), uPart: r(), spread: .6 + r() * .8 });
    }
  }
  return out.sort((a, b) => a.week + a.at - b.week - b.at);
}
// A project lands site by site. Site n has it once n tenths of the hours are spent.
const has = (done, key, site) => done[key] * 10 >= site - 1e-9;
const plcHas = (done, site) => { const i = SITES.filter(s => s.old).findIndex(s => s.id === site); return i >= 0 && done.plc * 3 >= i + 1 - 1e-9; };
export function minutes(e, done) {
  const [, fix, stuck, part] = KINDS[e.kind], skills = has(done, 'skills', e.site);
  if (e.kind === 'jam' && has(done, 'jams', e.site) && e.uGone < .55) return null;
  if (e.kind === 'controller' && plcHas(done, e.site) && e.uGone < .7) return null;
  const m = { fix: fix * e.spread, help: 0, part: 0, restore: 0 };
  if (e.uStuck < stuck * (skills ? .4 : 1)) m.help = has(done, 'help', e.site) ? 25 : 150;
  if (e.uPart < part) m.part = has(done, 'spares', e.site) ? 120 : 480;
  if (e.kind === 'controller') m.restore = has(done, 'base', e.site) ? 20 : 150;
  m.total = m.fix + m.help + m.part + m.restore; return m;
}
// The worst night: nobody on shift can fix it, and the part is missing if this kind needs one
export function worst(kind, plan) {
  const [, fix, , part] = KINDS[kind], c = kind === 'controller';
  const m = { fix, help: plan ? 25 : 150, part: part ? plan ? 120 : 480 : 0, restore: c ? plan ? 20 : 150 : 0 }; m.total = m.fix + m.help + m.part + m.restore; return m;
}
// wip = projects at once (0 = no program), order = keys, first one starts first
export function runYear({ seed = 5, wip = 2, order = KEYS } = {}) {
  const ev = makeEvents(seed), done = Object.fromEntries(KEYS.map(k => [k, 0])), spent = { ...done };
  const start = {}, end = {}, weeks = [], log = []; let i = 0, total = 0;
  for (let w = 1; w <= WEEKS; w++) {
    let lost = 0; const per = {};
    for (; i < ev.length && ev[i].week === w; i++) { const m = minutes(ev[i], done); if (!m) continue; lost += m.total / 60; per[ev[i].site] = (per[ev[i].site] || 0) + m.total / 60; log.push({ ...ev[i], m }); }
    total += lost;
    const open = order.filter(k => done[k] < 1).slice(0, wip);
    let free = w >= FREEZE ? 0 : Math.max(40, HOURS_FREE - 1.5 * lost) * (SUMMER.includes(w) ? .4 : 1);
    if (open.length) {
      free *= Math.max(.3, 1 - SWITCH * (open.length - 1));
      const each = Math.min(ONE_MAX, free / open.length);
      if (free > 0) for (const k of open) { start[k] ??= w; spent[k] += each; done[k] = Math.min(1, spent[k] / PROJECTS.find(p => p.key === k).hours); if (done[k] === 1) end[k] = w; }
    }
    weeks.push({ w, lost, total, per, done: { ...done }, count: log.length });
  }
  return { weeks, log, start, end, total, finished: Object.keys(end).length };
}
// Moving work from one controller to a new one inside a 24 hour window with no sort
export const CUT = { window: 24, back: 5, spare: 2, steps: [['Lock out and prove it is dead', 1], ['Last backup, photos, labels', 1.5], ['Swap the controller', 3], ['Check every signal', 4], ['Run empty', 2], ['Run 500 test parcels', 2]] };
export function cutover(late = 0) {
  let t = 0; const steps = CUT.steps.map(([name, h], i) => { const d = h + (i === 3 ? late : 0), s = { name, from: t, to: t + d }; t += d; return s; });
  const decide = CUT.window - CUT.back - CUT.spare;           // last hour the old controller can still be back in time
  return { steps, ready: t, decide, go: t <= decide, room: decide - t };
}
