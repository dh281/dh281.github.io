// The traffic brain. No drawing here, so it can be tested alone.
//
// Floor: a grid of squares. One tick = one second = one square driven.
// 1. Every robot plans its whole job (drive under a pallet, wrapper if needed, set it down) in space AND time,
//    around everything already booked. A job always ends on a spot where the robot may rest for good.
// 2. The bookings become a waiting line per square. Robots follow the ORDER of the line, not the clock.
//    So one late robot makes others wait, but never makes two robots meet.
const W = 28, H = 15, CELL = 1.4, WALK_X = 14, WALK_Y = 11; // rows 12 to 14 belong to the arms and the conveyor
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const LIFT = 2, WRAP = 12, BOXES = 12, ARM = 4, REST = 1e6;
const N = W * H, HORIZON = 420;
const id = (x, y) => y * W + x, cx = c => c % W, cy = c => (c / W) | 0;

const row = (xs, ys, type) => ys.flatMap(y => xs.map(x => ({ x, y, type, cell: id(x, y) })));
// Every place a pallet can stand. Loaded robots never pass through one, empty robots may pass under the buffer.
const PLACES = [...row([2, 4, 6, 8], [0], 'in'), ...row([19, 21, 23, 25], [0], 'out'), ...row([8, 9, 10, 11, 17, 18, 19, 20], [5, 6], 'buffer'), ...row([2, 6, 8, 12], [12], 'unload'), ...row([16, 20, 22, 26], [12], 'load')];
const ARMS = [{ x: 4, type: 'unload' }, { x: 10, type: 'unload' }, { x: 18, type: 'load' }, { x: 24, type: 'load' }];
const WRAPPER = id(22, 3), PARKS = [1, 3, 5, 7, 9, 11].flatMap(y => [id(0, y), id(27, y)]), MACHINE = 14;
const isSlot = new Uint8Array(N), isEnd = new Uint8Array(N), wall = new Uint8Array(N);
for (const q of PLACES) { isEnd[q.cell] = 1; if (q.type === 'buffer') isSlot[q.cell] = 1; } [WRAPPER, ...PARKS].forEach(c => isEnd[c] = 1);
for (let x = 0; x < W; x++) for (let y = 12; y < H; y++) if (!isEnd[id(x, y)]) wall[id(x, y)] = 1; wall[id(21, 3)] = wall[id(23, 3)] = 1;
const isFloor = c => !isEnd[c] && !wall[c];

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const step = (c, d) => { const x = cx(c) + DX[d], y = cy(c) + DY[d]; return x < 0 || y < 0 || x >= W || y >= H ? -1 : id(x, y); };

class Heap { // smallest f first, then the one with the least left to do
  constructor() { this.a = []; }
  less(p, q) { return p.f < q.f || (p.f === q.f && p.m < q.m); }
  push(v) { const a = this.a; let i = a.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (!this.less(v, a[p])) break; a[i] = a[p]; i = p; } a[i] = v; }
  pop() { const a = this.a, top = a[0], v = a.pop(); if (a.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= a.length) break; if (k + 1 < a.length && this.less(a[k + 1], a[k])) k++; if (!this.less(a[k], v)) break; a[i] = a[k]; i = k; } a[i] = v; } return top; }
  get size() { return this.a.length; }
}

class Fleet {
  constructor({ robots = 12, seed = 7 } = {}) {
    this.rand = rng(seed); this.time = 0; this.done = 0; this.agents = []; this.walks = 0;
    this.line = Array.from({ length: N }, () => []);   // bookings per square, first in line first
    this.closed = new Set(); this.maps = new Map(); this.target = 0; this.retry = 0;
    this.places = PLACES.map(q => ({ ...q, pallet: null, coming: false, t: 3 + 12 * this.rand() })); this.at = new Map(this.places.map(q => [q.cell, q])); this.nextId = 1; this.pallets = [];
    for (const q of this.places) { if (q.type === 'unload') this.put(q, 'full', q.x % 4 ? BOXES : 5); if (q.type === 'load') this.put(q, 'empty', q.x % 4 ? 0 : 4); if (q.type === 'buffer' && q.x < 11 && q.y === 5) this.put(q, 'full', BOXES); if (q.type === 'buffer' && q.x > 16 && (q.x + q.y) % 2) this.put(q, 'empty', 0); if (q.type === 'in') this.put(q, 'full', BOXES); }
    this.arms = ARMS.map((a, i) => ({ ...a, no: i + 1, places: this.places.filter(q => q.type === a.type && Math.abs(q.x - a.x) === 2), phase: 'wait', t: 0, dur: 1, place: null, box: null, busy: 0, cycles: 0 }));
    this.belt = []; this.boxId = 1; this.boxes = 0; this.reused = 0; this.boxLog = [];
    this.setSize(robots);
  }
  get robots() { return this.agents.filter(a => !a.walker); }

