// Heat model, detection rule, tickets and repairs. No drawing in here.
// Every number is illustrative. Time is in hours, temperature in Celsius.
export const SCAN = 5 / 60; // one camera scan every 5 minutes
export const ZONES = {
  belt:    { name: 'Belt edge',          base: 7,  rise: 42, grow: 120, shape: 1.4, tau: .4, unit: 'the clean edge of the same belt',
    job: 'Track the belt back to center and check the side guide', harm: 'The edge frays and the belt tears', cause: 'Belt not aligned' },
  fold:    { name: 'Belt fold',          base: 7,  rise: 48, grow: 84,  shape: 1.3, tau: .3, unit: 'the flat belt beside it',
    job: 'Stop in the planned window, flatten the belt and check its tracking', harm: 'The fold jams and rips the belt', cause: 'Belt folded over' },
  motor:   { name: 'Drive motor',        base: 26, rise: 38, grow: 168, shape: 1.4, tau: 1.5, unit: 'the matching motor at the other end',
    job: 'Align the motor with the drive shaft and check the bearing', harm: 'The bearing seizes and the line stops', cause: 'Motor not aligned' },
  cabinet: { name: 'Electrical cabinet', base: 14, rise: 45, grow: 96,  shape: 1.4, tau: .5, unit: 'the two terminals beside it',
    job: 'Power off, tighten the terminal, inspect the wire', harm: 'The connection burns and trips the line', cause: 'Loose terminal' },
  fluid:   { name: 'Belt surface',       base: 3,  rise: -11, grow: 3,   shape: .4,  tau: .1, unit: 'the dry belt around it',
    job: 'Stop at the next gap, wipe the belt, find the leak', harm: 'Parcels slip and the belt loses grip', cause: 'Fluid on the belt' },
  cell:    { name: 'Singulator belt',    base: 9,  rise: 40, grow: 110, shape: 1.4, tau: .5, unit: 'the small belts around it', extra: true,
    job: 'Swap the small belt module, it lifts out in one piece', harm: 'Parcels turn sideways and jam the singulator', cause: 'Singulator belt dragging' },
  carrier: { name: 'Sorter carrier',     base: 8,  rise: 44, grow: 130, shape: 1.4, tau: .6, unit: 'the carriers before and after it', extra: true,
    job: 'Take this carrier out at the service point and change the wheel', harm: 'The wheel locks and the whole loop stops', cause: 'Carrier wheel worn' },
};
export const IDS = Object.keys(ZONES);
export const CORE = IDS.filter(id => !ZONES[id].extra); // the problems of the original pilot
export const SLOW = CORE.filter(id => id !== 'fluid');
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r());
export const ambient = h => 22 + 4 * Math.sin((h - 9) / 24 * 6.28318);
export const load = h => .62 + .33 * Math.sin((h - 12) / 24 * 6.28318);
// Cold problems move the reading less, so they get half the limit.
export const limitFor = (id, thr) => ZONES[id].rise < 0 ? -thr / 2 : thr;
const over = (id, dev, thr) => ZONES[id].rise < 0 ? dev <= -thr / 2 : dev >= thr;
export const severity = (id, age) => Math.min(1, Math.max(0, age / ZONES[id].grow) ** ZONES[id].shape);

