// The cell without any drawing: products, pallet plan, pick order, robot motion, conveyors. Metres, seconds, kilograms.
// World: x along the track, y up, lanes at -z, outgoing conveyor at +z.
export const PI = Math.PI, D = PI / 180;
// w along x, d along z, h height of a case. Heavy goods stand on the lower level, light goods on the upper one.
export const SKU = [
  { n: 'Drinks', w: .4, d: .4, h: .3, kg: 22 }, { n: 'Cooking oil', w: .3, d: .4, h: .3, kg: 18 }, { n: 'Flour', w: .6, d: .4, h: .2, kg: 28 },
  { n: 'Canned food', w: .3, d: .4, h: .2, kg: 16 }, { n: 'Pet food', w: .6, d: .4, h: .2, kg: 24 }, { n: 'Detergent', w: .4, d: .4, h: .3, kg: 20 },
  { n: 'Pasta', w: .3, d: .4, h: .2, kg: 9 }, { n: 'Cereal', w: .6, d: .4, h: .3, kg: 5 }, { n: 'Coffee', w: .3, d: .4, h: .2, kg: 7 },
  { n: 'Snacks', w: .4, d: .4, h: .3, kg: 4 }, { n: 'Tissues', w: .6, d: .4, h: .2, kg: 5 }, { n: 'Baby food', w: .4, d: .4, h: .2, kg: 10 },
].map((s, id) => ({ id, lane: id % 6, level: id < 6 ? 0 : 1, ...s }));
export const G = {
  lx: [-6.2, -4.75, -3.3, -1.85, -.4, 1.05], deck: [.30, 1.55], fz: [-1.55, -2.45], pitch: .9, queue: [4, 3], pal: .145, stack: .9,
  oz: 1.75, oy: .75, ox0: -7.2, end: 5.45, v: .45, gap: .06, rail: [-7.75, 1.6], ex: -7.75, ez: -1.55, px: 5.9, pz: -1.5, pdeck: .30, mag: 8.1, bx: 5.9, bz: .15, top: 1.2,
};
/** Light curtain across the open front (z). front = farthest point of tool or case, from the test. Distance = K · T + 8 (d - 14), T in s, d = beam gap in mm, result in m */
export const SAFE = { z: 4.05, front: 2.05, K: 1600, stop: 1.0, react: .05, d: 30 }; SAFE.need = (SAFE.K * (SAFE.stop + SAFE.react) + 8 * (SAFE.d - 14)) / 1000;
export const ARM = {
  X: { h: .85, a1: .38, L1: 1.35, L2: 1.65, lw: .20, r: .165, yb: .95, TL: .34, v: [2.0, 105, 95, 95, 1, 130, 190], a: [2.0, 190, 190, 190, 1, 320, 420] },
  L: { h: .68, a1: .30, L1: .98, L2: 1.02, lw: .16, r: .115, yb: .65, TL: .32, v: [1, 140, 125, 130, 1, 200, 260], a: [1, 330, 330, 330, 1, 600, 800] },
};
export const LIM = [null, [-170, 170], [-60, 165], [-160, -12], null, [-125, 125], [-360, 360]];
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- robot math. The tool always points straight down, so the joints have a closed solution ---------- */
/** p = point of the cup lips, yaw = direction of the long side of the tool (half turns are equal), ref = joints before */
export function ik(R, rail, bz, p, yaw, ref) {
  const dx = p.x - rail, dz = p.z - bz, q1 = Math.atan2(-dz, dx), r = Math.hypot(dx, dz) - R.a1, y = p.y + R.TL + R.lw - R.yb - R.h, d = Math.hypot(r, y), use = d / (R.L1 + R.L2), c = v => Math.acos(Math.max(-1, Math.min(1, v)));
  const q3 = -(PI - c((R.L1 ** 2 + R.L2 ** 2 - d * d) / (2 * R.L1 * R.L2))), q2 = Math.atan2(y, r) + c((R.L1 ** 2 + d * d - R.L2 ** 2) / (2 * R.L1 * d)), q5 = -PI / 2 - q2 - q3; let q6 = q1 - yaw; const k = ref ? ref[6] : 0; q6 += Math.round((k - q6) / PI) * PI;
  if (q6 > 2 * PI) q6 -= PI; if (q6 < -2 * PI) q6 += PI; const q = [rail, q1, q2, q3, 0, q5, q6]; q.use = use; q.ok = use < .999 && LIM.every((l, i) => !l || (q[i] >= l[0] * D && q[i] <= l[1] * D)); return q;
}
/** tool point and direction from the joints */
export function tip(R, bz, q) { const a = q[2] + q[3], r = R.a1 + R.L1 * Math.cos(q[2]) + R.L2 * Math.cos(a), y = R.yb + R.h + R.L1 * Math.sin(q[2]) + R.L2 * Math.sin(a) - R.lw - R.TL; return { x: q[0] + Math.cos(q[1]) * r, y, z: bz - Math.sin(q[1]) * r, yaw: q[1] - q[6] }; }
// soft trapezoid: time for a distance, and the share of the way after a share of the time
const span = (d, v, a) => d < 1e-9 ? [0, .5] : d > v * v / a ? [d / v + v / a, (v / a) / (d / v + v / a)] : [2 * Math.sqrt(d / a), .5];
const ramp = u => u * u * u - u ** 4 / 2, prof = (u, f) => { u = Math.max(0, Math.min(1, u)); const V = 1 / (1 - f); return u < f ? V * f * ramp(u / f) : u > 1 - f ? 1 - V * f * ramp((1 - u) / f) : V * f / 2 + V * (u - f); };
const SW = [0, 1, 6], RE = [2, 3, 5];
class Arm {
  constructor(key, rail, bz, start) { this.key = key; this.R = ARM[key]; this.bz = bz; this.segs = []; this.q = this.plan = ik(this.R, rail, bz, start, 0); this.end = 0; this.held = null; this.busy = 0; }
  /** joint move. first: 'swing' or 'reach' starts, lag = share of the first group before the other one starts */
  move(t, q, first = 'swing', lag = .45) {
    const a = this.plan, R = this.R, dur = I => { let b = [0, .5]; for (const i of I) { const u = i ? D : 1, s = span(Math.abs(q[i] - a[i]) / u, R.v[i], R.a[i]); if (s[0] > b[0]) b = s; } return b; };
    const [Ts, fs] = dur(SW), [Tr, fr] = dur(RE), sf = first === 'swing', s0 = sf ? 0 : Tr * lag, r0 = sf ? Math.max(Ts * lag, Ts - Tr) : 0, T = Math.max(s0 + Ts, r0 + Tr);
    if (t !== null) { this.segs.push({ t0: t, t1: t + T, d: u => q.map((v, i) => { const [o, S, f] = SW.includes(i) ? [s0, Ts, fs] : [r0, Tr, fr]; return (v - a[i]) * (S ? prof((u - o) / S, f) : 1); }) }); this.plan = q; this.end = t + T; } return T;
  }
  /** swing move: pull the arm in at height y, turn and drive, reach out again. The three parts overlap. k1, k2 = share of a part before the next one starts */
  go(t, q, y, r, k1 = .55, k2 = .6) {
    const real = t !== null, keep = [this.segs.slice(), this.plan, this.end], t0 = real ? t : 0, a = this.plan, R = this.R, f = ik(R, 0, 0, { x: r, y, z: 0 }, 0, null), mid = a.slice(), b = q.slice(); for (const i of RE) mid[i] = b[i] = f[i];
    const T1 = this.move(t0, mid), T2 = this.move(t0 + T1 * k1, b), e2 = t0 + T1 * k1 + T2, T3 = this.move(Math.max(t0 + T1, e2 - T2 * (1 - k2)), q); this.end = Math.max(e2, this.end); const T = this.end - t0; if (!real) [this.segs, this.plan, this.end] = keep; return T;
  }
  /** straight move of the tool, up or down */
  line(t, y, v = 1.1, acc = 3.5) {
    const a = this.plan, R = this.R, p = tip(R, this.bz, a), to = Y => ik(R, a[0], this.bz, { x: p.x, y: Y, z: p.z }, p.yaw, a); let [T, f] = span(Math.abs(y - p.y), v, acc);
    // near full stretch the joints would have to race, so the move takes longer there
    let k = 1, o = a; for (let i = 1; i <= 16; i++) { const q = to(p.y + (y - p.y) * prof(i / 16, f)); for (const j of RE) k = Math.max(k, Math.abs(q[j] - o[j]) / D / (T / 16 + 1e-9) / R.v[j] / .95); o = q; } T *= k; if (t === null) return T; const e = to(y); this.segs.push({ t0: t, t1: t + T, d: u => { const q = to(p.y + (y - p.y) * prof(T ? u / T : 1, f)); return q.map((v, i) => v - a[i]); } }); this.plan = e; this.end = t + T; return T;
  }
  at(t) { this.base ||= this.q; const q = this.base.slice(); this.segs = this.segs.filter(s => { const d = s.d(Math.max(0, Math.min(t, s.t1) - s.t0)); d.forEach((v, i) => q[i] += v); if (t >= s.t1 && s === this.segs[0]) { d.forEach((v, i) => this.base[i] += v); return false; } return true; }); return this.q = q; }
}