  setSize(n) {
    this.target = n; const live = this.robots.filter(r => !r.leaving);
    for (let k = live.length; k > n; k--) live[k - 1].leaving = true;
    for (const r of this.robots) if (r.leaving && this.robots.filter(q => !q.leaving).length < n) r.leaving = false;
    for (let k = this.robots.filter(r => !r.leaving).length; k < n; k++) {
      const spots = PARKS.filter(c => !this.line[c].length);
      if (!spots.length) break;
      const c = spots[0 | this.rand() * spots.length], used = new Set(this.robots.map(r => r.no));
      let no = 1; while (used.has(no)) no++;
      const a = { no, cell: c, dir: 0, plan: [], p: 0, dur: 0, v0: 0, v1: 0, battery: .45 + .55 * this.rand(), hold: 0, load: null, job: null, state: 'charging', low: false, x: cx(c), y: cy(c), h: 0, lift: 0, wait: 0, trips: 0 };
      a.visit = { a, t: 0 }; this.line[c].push(a.visit); this.agents.push(a);
    }
  }

  // ---- what is booked, played forward from now ----
  forecast() {
    const occ = new Uint8Array(N * (HORIZON + 60)), last = new Int32Array(N).fill(-1), rest = new Int32Array(N).fill(REST), at = new Int32Array(N);
    const mark = (c, t) => { occ[t * N + c] = 1; if (t > last[c]) last[c] = t; };
    const s = this.agents.map(a => ({ a, i: a.plan.length && a.p > 0 ? 1 : 0, left: Math.ceil((a.plan.length && a.p > 0 ? a.dur - a.p : 0) + a.hold - 1e-6), cur: a.plan.length && a.p > 0 ? a.plan[0] : null, cell: a.cell }));
    let t = 0, open = s.length;
    for (; t < HORIZON && open; t++) {
      for (const q of s) if (q.cur && q.left <= 0) { if (q.cur.to != null) { at[q.cell]++; q.cell = q.cur.to; } q.cur = null; }
      for (const q of s) {
        if (q.over || q.left > 0 && !q.cur) { if (!q.over) { mark(q.cell, t); q.left--; } continue; }
        while (!q.cur && q.i < q.a.plan.length) {
          const k = q.a.plan[q.i];
          if (k.to != null && this.line[k.to][at[k.to]] !== k.visit) break;
          if (k.visit) k.visit.t = t; q.cur = k; q.left = k.dur; q.i++;
        }
        if (!q.cur && q.i >= q.a.plan.length) { q.over = true; open--; if (q.a.walker) at[q.cell]++; else rest[q.cell] = t; continue; }
        if (q.cell >= 0) mark(q.cell, t); if (q.cur) { if (q.cur.to != null) mark(q.cur.to, t); q.left--; }
      }
    }
    return { free: (c, t0, n = 1) => { if (t0 + n > rest[c]) return false; for (let k = 0; k < n; k++) if (t0 + k >= 0 && occ[(t0 + k) * N + c]) return false; return true; }, last, rest, ok: !open };
  }

  // ---- distance to a goal on an empty floor, turns included ----
  map(goal, loaded, own = -1) {
    const key = goal + '|' + loaded + '|' + own; let d = this.maps.get(key); if (d) return d;
    d = new Uint16Array(N * 4).fill(9999); const q = []; for (let k = 0; k < 4; k++) { d[goal * 4 + k] = 0; q.push(goal * 4 + k); }
    for (let i = 0; i < q.length; i++) {
      const s = q[i], c = s >> 2, h = s & 3, v = d[s] + 1, put = n => { if (d[n] > v) { d[n] = v; q.push(n); } };
      put(c * 4 + ((h + 1) & 3)); put(c * 4 + ((h + 3) & 3));
      const b = step(c, (h + 2) & 3); if (b >= 0 && this.may(b, loaded, goal, own)) put(b * 4 + h);
    }
    this.maps.set(key, d); return d;
  }
  // An empty robot fits under standing pallets. A carried pallet needs an open square.
  may(c, loaded, goal, own) { if (this.closed.has(c) || wall[c]) return false; if (c === goal || c === own || !isEnd[c]) return true; return !loaded && isSlot[c] === 1; }

