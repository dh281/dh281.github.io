// The brain of the cell: tracking math, collision check, planner, belt.
// No drawing in here, so it can be tested on its own (tools/test_engine.mjs).
// Units: metres and seconds. x = along the belt, y = across, z = up from the belt.
// All sizes, delays and error values are illustrative, not the original ones.

export const CFG = {
  belt: { w: 0.92, x0: -4.4, x1: 7.6 },
  camX: -1.9,                                   // the 3D camera looks at this line
  base: { x: 0, y: -0.98 }, shoulderZ: 0.62, L1: 0.74, L2: 0.8, tool: 0.24,
  printer: { x: 0.6, y: -1.12, z: 0.44 },       // where a printed label waits
  reach: [-0.55, 0.55],                         // where on the belt a label may be placed
  press: 0.14, pick: 0.12, standoff: 0.12,
  label: { l: 0.12, w: 0.078 }, maxH: 0.762, minH: 0.051,
  loop: { cost: 0.02, near: 0.002 },            // each loop of guessing takes time, so stop once the place moves less than this
  err: { speed: 0.0035, time: 0.018, see: 0.003 },   // one standard deviation
};

const ease = s => { s = Math.min(1, Math.max(0, s)); return s * s * s * (s * (6 * s - 15) + 10); };
const lerp = (a, b, s) => a + (b - a) * s;
export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  u.n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.283185307 * u());
  u.r = (lo, hi) => lo + (hi - lo) * u();
  u.pick = arr => arr[Math.floor(u() * arr.length)];
  return u;
}

/* ---------- 1. Tracking: 4 unknowns (X, Y, Z, T), 3 equations ----------
   X = x0 + v (tGo + T - t0)     the belt carries the spot along
   Y = y0                        the belt does not move it sideways
   Z = h                         the camera gives the height
   T, the time from printer to contact, has no equation of its own. The robot
   only knows it after the move. So: guess T, get X, ask how long a move to
   that X takes, and repeat. Every extra loop costs computing time, so stop as
   soon as the place is good enough.                                         */
export function moveTime(q, dir) {
  const p = CFG.printer, s = CFG.standoff;
  const d = Math.hypot(q.x - dir.x * s - p.x, q.y - dir.y * s - p.y, q.z - dir.z * s - p.z) + s;
  return 0.22 + d / 2.6;
}
export function solveMeeting(spot, v, t0, tGo) {
  let T = 0.5, X = 0; const steps = [];
  for (let i = 0; i < 12; i++) {
    X = spot.x + v * (tGo + T - t0);
    const next = moveTime({ x: X, y: spot.y, z: spot.z }, spot.dir);
    steps.push({ T, X, next });
    const done = Math.abs(next - T) * v < CFG.loop.near;
    T = next;
    if (done) break;
  }
  return { X: spot.x + v * (tGo + T - t0), Y: spot.y, Z: spot.z, T, steps, cost: steps.length * CFG.loop.cost };
}