/* ---------- pallet plan: where each case of an order goes, and in which order the cases must arrive ---------- */
const NX = 12, NZ = 8, cl = s => s.kg >= 14 ? 0 : s.kg >= 7 ? 1 : 2; // heavy, medium, light
export const CLASS = ['heavy', 'medium', 'light'];
function spots(H, W, s) { // all places where the case would stand on a flat support
  const out = []; for (const rot of s.w === s.d ? [0] : [0, 1]) { const w = Math.round((rot ? s.d : s.w) * 10), d = Math.round((rot ? s.w : s.d) * 10);
    for (let i = 0; i + w <= NX; i++) for (let j = 0; j + d <= NZ; j++) { let top = 0, n = 0; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) top = Math.max(top, H[(i + a) * NZ + j + b]); let under = new Set(); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const c = (i + a) * NZ + j + b; if (H[c] > top - .005) { n++; if (W[c]) under.add(W[c]); } }
      const corner = [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]].every(([a, b]) => H[(i + a) * NZ + j + b] > top - .005); out.push({ rot, i, j, w, d, top, share: n / (w * d), corner, under }); } }
  return out;
}
/** items = list of product ids. mode 'order': heavy first, nearest lane first. mode 'track': lane by lane, whatever the weight */
export function planPallet(items, mode = 'order', from = 0) {
  const H = new Float32Array(NX * NZ), W = Array(NX * NZ).fill(null), left = [...items], seq = [], rest = []; let x = from, travel = 0, crush = 0; if (mode === 'track') left.sort((a, b) => SKU[a].lane - SKU[b].lane || a - b);
  while (left.length) {
    const k = Math.min(...left.map(i => cl(SKU[i]))), can = mode === 'track' ? [left[0]] : [...new Set(left)].filter(i => cl(SKU[i]) === k); let best = null;
    for (const id of can) { const s = SKU[id]; for (const p of spots(H, W, s)) { if (p.top + s.h > G.top + .001 || !p.corner || p.share < .7) continue; const c = (p.top + s.h) * 6 + (1 - p.share) * 5 + (p.i + p.j) * .02 + Math.abs(G.lx[s.lane] - x) * .10 - s.w * s.d * 2 + (p.rot ? .05 : 0); if (!best || c < best.c) best = { c, id, s, p }; } }
    if (!best) { const id = can[0]; rest.push(id); left.splice(left.indexOf(id), 1); continue; }
    const { id, s, p } = best; left.splice(left.indexOf(id), 1); travel += Math.abs(G.lx[s.lane] - x); x = G.lx[s.lane]; const t = { id, x: (p.i + p.w / 2) / 10 - .6, z: (p.j + p.d / 2) / 10 - .4, y: p.top, rot: p.rot, share: p.share }; t.bad = [...p.under].some(u => cl(u) > cl(s)); crush += t.bad; seq.push(t); const me = { kg: s.kg }; for (let a = 0; a < p.w; a++) for (let b = 0; b < p.d; b++) { const c = (p.i + a) * NZ + p.j + b; H[c] = p.top + s.h; W[c] = me; }
  }
  return { seq, rest, travel, crush, kg: seq.reduce((a, t) => a + SKU[t.id].kg, 0), height: Math.max(0, ...H), at: x };
}
export function randomOrder(r) { const kinds = [...SKU].sort(() => r() - .5).slice(0, 6 + Math.floor(r() * 3)), out = []; while (out.length < 12 + Math.floor(r() * 4)) { const k = kinds[Math.floor(r() * kinds.length)]; if (out.filter(i => i === k.id).length < 4) out.push(k.id); } return out; }