  // ---- plan one whole job through space and time ----
  search(a, legs, F = this.forecast()) { // legs: [{goal, loaded, own, act, dur, final}]
    if (!F.ok) return null; const was = F.rest[a.cell]; F.rest[a.cell] = REST; const out = this.explore(a, legs, F); F.rest[a.cell] = was; return out; // nobody else has booked the square a robot rests on
  }
  explore(a, legs, F) {
    const free = F.free;
    const maps = legs.map(l => this.map(l.goal, l.loaded, l.own)), tail = [];
    for (let i = legs.length - 1, sum = 0; i >= 0; i--) { sum += legs[i].dur; tail[i] = sum; let m = 0; if (i) { m = 9999; for (let k = 0; k < 4; k++) m = Math.min(m, maps[i][legs[i - 1].goal * 4 + k]); } sum += m; }
    // When can each stop really start? Knowing this early keeps the search from trying hopeless arrivals.
    const gap = legs.map(l => { const g = new Uint16Array(HORIZON + 2).fill(9999); for (let t = HORIZON; t >= 0; t--) g[t] = free(l.goal, t, l.dur) && (!l.final || F.last[l.goal] < t) ? t : g[t + 1]; return g; });
    const seen = new Set(), open = new Heap(), add = (c, h, g, t, from, act) => { const m = maps[g] ? maps[g][c * 4 + h] : 0; if (m >= 9999 || t > HORIZON - 40) return; const k = ((t * 4 + g) * 4 + h) * N + c; if (seen.has(k)) return; seen.add(k); open.push({ c, h, g, t, f: g < legs.length ? gap[g][Math.min(HORIZON, t + m)] + tail[g] + m + tail[g] : t, m: m + (tail[g] || 0), from, act }); }; // work left counts twice: a good plan now beats a perfect one later
    add(a.cell, a.dir, 0, 0, null, null);
    for (let n = 0; open.size && n < 12000; n++) {
      const s = open.pop(), L = legs[s.g];
      if (!L) { const out = []; for (let q = s; q.from; q = q.from) if (q.act) out.push({ ...q.act, t0: q.from.t }); return out.reverse(); }
      if (s.c === L.goal && free(s.c, s.t, L.dur) && (!L.final || F.last[s.c] < s.t)) add(s.c, s.h, s.g + 1, s.t + L.dur, s, { type: L.act, dur: L.dur });
      if (free(s.c, s.t, 1)) {
        add(s.c, s.h, s.g, s.t + 1, s, null);
        add(s.c, (s.h + 1) & 3, s.g, s.t + 1, s, { type: 'turn', by: 1, dur: 1 }); add(s.c, (s.h + 3) & 3, s.g, s.t + 1, s, { type: 'turn', by: -1, dur: 1 });
        const b = step(s.c, s.h);
        if (b >= 0 && this.may(b, L.loaded, L.goal, L.own) && free(b, s.t, 1)) add(b, s.h, s.g, s.t + 1, s, { type: 'move', to: b, dur: 1 });
      }
    }
    return null;
  }
  book(a, plan) { // join the line of every square, in the planned order
    this.forecast();
    for (const k of plan) if (k.to != null) {
      const v = k.visit = { a, t: k.t0 }, L = this.line[k.to]; let i = L.length;
      while (i > 0 && L[i - 1].t > v.t && L[i - 1].a !== a && !this.holds(L[i - 1])) i--;
      L.splice(i, 0, v);
    }
    a.plan = plan; a.p = 0;
  }
  holds(v) { return v.a.visit === v || (v.a.plan[0] && v.a.p > 0 && v.a.plan[0].visit === v); }