/* ---------- 2. Arm: position of the joints for a tool position ---------- */
export function arm(pos, dir, spare = 0) {
  const w = { x: pos.x - dir.x * CFG.tool, y: pos.y - dir.y * CFG.tool, z: pos.z - dir.z * CFG.tool };
  const dx = w.x - CFG.base.x, dy = w.y - CFG.base.y, r = Math.hypot(dx, dy), h = w.z - CFG.shoulderZ;
  const d = Math.hypot(r, h), { L1, L2 } = CFG;
  if (d > L1 + L2 - 0.01 - spare || d < 0.16 + spare || r < 0.12 + spare) return null;
  const a = Math.atan2(h, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const er = L1 * Math.cos(a), ux = dx / r, uy = dy / r;
  return { shoulder: { x: CFG.base.x, y: CFG.base.y, z: CFG.shoulderZ }, elbow: { x: CFG.base.x + ux * er, y: CFG.base.y + uy * er, z: CFG.shoulderZ + L1 * Math.sin(a) }, wrist: w, yaw: Math.atan2(dy, dx) };
}

/* ---------- 3. Movement of the tool for one label ---------- */
const DOWN = { x: 0, y: 0, z: -1 };
function between(q, dir, s, hop) {           // s = 0 at the printer, 1 at contact
  const p = CFG.printer, so = CFG.standoff + hop * (dir.z < -0.5 ? 1 : 0);
  const h = ease(s / 0.82), z = ease(s / 0.5), last = ease((s - 0.5) / 0.5);
  const back = { x: q.x - dir.x * so, y: q.y - dir.y * so, z: q.z - dir.z * so };
  const pos = { x: lerp(p.x, back.x, h) + dir.x * so * last, y: lerp(p.y, back.y, h) + dir.y * so * last, z: lerp(p.z, back.z, z) + dir.z * so * last };
  const d = { x: dir.x * h, y: dir.y * h, z: lerp(-1, dir.z, h) }, n = Math.hypot(d.x, d.y, d.z) || 1;
  return { pos, dir: { x: d.x / n, y: d.y / n, z: d.z / n } };
}
export function toolAt(plan, t) {
  const T = plan.Treal ?? plan.T, tc = plan.tGo + T, tu = tc + CFG.press;
  const q = { x: plan.X + plan.v * (Math.min(Math.max(t, plan.tGo), plan.tEnd) - tc), y: plan.Y, z: plan.Z };
  if (t <= tc) return { ...between(q, plan.dir, (t - plan.tGo) / T, plan.hop), phase: 'move' };
  if (t <= tu) return { pos: q, dir: plan.dir, phase: 'press' };
  return { ...between(q, plan.dir, 1 - (t - tu) / plan.Tback, plan.hop), phase: 'back' };
}

/* ---------- 4. Collision check against every parcel ---------- */
export function hits(plan, boxes, ownId, v, margin = 0.03, dt = 0.01) {
  const near = boxes.map(b => ({ b, own: b.id === ownId, c: Math.cos(b.yaw), s: Math.sin(b.yaw), r: Math.hypot(b.L, b.W) / 2 + 0.2 }));
  const inside = (n, x, px, py, pz, grow) => {
    const b = n.b; if (pz >= b.H + grow) return false;
    const dx = px - x, dy = py - b.y;
    return Math.abs(dx * n.c + dy * n.s) < b.L / 2 + grow && Math.abs(dy * n.c - dx * n.s) < b.W / 2 + grow;
  };
  for (let t = plan.tGo; t <= plan.tEnd; t += dt) {
    const { pos, dir } = toolAt(plan, t), j = arm(pos, dir, margin);
    if (!j) return 'reach';
    const w = j.wrist, e = j.elbow, low = Math.min(pos.z, w.z, e.z) - 0.12, x0 = Math.min(pos.x, w.x, e.x), x1 = Math.max(pos.x, w.x, e.x);
    for (const n of near) {
      const x = n.b.xAt(t, v);
      if (low > n.b.H || x + n.r < x0 || x - n.r > x1) continue;        // nowhere near
      for (let i = 0; i <= 8; i++) {
        const f = i / 8;
        if (inside(n, x, lerp(w.x, e.x, f), lerp(w.y, e.y, f), lerp(w.z, e.z, f), 0.08 + margin)) return 'close';
        if (!n.own && i % 2 === 0 && inside(n, x, lerp(pos.x, w.x, f), lerp(pos.y, w.y, f), lerp(pos.z, w.z, f), 0.07 + margin)) return 'close';
      }
    }
  }
  return null;
}

/* ---------- 5. Parcels ---------- */
export const CODES = [
  { text: 'RED 2', color: '#d8402f' }, { text: 'YEL 1', color: '#f0b81e' }, { text: 'GRN 3', color: '#2f9e5b' },
  { text: 'BRN 4', color: '#8a5a3a' }, { text: 'NOREAD', color: '#20242a' }];
export function makeParcel(R, id, want) {
  const kind = want || (R() < 0.72 ? 'box' : R() < 0.6 ? 'soft' : 'mesh');
  let L, W, H;
  if (kind === 'small') { L = R.r(0.2, 0.28); W = R.r(0.2, 0.25); H = R.r(0.055, 0.1); }
  else if (kind === 'big') { L = R.r(0.42, 0.55); W = R.r(0.4, 0.5); H = R.r(0.62, 0.75); }
  else if (kind === 'soft') { L = R.r(0.26, 0.42); W = R.r(0.21, 0.32); H = R.r(0.055, 0.11); }
  else if (kind === 'mesh') { L = R.r(0.55, 0.72); W = R.r(0.42, 0.52); H = R.r(0.26, 0.36); }
  else { L = R.r(0.22, 0.62); W = R.r(0.2, Math.max(0.22, Math.min(0.5, L))); H = R() < 0.18 ? R.r(0.5, 0.75) : R.r(0.09, 0.42); if (H > 0.45) { L = Math.max(L, 0.36); W = Math.max(W, 0.32); } }
  const p = { id, kind: kind === 'small' || kind === 'big' ? 'box' : kind, L, W, H, yaw: R.r(-0.42, 0.42) * (L > 0.5 ? 0.5 : 1), y: R.r(-0.1, 0.1), code: R() < 0.12 ? CODES[4] : CODES[Math.floor(R() * 4)], tone: R(), state: 'riding', x: 0 };
  // the shipping label that is already there: the new one must not cover it
  const small = L * W < 0.08, el = small ? 0.1 : Math.min(0.15, L * 0.55), ew = small ? 0.065 : Math.min(0.1, W * 0.5), edge = () => (R() < 0.5 ? -1 : 1) * R.r(small ? 0.95 : 0.3, 1), full = p.kind === 'box' && H > 0.22 && R() < 0.14;
  p.old = full ? { u: 0, w: 0, l: L * 0.84, b: W * 0.84, full } : { u: edge() * (L - el - 0.03) / 2, w: edge() * (W - ew - 0.03) / 2, l: el, b: ew };
  p.hx = (L * Math.cos(p.yaw) + W * Math.abs(Math.sin(p.yaw))) / 2;
  return p;
}
export function freeSpots(p) {                 // spots in parcel coordinates, best first
  const out = [], { l, w } = CFG.label;
  if (p.kind === 'mesh') return out;
  const mu = p.L / 2 - l / 2 - 0.015, mw = p.W / 2 - w / 2 - 0.015;
  if (mu >= 0 && mw >= 0) for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
    const u = mu * i / 3, q = mw * k / 3;
    if (Math.abs(u - p.old.u) < (l + p.old.l) / 2 + 0.01 && Math.abs(q - p.old.w) < (w + p.old.b) / 2 + 0.01) continue;
    out.push({ face: 'top', u, w: q, z: p.H, cost: Math.hypot(u, q) });
  }
  out.sort((a, b) => a.cost - b.cost);
  const top = out.filter((s, i) => i === 0 || i === Math.floor(out.length / 2) || i === out.length - 1);
  if (p.kind === 'box' && p.H > 0.2 && p.L > 0.16) top.push({ face: 'side', u: 0, w: -p.W / 2, z: Math.min(p.H * 0.55, p.H - 0.06), cost: 9 });
  return top;
}
export function spotWorld(p, s) {              // relative to the parcel centre on the belt
  const c = Math.cos(p.yaw), n = Math.sin(p.yaw);
  return { x: s.u * c - s.w * n, y: p.y + s.u * n + s.w * c, z: s.z, dir: s.face === 'top' ? DOWN : { x: -n, y: c, z: 0 } };
}