export class Line {
  constructor({ seed = 1, thr = 8, persist = 5, watching = true } = {}) {
    Object.assign(this, { r: rng(seed), thr, persist, watching, online: true, t: 8, acc: 0, tickets: [], queue: [], log: [], stopped: null, lost: 0, planned: 0, ignored: 0 });
    this.z = {}; for (const id of IDS) { const n = this.normal(id); this.z[id] = { heat: n, temp: ambient(8) + n, twin: ambient(8) + n, dev: 0, count: 0, hist: [], start: null, sev: 0, warm: 0, warmAmp: 0, ticket: null, fixAt: null }; }
  }
  normal(id) { return ZONES[id].base * (id === 'fluid' ? 1 : .5 + .5 * load(this.t)); }
  inject(id) { const z = this.z[id]; if (z.start === null && !this.stopped) { z.start = this.t; return true; } return false; }
  passWarm(id = 'belt', scans = 1, amp = 22) { this.z[id].warm = scans; this.z[id].warmAmp = amp; }
  step(h) { this.acc += h; while (this.acc >= SCAN) { this.acc -= SCAN; this.scan(); } }
  scan() {
    this.t += SCAN; const t = this.t;
    if (this.stopped) { this.lost += SCAN; if (t >= this.stopped.until) { this.repair(this.stopped.id, 'after the breakdown'); this.stopped = null; } }
    for (const id of IDS) {
      const Z = ZONES[id], z = this.z[id], n = this.normal(id);
      z.sev = z.start === null ? 0 : severity(id, t - z.start);
      const target = n + z.sev * Z.rise * (id === 'fluid' ? 1 : .6 + .4 * load(t));
      z.heat += (target - z.heat) * (1 - Math.exp(-SCAN / Z.tau));
      let extra = 0; if (z.warm > 0) { extra = z.warmAmp; z.warm--; }
      z.temp = ambient(t) + z.heat + extra + gauss(this.r) * .4; z.twin = ambient(t) + n + gauss(this.r) * .4;
      z.dev = z.temp - z.twin; z.hist.push([t, z.temp, z.twin]); if (z.hist.length > 1200) z.hist.shift();
      if (this.watching) this.judge(id, z, t, extra);
      if (z.fixAt !== null && t >= z.fixAt && !this.stopped) { this.planned += id === 'fluid' ? .1 : .75; this.repair(id, 'in a planned window'); }
      if (z.start !== null && z.sev >= 1 && !this.stopped) { this.stopped = { id, until: t + (id === 'fluid' ? .75 : 4) }; this.say(`Line stopped. ${Z.harm}.`, 'bad'); }
    }
    if (this.online) while (this.queue.length) { const k = this.queue.shift(); k.sent = t; }
  }
  judge(id, z, t, extra) {
    if (over(id, z.dev, this.thr)) z.count++;
    else { if (z.count && z.count < this.persist && !z.ticket && z.start === null) { this.ignored++; this.say('Something warm passed by. It was gone on the next scan, so no ticket.', 'ok'); } z.count = 0; }
    const k = z.ticket;
    if (k && !k.closed) {
      k.peak = Math.abs(z.dev) > Math.abs(k.peak) ? z.dev : k.peak; k.level = level(id, k.peak, this.thr);
      if (k.fixed && !over(id, z.dev * 1.8, this.thr)) { if (++k.calm >= 6) { k.closed = t; z.ticket = null; this.say(`Ticket ${k.no} closed. The temperature is back to normal.`, 'ok'); } } else k.calm = 0;
    } else if (z.count >= this.persist && !this.stopped) {
      const nk = { no: 101 + this.tickets.length, id, opened: t, sent: null, dev: z.dev, peak: z.dev, temp: z.temp, twin: z.twin, level: level(id, z.dev, this.thr), job: ZONES[id].job, asset: ZONES[id].name, fixed: null, closed: null, calm: 0 };
      this.tickets.push(nk); z.ticket = nk; this.queue.push(nk);
      // slow faults wait for the next 2 AM window at least 12 hours away, a spill is cleaned within the hour
      z.fixAt = id === 'fluid' ? t + .75 : Math.ceil((t + 12 - 2) / 24) * 24 + 2; nk.due = z.fixAt;
      this.say(`Ticket ${nk.no}: ${ZONES[id].name.toLowerCase()} is ${Math.abs(z.dev).toFixed(0)} °C ${z.dev < 0 ? 'cooler' : 'hotter'} than ${ZONES[id].unit}.`, 'warn');
    }
  }
  repair(id, how) { const z = this.z[id]; z.start = null; z.sev = 0; z.fixAt = null; if (z.ticket) { z.ticket.fixed = this.t; z.ticket.how = how; } this.say(`${ZONES[id].name} repaired ${how}.`, 'ok'); }
  say(text, kind) { this.log.push({ t: this.t, text, kind }); if (this.log.length > 60) this.log.shift(); }
}
export const level = (id, dev, thr) => { if (id === 'fluid') return 'Now'; const x = Math.abs(dev) / thr; return x < 1.8 ? 'Plan' : x < 3 ? 'Soon' : 'Now'; };

// ---- 60 simulated days, used to choose the alarm limit ----
export const STUDY = { days: 60, faults: [{ id: 'belt', day: 9 }, { id: 'fold', day: 27 }, { id: 'motor', day: 17 }, { id: 'fluid', day: 34.4 }, { id: 'cabinet', day: 45 }] };
export function makeStudy(seed = 5) {
  const r = rng(seed), n = Math.round(STUDY.days * 24 / SCAN), dev = { heat: {} };
  for (const id of CORE) {
    const Z = ZONES[id], a = new Float32Array(n), q = new Float32Array(n), f = STUDY.faults.find(f => f.id === id), t0 = f.day * 24, t1 = t0 + Z.grow; let heat = 0;
    for (let i = 0; i < n; i++) {
      const t = i * SCAN, sev = t < t0 || t > t1 ? 0 : severity(id, t - t0);
      heat += (sev * Z.rise * (id === 'fluid' ? 1 : .6 + .4 * load(t)) - heat) * (1 - Math.exp(-SCAN / Z.tau));
      q[i] = heat; a[i] = heat + gauss(r) * .55 + 1.3 * Math.sin(t / 37 + id.length); // two machines are never perfectly alike
    }
    // people, warm parcels and sunlight crossing the picture
    const bumps = { belt: 26, fold: 9, motor: 8, cabinet: 5, fluid: 22 }[id];
    for (let b = 0; b < bumps; b++) { const at = Math.floor(r() * (n - 12)), len = 1 + Math.floor(r() ** 3 * 5), amp = (6 + r() * 18) * (id === 'fluid' ? -.45 : 1); for (let k = 0; k < len; k++) a[at + k] += amp; }
    dev[id] = a; dev.heat[id] = q;
  }
  return dev;
}
export function runStudy(dev, thr, persist) {
  const out = { tickets: [], found: 0, falseCount: 0, warn: {} };
  for (const id of CORE) {
    const f = STUDY.faults.find(f => f.id === id), t0 = f.day * 24, t1 = t0 + ZONES[id].grow, a = dev[id]; let c = 0, open = false, calm = 0, hit = false;
    for (let i = 0; i < a.length; i++) {
      const t = i * SCAN, o = over(id, a[i], thr), inside = t >= t0 && t <= t1 && Math.abs(dev.heat[id][i]) > .4 * Math.abs(limitFor(id, thr)); // a passer-by during a fault is still a false ticket
      if (o) { c++; calm = 0; } else { c = 0; if (open && ++calm > 12) open = false; }
      if (c >= persist && !open) { open = true;
        if (inside) { if (!hit) { hit = true; out.found++; out.warn[id] = t1 - t; out.tickets.push({ id, t, real: true }); } }
        else { out.falseCount++; out.tickets.push({ id, t, real: false }); } }
    }
  }
  return out;
}