  // ---- pallets ----
  put(q, kind, n) { const p = { id: this.nextId++, kind, n, place: q, robot: null, slide: 0, wrapped: 0, look: 0 | this.rand() * 4 }; q.pallet = p; this.pallets.push(p); return p; }
  // ---- who does what: every pallet that should move, the most urgent first ----
  jobs(resting) {
    const free = (type, x) => this.places.filter(q => q.type === type && !q.pallet && !q.coming && !resting(q.cell)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    const all = [], ready = q => q.pallet && !q.pallet.robot && !q.pallet.job && !q.pallet.slide, armOf = q => this.arms.find(a => a.places.some(p => p === q || p.cell === q.cell)), starving = q => { const a = armOf(q); return a && !a.places.some(p => p.pallet && !p.pallet.job && (a.type === 'unload' ? p.pallet.n > 0 : p.pallet.kind === 'empty')); };
    const stock = this.places.filter(q => q.type === 'buffer' && (q.coming || q.pallet) && (q.pallet?.kind || q.coming) === 'full').length;
    for (const q of this.places) {
      if (!ready(q)) continue; const p = q.pallet, add = (to, rank, via) => to && all.push({ p, from: q, to, via, rank: rank + (starving(to) || starving(q) ? 3 : 0) });
      if (q.type === 'load' && p.kind === 'done') add(free('out', q.x)[0], 2, WRAPPER);
      else if (q.type === 'unload' && p.kind === 'empty') { const n = free('load', q.x)[0]; add(n || free('buffer', 26)[0], 2); }
      else if (q.type === 'buffer' && p.kind === 'empty') add(free('load', q.x)[0], 1);
      else if (p.kind === 'full' && (q.type === 'in' || q.type === 'buffer')) { const n = free('unload', q.x)[0]; if (n) add(n, q.type === 'in' ? 1.2 : 1); else if (q.type === 'in' && stock < 6) add(free('buffer', 0)[0], .2); }
    }
    return all;
  }
  assign() {
    const resting = me => c => this.agents.some(a => a !== me && !a.walker && a.cell === c && !a.plan.length), goingTo = new Set(this.robots.filter(r => r.job).map(r => r.job.end));
    let F = null, list = null; // one look at the bookings serves every robot in this round
    const idle = this.robots.filter(a => !a.plan.length && a.hold <= 0);
    for (const a of idle) {
      if (a.leaving && PARKS.includes(a.cell)) { this.line[a.cell].shift(); this.agents.splice(this.agents.indexOf(a), 1); continue; }
      if (a.low && a.battery > .9) a.low = false; if (a.battery < .28) a.low = true;
      a.job = null; const others = resting(a);
      if (!a.low && !a.leaving) {
        list = this.jobs(others); let best = null;
        for (const j of list) { if (others(j.from.cell) || goingTo.has(j.to.cell)) continue; const d = this.map(j.from.cell, false, a.cell)[a.cell * 4 + a.dir], v = j.rank - d / 25; if (!best || v > best.v) best = { ...j, v, d }; }
        // somebody closer who is also free takes it
        if (best && !idle.some(b => b !== a && !b.low && !b.leaving && this.map(best.from.cell, false, b.cell)[b.cell * 4 + b.dir] < best.d - 4 && !others(b.cell))) {
          F ||= this.forecast(); const { p, from, to, via } = best;
          const legs = [{ goal: from.cell, loaded: false, own: a.cell, act: 'lift', dur: LIFT }]; if (via != null) legs.push({ goal: via, loaded: true, own: from.cell, act: 'wrap', dur: WRAP }); legs.push({ goal: to.cell, loaded: true, own: via ?? from.cell, act: 'lower', dur: LIFT, final: true });
          const plan = this.search(a, legs, F);
          if (plan) { p.job = a; to.coming = p.kind; a.job = { kind: 'pallet', p, from, to, end: to.cell }; this.book(a, plan); a.state = 'to pallet'; return true; }
        }
      }
      if (PARKS.includes(a.cell)) { a.state = 'charging'; continue; }
      // nothing to carry: get out of the way and charge
      if (a.state !== 'idle') { a.state = 'idle'; a.since = this.time; } if (!a.low && this.time - a.since < 2) continue;
      const spot = PARKS.filter(c => !others(c) && !goingTo.has(c) && !this.closed.has(c)).sort((p, q) => this.map(p, false, a.cell)[a.cell * 4 + a.dir] - this.map(q, false, a.cell)[a.cell * 4 + a.dir])[0];
      const plan = spot != null && this.search(a, [{ goal: spot, loaded: false, own: a.cell, act: 'plug', dur: 1, final: true }], F ||= this.forecast());
      if (plan) { a.job = { kind: 'charge', end: spot }; this.book(a, plan); a.state = 'to charger'; return true; }
    }
    return false;
  }

  // ---- docks, arms and conveyor ----
  hall(dt) {
    for (const q of this.places) {
      const p = q.pallet;
      if (q.type === 'in') { if (!p && !q.coming && (q.t -= dt) < 0) { this.put(q, 'full', BOXES).slide = 1; q.t = 8 + 14 * this.rand(); } else if (p?.slide) p.slide = Math.max(0, p.slide - dt / 5); }
      if (q.type === 'out' && p && !p.robot) { if (!p.slide) q.t -= dt; if (q.t < 0) { p.slide += dt / 5; if (p.slide >= 1) { this.pallets.splice(this.pallets.indexOf(p), 1); q.pallet = null; q.t = 4; } } }
    }
    const B = this.belt; let ahead = 1e9; // boxes roll on until they touch the next one, or an arm wants them
    for (const b of B) {
      const load = this.arms.find(a => a.type === 'load' && Math.abs(b.x - a.x) < .06), last = this.arms[3].x; b.wait = false;
      if (load && (load.x === last || b.held === load || (this.wants(load) && !B.some(o => o !== b && o.held === load)))) { b.x = load.x; b.held = load; b.wait = true; }
      else { b.held = null; b.x = Math.min(b.x + dt * 1.1, ahead - .62); } ahead = b.x; if (b.x > MACHINE) b.made = true;
    }
    for (const a of this.arms) {
      const unload = a.type === 'unload'; a.t += dt; if (a.phase !== 'wait') a.busy += dt;
      if (a.phase === 'wait') {
        const good = q => q.pallet && !q.pallet.robot && !q.pallet.job && (unload ? q.pallet.n > 0 : q.pallet.kind === 'empty'); // a pallet somebody comes for is left alone
        if (!a.place || !good(a.place)) a.place = a.places.filter(good).sort((p, q) => unload ? p.pallet.n - q.pallet.n : q.pallet.n - p.pallet.n)[0] || null;
        if (a.place && (unload || B.some(b => b.held === a))) { a.phase = 'take'; a.t = 0; a.dur = ARM * .45; a.place.pallet.busy = true; }
      } else if (a.t >= a.dur) {
        if (a.phase === 'take') {
          if (unload) { a.box = { id: this.boxId++, look: (a.place.pallet.id + a.place.pallet.n) % 4, made: false }; a.index = --a.place.pallet.n; if (!a.place.pallet.n) { a.place.pallet.kind = 'empty'; a.place.pallet.busy = false; } }
          else { const b = B.find(b => b.held === a); B.splice(B.indexOf(b), 1); a.box = b; a.index = a.place.pallet.n; }
          a.phase = 'put'; a.t = 0; a.dur = ARM * .55;
        } else if (unload) { if (B.some(b => Math.abs(b.x - a.x) < .66)) { a.busy -= dt; a.t = a.dur; continue; } a.box.x = a.x; const i = B.findIndex(b => b.x < a.x); B.splice(i < 0 ? B.length : i, 0, a.box); a.box = null; a.phase = 'wait'; a.cycles++; }
        else { const p = a.place.pallet; p.n++; a.box = null; a.phase = 'wait'; a.cycles++; this.boxes++; this.boxLog.push(this.time); if (this.boxLog.length > 900) this.boxLog.shift(); if (p.n >= BOXES) { p.kind = 'done'; p.busy = false; } }
      }
    }
  }
  wants(a) { return (a.phase === 'wait' || (a.phase === 'put' && a.dur - a.t < .8)) && a.places.some(q => q.pallet && !q.pallet.job && q.pallet.kind === 'empty' && q.pallet.n + (a.phase === 'put' && q === a.place ? 1 : 0) < BOXES); }

  // ---- things a visitor can do ----
  walk() { // a person books the walkway like everybody else, with one second of space on both sides
    if (this.agents.some(a => a.walker)) return -1;
    const F = this.forecast(), cells = Array.from({ length: WALK_Y + 1 }, (_, i) => id(WALK_X, WALK_Y - i));
    for (let t = 2; t < HORIZON - 40; t++) if (cells.every((c, i) => F.free(c, t + i - 1, 4))) {
      const a = { walker: true, no: 0, cell: -1, dir: 3, p: 0, v0: 0, v1: 0, hold: 0, x: WALK_X, y: WALK_Y + 1, h: 3, plan: [], visit: null, state: 'walking' };
      this.agents.push(a); this.book(a, cells.map((c, i) => ({ type: 'move', to: c, dur: 1, t0: t + i })).concat({ type: 'exit', dur: 1, t0: t + WALK_Y + 1 })); return t;
    }
    return -1;
  }
  close(c) { // only if every pallet place and charger can still be reached with a load
    if (this.closed.has(c)) { this.closed.delete(c); this.maps.clear(); return 'open'; }
    if (!isFloor(c) || cx(c) === WALK_X) return 'no';
    this.closed.add(c); let start = -1; for (let i = 0; i < N && start < 0; i++) if (isFloor(i) && !this.closed.has(i)) start = i;
    const seen = new Set([start]), q = [start];
    for (const s of q) for (let d = 0; d < 4; d++) { const n = step(s, d); if (n >= 0 && !wall[n] && !this.closed.has(n) && !seen.has(n)) { seen.add(n); if (!isEnd[n]) q.push(n); } }
    if (seen.size < wall.reduce((n, w) => n - w, N) - this.closed.size) { this.closed.delete(c); return 'cut'; }
    this.maps.clear(); return 'closed';
  }
  block(a, s = 8) { a.hold = Math.max(a.hold, s); }

  // ---- time ----
  tick(dt) {
    this.time += dt; this.hall(dt);
    for (const a of [...this.agents]) {
      if (a.hold > 0) { a.hold = Math.max(0, a.hold - dt); a.wait += dt; continue; }
      if (!a.walker) { if (a.state === 'charging') a.battery = Math.min(1, a.battery + dt / 150); else a.battery = Math.max(.03, a.battery - dt * (a.plan.length ? 1 / 1300 : 1 / 9000)); }
      let left = dt;
      while (left > 1e-9 && a.plan.length) {
        const k = a.plan[0];
        if (a.p === 0) {
          if (k.to != null && this.line[k.to][0] !== k.visit) { a.wait += left; a.v1 = 0; break; }
          this.begin(a, k);
        }
        const use = Math.min(left, a.dur - a.p); a.p += use; left -= use; this.pose(a, k);
        if (a.p >= a.dur - 1e-9) { this.finish(a, k); a.plan.shift(); a.p = 0; }
      }
    }
    if ((this.retry -= dt) <= 0) this.retry = this.assign() ? .05 : .5;
  }
  begin(a, k) {
    a.dur = k.dur; a.v0 = a.v1; a.v1 = 0; a.wait = 0;
    if (k.type === 'move') { const n = a.plan[1]; if (n && n.type === 'move' && this.line[n.to][0] === n.visit && this.dirOf(k.to, n.to) === (a.walker ? 3 : a.dir)) a.v1 = 1; }
    if (k.type === 'wrap') a.state = 'at wrapper';
  }
  dirOf(a, b) { return DX.findIndex((_, d) => step(a, d) === b); }
  pose(a, k) {
    const p = Math.min(1, a.p / a.dur), e = p * p * (3 - 2 * p);
    if (k.type === 'move') { const s = a.v0 * (p ** 3 - 2 * p * p + p) + e + a.v1 * (p ** 3 - p * p), d = a.walker ? 3 : a.dir; a.x = cx(k.to) - DX[d] * (1 - s); a.y = cy(k.to) - DY[d] * (1 - s); }
    else if (k.type === 'turn') a.h = a.dir + k.by * e;
    else if (k.type === 'wrap') a.load.wrapped = p;
    else if (k.type === 'lift') a.lift = e; else if (k.type === 'lower') a.lift = 1 - e;
    else if (k.type === 'exit') a.y = -p;
  }
  finish(a, k) {
    if (k.type === 'move') { if (a.visit) this.line[a.cell].shift(); a.cell = k.to; a.visit = k.visit; }
    if (k.type === 'turn') { a.dir = (a.dir + k.by + 4) & 3; a.h = a.dir; }
    if (k.type === 'lift') { const j = a.job; a.load = j.p; j.p.robot = a; j.from.pallet = null; j.p.place = null; a.state = 'carrying'; }
    if (k.type === 'wrap') a.state = 'carrying';
    if (k.type === 'lower') { const { p, from, to } = a.job; to.pallet = p; to.coming = false; p.place = to; p.robot = null; p.job = null; if (to.type === 'out') to.t = 2; if (to.type === 'load') this.reused++; a.load = null; a.job = null; a.state = 'idle'; a.since = this.time; this.done++; a.trips++; }
    if (k.type === 'plug') a.state = 'charging';
    if (k.type === 'exit') { this.line[a.cell].shift(); this.agents.splice(this.agents.indexOf(a), 1); this.walks++; }
  }
  rate(window = 300) { const w = Math.min(window, this.time); return w < 30 ? 0 : this.boxLog.filter(t => t > this.time - w).length * 3600 / w; }
}

export { W, H, CELL, WALK_X, WALK_Y, DX, DY, LIFT, WRAP, BOXES, ARM, REST, id, cx, cy, PLACES, ARMS, WRAPPER, PARKS, MACHINE, isFloor, rng, Fleet };