/* ---------- 6. The running cell ---------- */
export class Cell {
  constructor({ seed = 7, speed = 0.38, rate = 1800, minGap = 0.5, delay = 0.35, mode = 'normal' } = {}) {
    Object.assign(this, { speed, rate, minGap, delay, mode });
    this.R = rng(seed); this.t = 0; this.id = 0; this.parcels = []; this.plan = null; this.freeAt = 0; this.nextEval = 0;
    this.stats = { done: 0, side: 0, person: 0, mesh: 0, errs: [], times: [] }; this.log = []; this.last = null; this.listeners = [];
    this.wait = null;
    this.spawn(-2.6); this.spawn();
  }
  emit(type, data) { for (const f of this.listeners) f(type, data); }
  beltSpeed(t = this.t) { return this.speed * (1 + 0.002 * Math.sin(t * 0.7)); }
  wanted() {
    if (this.mode === 'pair') return this.id % 2 ? 'big' : 'small';
    if (this.mode === 'sacks') return this.R() < 0.35 ? 'mesh' : undefined;
    return undefined;
  }
  spawn(at) {
    const p = makeParcel(this.R, this.id, this.wanted()); this.id++;
    p.x = at ?? CFG.belt.x0 - p.hx;
    const len = 2 * p.hx / this.speed, pitch = 3600 / this.rate * this.R.r(0.75, 1.25);
    // the pair mode puts the big one right behind the small one, then leaves room
    if (this.mode === 'fast') p.gapAfter = this.minGap;
    else if (this.mode === 'pair') p.gapAfter = p.id % 2 ? 1.9 : this.minGap;
    else p.gapAfter = Math.max(this.minGap, pitch - len);
    this.parcels.push(p); this.emit('new', p);
    return p;
  }
  // what the planner knows: seen parcels as measured, unread ones as "maybe the tallest"
  known() {
    return this.parcels.filter(p => p.x > CFG.camX - p.hx - 1 && p.x < 2.6).map(p => {
      const s = p.seen;
      if (s && this.t >= s.ready) return { id: p.id, L: p.L, W: p.W, H: p.H, y: p.y, yaw: p.yaw, xAt: (t, v) => s.x + v * (t - s.t) };
      const x = p.x, now = this.t;
      return { id: p.id, L: 2 * p.hx, W: CFG.belt.w, H: CFG.maxH, y: 0, yaw: 0, xAt: (t, v) => x + v * (t - now) };
    });
  }
  think(p, boxes) {
    const s = p.seen, spots = p.spots ??= freeSpots(p);
    if (!spots.length) return { no: p.kind === 'mesh' ? 'mesh' : 'spot' };
    let why = 'time';
    for (const spot of spots) {
      const w = spotWorld(p, spot), look = { ...w, x: s.x + w.x };
      for (let tGo = Math.max(this.t, this.freeAt), n = 0; n < 110; tGo += 0.06, n++) {
        const m = solveMeeting(look, s.v, s.t, tGo);
        if (tGo < s.ready + m.cost) continue;                  // still computing
        if (m.X < CFG.reach[0]) { tGo += Math.max(0, (CFG.reach[0] - m.X) / s.v - 0.08); continue; }
        if (m.X > CFG.reach[1]) break;
        for (const hop of [0, 0.3]) {
          const plan = { id: p.id, spot, tGo, T: m.T, X: m.X, Y: m.Y, Z: m.Z, dir: w.dir, v: s.v, hop, steps: m.steps, cost: m.cost, look, t0: s.t };
          plan.Tback = m.T * 0.92; plan.tEnd = tGo + m.T + CFG.press + plan.Tback;
          const bad = hits(plan, boxes, p.id, s.v, 0.03, 0.05) || hits(plan, boxes, p.id, s.v, 0.03, 0.01);   // quick look, then a fine one
          if (!bad) return { plan };
          why = bad;
        }
      }
    }
    return { no: why };
  }
  leave(p, why) { p.state = 'person'; p.why = why; this.stats.person++; if (why === 'mesh') this.stats.mesh++; this.emit('person', p); }
  step(dt) {
    this.t += dt; const v = this.beltSpeed(), R = this.R, E = CFG.err;
    for (const p of this.parcels) p.x += v * dt;
    const tail = this.parcels[this.parcels.length - 1];
    if (tail.x - tail.hx - tail.gapAfter * this.speed > CFG.belt.x0) this.spawn();
    if (this.parcels[0].x > CFG.belt.x1 + 0.6) this.emit('gone', this.parcels.shift());
    for (const p of this.parcels) if (!p.seen && p.x >= CFG.camX) {
      p.seen = { t: this.t, x: p.x + R.n() * E.see, v: v * (1 + R.n() * E.speed), ready: this.t + this.delay };
      this.emit('seen', p);
    }
    const pl = this.plan;
    if (pl) {
      const p = pl.parcel;
      if (!pl.stuck && this.t >= pl.tGo + pl.Treal) {
        pl.stuck = true; const w = spotWorld(p, pl.spot);
        const back = this.t - (pl.tGo + pl.Treal);
        const ex = pl.X - (p.x - v * back + w.x), ey = R.n() * 0.002;
        p.label = { spot: pl.spot, ex, ey }; p.state = 'done'; p.error = Math.hypot(ex, ey);
        this.stats.done++; if (pl.spot.face === 'side') this.stats.side++;
        this.stats.errs.push(p.error); if (this.stats.errs.length > 200) this.stats.errs.shift();
        this.emit('label', p);
      }
      if (this.t >= pl.tEnd) { this.plan = null; this.freeAt = pl.tEnd + CFG.pick; }
    }
    if (!this.plan && this.t >= this.freeAt && this.t >= this.nextEval) {
      this.nextEval = this.t + 0.05; this.wait = null;
      const boxes = this.known();
      for (const p of this.parcels) {
        if (p.state !== 'riding' || !p.seen || this.t < p.seen.ready) continue;
        const r = this.think(p, boxes);
        if (r.no) {
          const unread = this.parcels.some(q => q.id === p.id + 1 && !(q.seen && this.t >= q.seen.ready));
          if (r.no === 'close' && unread && p.x < 0) break;       // the next parcel is not read yet: look again
          this.leave(p, r.no); continue;
        }
        if (r.plan.tGo <= this.t + 0.05) {
          const pl2 = r.plan; pl2.parcel = p; pl2.Treal = Math.max(0.3, moveTime({ x: pl2.X, y: pl2.Y, z: pl2.Z }, pl2.dir) + R.n() * E.time);
          pl2.tEnd = pl2.tGo + pl2.Treal + CFG.press + pl2.Tback; this.plan = this.last = pl2; this.emit('go', pl2);
        } else { this.wait = r.plan; this.nextEval = Math.max(this.nextEval, Math.min(this.t + 0.2, r.plan.tGo - 0.06)); }
        break;
      }
    }
  }
}