// ---- acceptance tests that really run on this model ----
const run = (l, h) => { const n = Math.round(h / SCAN); for (let i = 0; i < n; i++) l.scan(); };
const until = (l, id, max) => { const t = l.t; while (l.t - t < max) { l.scan(); if (l.z[id].ticket) return l.t - t; } return null; };
export const TESTS = {
  fat: [
    { req: 'R1', name: 'Known heat source', ask: 'Average reading within 2 °C of a reference', go() { const l = new Line({ seed: 3 }); let e = 0; for (let i = 0; i < 200; i++) { l.scan(); e += l.z.motor.temp - ambient(l.t) - l.z.motor.heat; } e = Math.abs(e / 200); return [e < 2, `${e.toFixed(2)} °C off`]; } },
    { req: 'R2', name: 'Loose terminal', ask: 'Ticket before the terminal is 15 °C hotter', go() { const l = new Line({ seed: 4 }); l.inject('cabinet'); const h = until(l, 'cabinet', 96), d = h === null ? 99 : l.z.cabinet.ticket.dev; return [d < 15, h === null ? 'No ticket' : `Ticket at ${d.toFixed(1)} °C`]; } },
    { req: 'R3', name: 'Warm parcels', ask: '20 warm parcels pass, no tickets', go() { const l = new Line({ seed: 5 }); for (let i = 0; i < 20; i++) { l.passWarm(); run(l, 1); } return [l.tickets.length === 0, `${l.tickets.length} tickets`]; } },
    { req: 'R4', name: 'MES connection lost', ask: 'Tickets wait and reach the MES when it returns', go() { const l = new Line({ seed: 6 }); l.online = false; l.inject('fluid'); until(l, 'fluid', 3); const w = l.queue.length; l.online = true; run(l, .2); return [w === 1 && l.tickets.every(k => k.sent), `${w} waiting, ${l.tickets.filter(k => k.sent).length} sent`]; } },
  ],
  sat: [
    { req: 'R3', name: 'Seven normal days', ask: 'Hot afternoons and peak hours, no tickets', go() { const l = new Line({ seed: 7 }); run(l, 168); return [l.tickets.length === 0, `${l.tickets.length} tickets in 7 days`]; } },
    { req: 'R5', name: 'Spill on a moving belt', ask: 'Ticket within 60 minutes', go() { const l = new Line({ seed: 8 }); l.inject('fluid'); const h = until(l, 'fluid', 3); return [h !== null && h <= 1, h === null ? 'No ticket' : `${Math.round(h * 60)} minutes`]; } },
    { req: 'R6', name: 'Early warning', ask: 'Each slow fault found 48 hours before failure', go() { let m = 999; for (const id of SLOW) { const l = new Line({ seed: 9 }); l.inject(id); const h = until(l, id, ZONES[id].grow); m = Math.min(m, h === null ? 0 : ZONES[id].grow - h); } return [m >= 48, `At least ${Math.floor(m)} hours`]; } },
    { req: 'R7', name: 'Proof of repair', ask: 'Ticket closes only after the heat is gone', go() { const l = new Line({ seed: 10 }); l.inject('motor'); run(l, 168); const k = l.tickets[0]; return [!!k && !!k.closed && k.closed > k.fixed && l.lost === 0, k?.closed ? `Closed ${((k.closed - k.fixed)).toFixed(1)} hours after repair` : 'Still open']; } },
  ],
};

// ---- money, sample figures only ----
export function money({ stops, hours, cost, caught, price, yearly, discount, hold }) {
  const p = price * (1 - discount / 100), saved = stops * caught / 100 * hours * cost, net = saved - yearly;
  return { price: p, saved, net, months: net > 0 ? p / net * 12 : null, three: net * 3 - p, hold: p * hold / 100 };
}