/* ---------- the running cell ---------- */
export function layer(s) { const c = []; for (let k = 0; k < Math.round(G.stack / s.h - .3); k++) for (let j = 0; j < 2; j++) for (let i = 0; i < Math.round(1.2 / s.w); i++) c.push({ x: (i + .5) * s.w - .6, z: .2 - j * .4, y: k * s.h }); return c; }
let uid = 0;
export class Cell {
  constructor(seed = 7) {
    this.r = rng(seed); this.t = 0; this.mode = 'order'; this.no = 1041; this.orders = []; this.tasks = []; this.belt = []; this.gone = []; this.stack = { n: 0, z: 0 }; this.stats = { cases: 0, orders: 0, stamps: [], late: 0, wait: 0, rail: 0, empties: 0 }; this.log = null; this.lastX = 0;
    this.lanes = SKU.map(s => ({ s, x: G.lx[s.lane], y: G.deck[s.level], z0: G.fz[s.level], pallets: Array.from({ length: G.queue[s.level] }, (_, i) => this.full(s, G.fz[s.level] - i * G.pitch, i ? 1 : .35 + this.r() * .65)) }));
    this.a = new Arm('X', -1, 0, { x: -1, y: 1.6, z: 1.6 }); this.b = new Arm('L', G.bx, G.bz, { x: G.end - .3, y: 1.5, z: G.oz }); this.build = null; this.jobs = [this.pick(), this.place(), this.feed()].map(g => ({ g, w: 0 }));
  }
  full(s, z, share = 1) { const c = layer(s); return { id: ++uid, z, cases: c.slice(0, Math.max(1, Math.round(c.length * share))) }; }
  /** a customer order enters the queue */
  add(items, name, front) { const p = planPallet(items, this.mode, this.lastX); if (!p.seq.length) return null; const o = { id: ++this.no, name, ...p, state: 'waiting', done: 0, items }; for (const k of ['order', 'track']) { const q = planPallet(items, k, this.lastX); o[k] = { travel: q.travel, crush: q.crush }; } p.seq.forEach((t, i) => Object.assign(t, { order: o, i, state: 0 })); this.lastX = p.at; if (front) { const i = this.orders.findIndex(q => q.state === 'waiting'); i < 0 ? this.orders.push(o) : this.orders.splice(i, 0, o); } else this.orders.push(o); if (p.rest.length && p.rest.length < items.length) this.add(p.rest, name, front); return o; }
  /** changes the rule for the orders that have not started */
  setMode(m) { this.mode = m; const w = this.orders.filter(o => o.state === 'waiting'); this.orders = this.orders.filter(o => o.state !== 'waiting'); const no = this.no; w.forEach(o => { const n = this.add(o.items, o.name); if (n) n.id = o.id; }); this.no = no; }
  step(dt) {
    this.t += dt; const t = this.t; while (this.orders.filter(o => o.state === 'waiting').length < 2) { let o; do o = randomOrder(this.r); while (planPallet(o, 'order').rest.length || planPallet(o, 'track').rest.length); this.add(o); }
    for (const l of this.lanes) if (!l.hold) l.pallets.forEach((p, i) => p.z = Math.min(l.z0 - i * G.pitch, p.z + .28 * dt));
    let lim = G.end; for (const c of this.belt) { c.x = Math.min(c.x + G.v * dt, Math.max(c.x, lim - c.w / 2)); lim = c.x - c.w / 2 - G.gap; }
    for (const g of this.gone) g.z -= .32 * dt; this.gone = this.gone.filter(g => g.z > -6.9); const r0 = this.a.q[0]; this.a.at(t); this.b.at(t); this.stats.rail += Math.abs(this.a.q[0] - r0);
    for (const j of this.jobs) while (typeof j.w === 'function' ? j.w() : t >= j.w) { const n = j.g.next(); if (n.done) { j.w = 1e9; break; } j.w = n.value; }
  }
  next() { if (this.tasks.length) return this.tasks.shift(); const o = this.orders.find(o => o.state === 'waiting'); if (!o) return null; o.state = 'picking'; this.tasks.push(...o.seq); return this.tasks.shift(); }
  // big robot
  *pick() {
    const A = this.a, R = A.R, clear = l => l.y + G.pal + G.stack + .13;
    while (true) {
      const empty = this.lanes.find(l => l.pallets[0].cases.length === 0 && !l.away); let T, l;
      if (empty) { l = empty; const x = l.x, top = l.y + G.pal, up = clear(l) + G.pal + .03; this.now = { empty: l.s.id }; yield A.end; A.go(this.t, ik(R, x, 0, { x, y: up, z: l.z0 }, 0, A.plan), up, 1.2); yield A.end - .1; A.line(this.t + .1, top); yield A.end + .4; l.away = l.hold = true; A.held = { pallet: true, dy: -G.pal }; l.pallets.shift(); l.pallets.push(this.full(l.s, l.z0 - G.queue[l.s.level] * G.pitch)); A.line(this.t, up, .9, 2.5); const w = A.end - .1; yield w; l.hold = false;
        const y = G.pdeck + (this.stack.n + 1) * G.pal, hi = Math.max(y + .25, 1.0); A.go(this.t + .1, ik(R, G.ex, 0, { x: G.ex, y: hi, z: G.ez }, 0, A.plan), up, 1.55, .9, .95); yield A.end; A.line(this.t, y, .7, 2.5); l.away = false; yield A.end + .25; A.held = null; this.stack.n++; this.stats.empties++; A.line(this.t, y + .3); yield A.end - .1; if (this.stack.n >= 6) { this.gone.push({ x: G.ex, z: G.ez, empties: this.stack.n }); this.stack = { n: 0 }; } continue; }
      T = this.next(); if (!T) { yield this.t + .2; continue; } l = this.lanes[T.id]; const s = l.s; T.state = 1; this.now = T; const P = l.pallets[0]; if (!P.cases.length) { this.tasks.unshift(T); T.state = 0; yield this.t + .1; continue; }
      const top = Math.max(...P.cases.map(c => c.y)), row = P.cases.filter(c => c.y === top).sort((a, b) => b.z - a.z || Math.abs(l.x + a.x - A.plan[0]) - Math.abs(l.x + b.x - A.plan[0])), c = row[0], x = l.x + c.x, z = l.z0 + c.z, y = l.y + G.pal + c.y + s.h;
      A.go(this.t, ik(R, x, 0, { x, y: Math.max(clear(l), y + .1), z }, 0, A.plan), Math.max(clear(l), y + .1), 1.2); const t0 = this.t; yield A.end - .12; yield () => P.z >= l.z0 - .002; this.stats.wait += Math.max(0, this.t - A.end); A.line(Math.max(this.t, A.end - .12), y); yield A.end + .3;
      P.cases.splice(P.cases.indexOf(c), 1); A.held = { s, task: T, dy: -s.h, yaw: A.plan[1] - A.plan[6] }; T.state = 2; T.kg = s.kg * (1 + (this.r() - .5) * .02); const up = l.s.level ? Math.max(y + s.h + .06, l.y + .7) : clear(l) + s.h - .06; A.line(this.t, up, 1.1, 3); const free = A.end - .2;
      // where to put it down: the case must land behind the one before it, or the sequence is lost
      const hy = G.oy + s.h + .20, last = this.belt.at(-1) || null, nx = this.tasks[0] ? this.lanes[this.tasks[0].id].x : x; let best = null; const lim = last ? this.stopOf(last) : 9;
      for (let X = Math.min(x, G.rail[1]); X > -6.8; X -= .15) { const q = ik(R, X, 0, { x: X, y: hy, z: G.oz }, PI, A.plan), J = A.go(null, q, up, 1.2), land = free - this.t + J + .35, front = last ? Math.min(last.x + G.v * land, lim) - last.w / 2 - G.gap - .06 - s.w / 2 : 9, late = X > front ? (X - front) / G.v : 0, stuck = last && X > lim - last.w / 2 - .12 - s.w / 2 ? 50 : 0, cost = J + late + stuck + .12 * Math.abs(X - nx); if (!best || cost < best.cost) best = { cost, X, q }; }
      A.go(free, best.q, up, 1.2); yield A.end - .12; yield () => { const e = this.belt.at(-1); return !e || e.x - e.w / 2 - G.gap - .04 >= best.X + s.w / 2 - G.v * .3; }; this.stats.late += Math.max(0, this.t - A.end); A.line(Math.max(this.t, A.end - .12), G.oy + s.h + .004, .9); yield A.end + .12;
      A.held = null; T.state = 3; this.belt.push({ x: best.X, w: s.w, s, task: T }); this.stats.cycle = (this.stats.cycle || this.t - t0) * .9 + (this.t - t0) * .1; A.line(this.t, G.oy + s.h + .22); yield A.end - .14;
    }
  }
  stopOf(c) { let lim = G.end; for (const b of this.belt) { if (b === c) return lim - b.w / 2; lim -= b.w + G.gap; } return lim; }
  // second robot builds the pallet of the customer
  *place() {
    const A = this.b, R = A.R, wait = () => ({ x: G.end - .25, y: G.oy + .55, z: G.oz });
    while (true) {
      yield () => this.build && this.belt.length && this.belt[0].x >= G.end - this.belt[0].w / 2 - .004; const c = this.belt[0], T = c.task, s = c.s, o = T.order; this.build.order ||= o; const X = c.x, y = G.oy + s.h; A.move(Math.max(this.t, A.end - .1), ik(R, G.bx, G.bz, { x: X, y: Math.max(y + .12, G.oy + .45), z: G.oz }, 0, A.plan)); yield A.end - .08; A.line(this.t + .08, y); yield A.end + .22;
      this.belt.shift(); T.state = 4; A.held = { s, task: T, dy: -s.h, yaw: A.plan[1] - A.plan[6] }; const top = G.pdeck + G.pal + T.y + s.h, hi = Math.max(top, G.pdeck + G.pal + this.build.top + s.h) + .10; A.line(this.t, Math.max(hi, y + .28)); yield A.end - .16;
      const yaw = T.rot ? PI / 2 : 0, p = { x: G.px + T.x, y: hi, z: G.pz + T.z }, q = ik(R, G.bx, G.bz, p, yaw, A.plan); A.go(A.end - .1, q, Math.max(hi, 1.1), .95); yield A.end - .08; A.line(this.t + .08, top + .003, .8); yield A.end + .14; A.held = null; T.state = 5; this.build.placed.push(T); this.build.top = Math.max(this.build.top, T.y + s.h); o.done++; this.stats.cases++; this.stats.stamps.push(this.t); if (this.stats.stamps.length > 60) this.stats.stamps.shift(); A.line(this.t, hi + .02); yield A.end - .1;
      A.go(A.end - .1, ik(R, G.bx, G.bz, wait(), 0, A.plan), Math.max(hi, 1.1), .95); if (o.done === o.seq.length) { yield this.t + .5; o.state = 'shipped'; this.stats.orders++; this.gone.push({ x: G.px, z: G.pz, order: o, placed: this.build.placed }); this.orders = this.orders.filter(q => q !== o); this.build = null; }
    }
  }
  *feed() { while (true) { yield () => !this.build && !this.coming && !this.gone.some(g => g.order && g.z > G.pz - 1.05); this.coming = { x: G.mag }; while (this.coming.x > G.px) { this.coming.x = Math.max(G.px, this.coming.x - .01); yield this.t + .022; } this.build = { placed: [], top: 0 }; this.coming = null; } }
  get rate() { const s = this.stats.stamps; return s.length > 5 ? (s.length - 1) / (s.at(-1) - s[0]) * 3600 : 0; }
}
