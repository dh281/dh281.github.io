// The brain of the cell: falling items, vision, pick point, arm angles, sorting.
// No drawing in here, so it can be tested on its own (tools/test_engine.mjs).
// Units: metres and seconds. x = right, y = away from the visitor, z = up from the table.
// Sizes, speeds and limits are illustrative. This is not the original software.

/* ---------- small math ---------- */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qconj = q => [-q[0], -q[1], -q[2], q[3]];
export const qrot = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, mul(t, q[3])), cross(q, t)); };
export const qaxis = (ax, a) => { const s = Math.sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; };
const qnorm = q => { const l = Math.hypot(...q); return q.map(c => c / l); };
export const qfromZ = a => a[2] < -0.9999 ? [1, 0, 0, 0] : qnorm([-a[1], a[0], 0, 1 + a[2]]);   // turns z onto a
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, s) => a + (b - a) * s;
const ease = s => { s = clamp(s, 0, 1); return s * s * s * (s * (6 * s - 15) + 10); };
export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  u.n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.283185307 * u());
  u.r = (lo, hi) => lo + (hi - lo) * u();
  return u;
}

/* ---------- layout ---------- */
export const CFG = {
  base: [0, 0.16], shoulder: 0.3, L1: 0.42, L2: 0.42, wrist: 0.08, tool: 0.3,
  cup: 0.009, rim: 0.012, travel: 0.17,
  scan: [0, -0.24, 0.16], readers: [[-0.15, -0.44, 0.19], [0.15, -0.44, 0.19], [0, -0.27, -0.09]],
  source: { x0: -0.59, x1: -0.25, y0: -0.3, y1: 0.16, z0: -0.155 },
  dest: { x0: 0.25, x1: 0.59, y0: -0.3, y1: 0.16, z0: -0.155 },
  tray: { x0: -0.12, x1: 0.12, y0: -0.67, y1: -0.55, z0: 0.006 },
  lane: { gap: 0.62, turn: 1.12, speed: 1.1, accel: 3.2, perTote: 12 },
  px: 0.003, maxTilt: 0.62,
};
// six compartments, two across and three deep
export const slotZone = i => {
  const d = CFG.dest, c = i % 2, r = Math.floor(i / 2), w = (d.x1 - d.x0) / 2, h = (d.y1 - d.y0) / 3, g = 0.003;
  return { id: 'slot' + i, x0: d.x0 + c * w + g, x1: d.x0 + (c + 1) * w - g, y0: d.y1 - (r + 1) * h + g, y1: d.y1 - r * h - g, z0: d.z0 };
};
const SOURCE = { id: 'source', ...CFG.source }, TRAY = { id: 'tray', ...CFG.tray };
const SLOTS = [0, 1, 2, 3, 4, 5].map(slotZone);

/* ---------- shapes, each described by its distance function ---------- */
const box = (h, p = [0, 0, 0], r = 0.002) => ({ k: 'box', h, p, r });
const cyl = (r, h, p = [0, 0, 0], ax = 0) => ({ k: 'cyl', r, h, p, ax });
const ball = (r, p = [0, 0, 0]) => ({ k: 'ball', r, p });
const ring = (R, r, p = [0, 0, 0]) => ({ k: 'ring', R, r, p });
export const TUBE_SIZE = { L: 0.052, h0: 0.0155, h1: 0.0025, w0: 0.0155, w1: 0.023 };
const TUBE = TUBE_SIZE;
export const PRODUCTS = [
  { key: 'carton', name: 'Small carton', color: [0.93, 0.92, 0.86], accent: [0.95, 0.76, 0.2], prims: [box([0.044, 0.031, 0.012])], code: { p: [0.012, -0.0312, 0], n: [0, -1, 0], u: [1, 0, 0] } },
  { key: 'tube', name: 'Cream tube', color: [0.45, 0.62, 0.58], accent: [0.93, 0.93, 0.9], prims: [{ k: 'tube', p: [0, 0, 0] }, cyl(0.0125, 0.008, [-0.06, 0, 0])], code: { p: [0.012, 0, 0.0082], n: [0.125, 0, 0.992], u: [0.992, 0, -0.125] } },
  { key: 'bottle', name: 'Bottle', color: [0.95, 0.96, 0.97], accent: [0.16, 0.36, 0.72], prims: [cyl(0.021, 0.032), cyl(0.0155, 0.009, [0.041, 0, 0])], code: { p: [0, 0, 0.0213], n: [0, 0, 1], u: [1, 0, 0] } },
  { key: 'tall', name: 'Tall carton', color: [0.88, 0.36, 0.22], accent: [0.98, 0.9, 0.82], prims: [box([0.054, 0.026, 0.018])], code: { p: [0.02, 0.0262, 0], n: [0, 1, 0], u: [1, 0, 0] } },
  { key: 'flat', name: 'Flat pack', color: [0.76, 0.66, 0.5], accent: [0.3, 0.22, 0.16], prims: [box([0.046, 0.034, 0.006])], code: { p: [0.022, 0.014, 0.0062], n: [0, 0, 1], u: [1, 0, 0] } },
];
// Shapes the vision was never told about.
export const UNKNOWN = [
  { key: 'ring', name: 'Ring', prims: [ring(0.028, 0.0105)], code: { p: [0.0386, 0, 0], n: [1, 0, 0], u: [0, 1, 0], s: 0.62 } },
  { key: 'bracket', name: 'Bracket', prims: [box([0.036, 0.024, 0.005], [0, 0, -0.012]), box([0.005, 0.024, 0.017], [-0.031, 0, 0.005])], code: { p: [-0.0362, 0, 0.004], n: [-1, 0, 0], u: [0, 1, 0] } },
  { key: 'dumbbell', name: 'Dumbbell', prims: [cyl(0.009, 0.026), cyl(0.021, 0.0095, [-0.033, 0, 0]), cyl(0.021, 0.0095, [0.033, 0, 0])], code: { p: [0.0427, 0, 0], n: [1, 0, 0], u: [0, 1, 0] } },
  { key: 'mushroom', name: 'Knob', prims: [cyl(0.026, 0.007, [0, 0, 0.014], 2), cyl(0.012, 0.014, [0, 0, -0.006], 2)], code: { p: [0, 0, 0.0212], n: [0, 0, 1], u: [1, 0, 0] } },
  { key: 'duck', name: 'Toy', prims: [ball(0.024), ball(0.015, [0.02, 0, 0.024]), box([0.007, 0.007, 0.003], [0.037, 0, 0.023])], code: { p: [-0.0242, 0, 0], n: [-1, 0, 0], u: [0, 1, 0], s: 0.7 } },
].map(d => ({ ...d, unknown: true, color: [0.5, 0.4, 0.78], accent: [0.95, 0.93, 1] }));
export const SLOT_NAMES = [...PRODUCTS.map(p => p.name), 'New shapes'];

function sdPrim(s, v) {
  const x = v[0] - s.p[0], y = v[1] - s.p[1], z = v[2] - s.p[2];
  if (s.k === 'box') {
    const a = Math.abs(x) - s.h[0] + s.r, b = Math.abs(y) - s.h[1] + s.r, c = Math.abs(z) - s.h[2] + s.r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - s.r;
  }
  if (s.k === 'cyl') {
    const t = s.ax === 0 ? x : z, r = s.ax === 0 ? Math.hypot(y, z) : Math.hypot(x, y);
    const a = r - s.r, b = Math.abs(t) - s.h;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
  }
  if (s.k === 'ball') return Math.hypot(x, y, z) - s.r;
  if (s.k === 'ring') return Math.hypot(Math.hypot(x, y) - s.R, z) - s.r;
  // tube: round at the cap, flat at the end
  const T = TUBE, t = clamp((x + T.L) / (2 * T.L), 0, 1), h = lerp(T.h0, T.h1, t), w = lerp(T.w0, T.w1, t);
  const a = Math.max(Math.abs(y) - (w - h), 0), rad = Math.hypot(a, z) - h, e = Math.abs(x) - T.L;
  return (Math.hypot(Math.max(rad, 0), Math.max(e, 0)) + Math.min(Math.max(rad, e), 0)) * 0.96;
}
export const sdf = (def, v) => { let d = 1; for (const s of def.prims) d = Math.min(d, sdPrim(s, v)); return d; };
function gradient(def, v) {
  const e = 0.0004, g = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const a = [...v], b = [...v]; a[i] += e; b[i] -= e; g[i] = sdf(def, a) - sdf(def, b); }
  return norm(g);
}
function touchPoints(def) {
  const P = [], push = p => { if (sdf(def, p) > -0.0015) P.push(p); };
  for (const s of def.prims) {
    const o = s.p;
    if (s.k === 'box') for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 1]) push([o[0] + i * s.h[0], o[1] + j * s.h[1], o[2] + k * s.h[2]]);
    if (s.k === 'cyl') for (const t of [-1, 0, 1]) for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, c = Math.cos(a) * s.r, d = Math.sin(a) * s.r;
      push(s.ax === 0 ? [o[0] + t * s.h, o[1] + c, o[2] + d] : [o[0] + c, o[1] + d, o[2] + t * s.h]);
    }
    if (s.k === 'ball') for (let i = 0; i < 26; i++) { const z = 1 - (2 * i + 1) / 26, a = i * 2.39996, r = Math.sqrt(1 - z * z); push([o[0] + s.r * r * Math.cos(a), o[1] + s.r * r * Math.sin(a), o[2] + s.r * z]); }
    if (s.k === 'ring') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, c = Math.cos(a), d = Math.sin(a); push([c * s.R, d * s.R, s.r]); push([c * s.R, d * s.R, -s.r]); push([c * (s.R + s.r), d * (s.R + s.r), 0]); }
    if (s.k === 'tube') for (const t of [0, 0.5, 1]) for (let i = 0; i < 8; i++) {
      const T = TUBE, h = lerp(T.h0, T.h1, t), w = lerp(T.w0, T.w1, t), a = i * Math.PI / 4, c = Math.cos(a), d = Math.sin(a);
      push([-T.L + 2 * T.L * t, Math.sign(Math.round(c * 9)) * (w - h) + c * h, d * h]);
    }
  }
  return P;
}
for (const d of [...PRODUCTS, ...UNKNOWN]) {
  d.pts = touchPoints(d);
  d.R = Math.max(...d.pts.map(len)) + 0.002;
  const e = [0, 1, 2].map(i => Math.max(...d.pts.map(p => Math.abs(p[i]))));
  d.invI = [0, 1, 2].map(i => 2.2 / (e[(i + 1) % 3] ** 2 + e[(i + 2) % 3] ** 2));
}

/* ---------- falling and resting items ---------- */
export class Pile {
  constructor() { this.items = []; }
  wake(zone) { for (const b of this.items) if (b.zone === zone) { b.still = 0; b.asleep = false; } }
  resting(zone) { return this.items.every(b => b.zone !== zone || b.asleep); }
  step(dt) { const n = Math.max(1, Math.round(dt * 300)); for (let i = 0; i < n; i++) this.sub(dt / n); }
  sub(dt) {
    const live = this.items.filter(b => !b.held && b.zone);
    if (live.every(b => b.asleep)) return;
    for (const b of live) {
      b.im = b.asleep ? 0 : 1;
      if (b.asleep) continue;
      b.v[2] -= 9.81 * dt;
      const k = 1 - 1.2 * dt, kw = 1 - 5 * dt;
      b.v = mul(b.v, k); b.w = mul(b.w, kw);
    }
    const C = [], angular = (b, t) => qrot(b.q, qrot(qconj(b.q), t).map((c, i) => c * b.def.invI[i]));
    const contact = (a, b, p, n, pen) => {
      const ra = sub(p, a.p), rb = b && sub(p, b.p);
      const t1 = norm(Math.abs(n[2]) < 0.8 ? cross(n, [0, 0, 1]) : cross(n, [1, 0, 0])), t2 = cross(n, t1);
      const rows = [n, t1, t2].map(d => {
        const ja = a.im ? angular(a, cross(ra, d)) : null, jb = b && b.im ? angular(b, cross(rb, d)) : null;
        let k = 1e-9; if (ja) k += 1 + dot(cross(ja, ra), d); if (jb) k += 1 + dot(cross(jb, rb), d);
        return { d, ja, jb, m: 1 / k, j: 0 };
      });
      C.push({ a, b, ra, rb, rows, bias: Math.min(0.35, 0.18 * Math.max(0, pen - 0.0004) / dt) });
    };
    for (const a of live) {
      const z = a.zone;
      if (a.asleep && a.wp) continue;
      a.wp = a.def.pts.map(p => add(a.p, qrot(a.q, p)));
      if (a.asleep) continue;
      for (const p of a.wp) {
        if (p[2] < z.z0) contact(a, null, p, [0, 0, 1], z.z0 - p[2]);
        if (p[0] < z.x0) contact(a, null, p, [1, 0, 0], z.x0 - p[0]); else if (p[0] > z.x1) contact(a, null, p, [-1, 0, 0], p[0] - z.x1);
        if (p[1] < z.y0) contact(a, null, p, [0, 1, 0], z.y0 - p[1]); else if (p[1] > z.y1) contact(a, null, p, [0, -1, 0], p[1] - z.y1);
      }
    }
    for (let i = 0; i < live.length; i++) for (let j = 0; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (i === j || a.zone !== b.zone || (a.asleep && b.asleep) || len(sub(a.p, b.p)) > a.def.R + b.def.R) continue;
      const qb = qconj(b.q);
      for (const p of a.wp) {
        const l = qrot(qb, sub(p, b.p));
        if (dot(l, l) > b.def.R ** 2) continue;
        const d = sdf(b.def, l);
        if (d < 0) contact(a, b, p, qrot(b.q, gradient(b.def, l)), -d);
      }
    }
    for (let it = 0; it < 8; it++) for (const c of C) for (let r = 0; r < 3; r++) {
      const o = c.rows[r], d = o.d;
      let vr = dot(add(c.a.v, cross(c.a.w, c.ra)), d);
      if (c.b) vr -= dot(add(c.b.v, cross(c.b.w, c.rb)), d);
      const lim = 0.55 * c.rows[0].j, old = o.j;
      o.j = r === 0 ? Math.max(0, old + (c.bias - vr) * o.m) : clamp(old - vr * o.m, -lim, lim);
      const dj = o.j - old;
      if (o.ja) { c.a.v = add(c.a.v, mul(d, dj)); c.a.w = add(c.a.w, mul(o.ja, dj)); }
      if (o.jb) { c.b.v = sub(c.b.v, mul(d, dj)); c.b.w = sub(c.b.w, mul(o.jb, dj)); }
    }
    for (const b of live) {
      if (b.asleep) continue;
      const s = len(b.v), w = len(b.w);
      if (s > 2) b.v = mul(b.v, 2 / s);
      if (w > 25) b.w = mul(b.w, 25 / w);
      b.p = add(b.p, mul(b.v, dt));
      b.q = qnorm(qmul(b.q, [0, 0, 0, 1]).map((c, i) => c + 0.5 * dt * qmul([...b.w, 0], b.q)[i]));
      b.age = (b.age || 0) + dt;
      b.still = s < 0.035 && w < 0.9 ? (b.still || 0) + dt : 0;
      if (b.still > 0.25 || b.age > 4) { b.asleep = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
    }
  }
}

/* ---------- vision: a depth picture from above, then shapes, then pick points ---------- */
// The original used a pretrained network. Here a small, readable method does the same job:
// 1. split the picture where height or colour jumps, 2. try the suction cup on every spot,
// 3. keep the best spot of each shape. It never looks up which product it is.
export function takePicture(items, rand, zone = CFG.source) {
  const s = CFG.px, W = Math.round((zone.x1 - zone.x0) / s), H = Math.round((zone.y1 - zone.y0) / s);
  const z = new Float32Array(W * H).fill(zone.z0), col = new Float32Array(W * H * 3).fill(0.3), code = new Uint8Array(W * H);
  for (const b of items) {
    const R = b.def.R, qi = qconj(b.q), dn = qrot(qi, [0, 0, -1]);
    const i0 = Math.max(0, Math.floor((b.p[0] - R - zone.x0) / s)), i1 = Math.min(W - 1, Math.ceil((b.p[0] + R - zone.x0) / s));
    const j0 = Math.max(0, Math.floor((b.p[1] - R - zone.y0) / s)), j1 = Math.min(H - 1, Math.ceil((b.p[1] + R - zone.y0) / s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = zone.x0 + (i + 0.5) * s, y = zone.y0 + (j + 0.5) * s, top = b.p[2] + R, k = j * W + i;
      if (Math.hypot(x - b.p[0], y - b.p[1]) > R) continue;
      const o = qrot(qi, sub([x, y, top], b.p));
      let t = 0, d = 1;
      for (let n = 0; n < 40 && t < 2 * R; n++) { d = sdf(b.def, add(o, mul(dn, t))); if (d < 0.0002) break; t += d; }
      if (d >= 0.0002 || top - t <= z[k]) continue;
      z[k] = top - t;
      const l = add(o, mul(dn, t)), c = b.def.code, e = sub(l, c.p), cs = c.s || 1;
      const u = dot(e, c.u), v = dot(e, cross(c.n, c.u)), onCode = Math.abs(dot(e, c.n)) < 0.003 && Math.abs(u) < 0.013 * cs && Math.abs(v) < 0.008 * cs;
      code[k] = onCode ? 1 : 0;
      const cc = onCode ? (Math.floor(u * 700) & 1 ? [0.12, 0.12, 0.12] : [1, 1, 1]) : b.def.color;
      col[k * 3] = cc[0]; col[k * 3 + 1] = cc[1]; col[k * 3 + 2] = cc[2];
    }
  }
  for (let k = 0; k < z.length; k++) z[k] += rand.n() * 0.00025;
  return { W, H, s, zone, z, col, code };
}
export function findShapes(pic) {
  const { W, H, z, col, code, zone } = pic, seg = new Int16Array(W * H).fill(-1), shapes = [];
  const alike = (a, b) => Math.abs(z[a] - z[b]) < 0.0042 && (code[a] || code[b] ||
    Math.abs(col[a * 3] - col[b * 3]) + Math.abs(col[a * 3 + 1] - col[b * 3 + 1]) + Math.abs(col[a * 3 + 2] - col[b * 3 + 2]) < 0.12);
  for (let k = 0; k < W * H; k++) {
    if (seg[k] >= 0 || z[k] < zone.z0 + 0.003) continue;
    const id = shapes.length, px = [k]; seg[k] = id;
    for (let n = 0; n < px.length; n++) {
      const a = px[n], i = a % W, j = (a / W) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = i + di, y = j + dj, b = y * W + x;
        if (x < 0 || y < 0 || x >= W || y >= H || seg[b] >= 0 || z[b] < zone.z0 + 0.003 || !alike(a, b)) continue;
        seg[b] = id; px.push(b);
      }
    }
    let ci = 0, cj = 0; for (const a of px) { ci += a % W; cj += (a / W) | 0; }
    shapes.push({ id, px, ci: ci / px.length, cj: cj / px.length });
  }
  pic.seg = seg;
  return shapes.filter(s => s.px.length > 45);
}
// How well would the cup seal here? Fit a flat patch and measure what is left over.
export function trySpot(pic, i, j, id) {
  const { W, H, z, s, zone, seg, code } = pic, R = 3;
  let n = 0, inside = 0, sx = 0, sy = 0, sz = 0, hit = 0;
  const P = [];
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
    if (a * a + b * b > 10) continue;
    n++;
    const x = i + a, y = j + b;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const k = y * W + x;
    if (seg[k] !== id) continue;
    inside++; hit += code[k]; P.push([a * s, b * s, z[k]]); sx += a * s; sy += b * s; sz += z[k];
  }
  if (inside < n * 0.9) return null;
  sx /= inside; sy /= inside; sz /= inside;
  let xx = 0, yy = 0, xy = 0, xz = 0, yz = 0;
  for (const p of P) { const x = p[0] - sx, y = p[1] - sy, h = p[2] - sz; xx += x * x; yy += y * y; xy += x * y; xz += x * h; yz += y * h; }
  const D = xx * yy - xy * xy, gx = (xz * yy - yz * xy) / D, gy = (yz * xx - xz * xy) / D;
  let e = 0; for (const p of P) e += (p[2] - sz - gx * (p[0] - sx) - gy * (p[1] - sy)) ** 2;
  const rough = Math.sqrt(e / inside), nrm = norm([-gx, -gy, 1]), tilt = Math.acos(nrm[2]);
  const pos = [zone.x0 + (i + 0.5) * s, zone.y0 + (j + 0.5) * s, sz - gx * sx - gy * sy];
  // the long tool must not touch the bin wall
  const up = (CFG.rim - pos[2]) / nrm[2], tx = pos[0] + nrm[0] * up, ty = pos[1] + nrm[1] * up, m = 0.014;
  if (tilt > CFG.maxTilt || tx < zone.x0 + m || tx > zone.x1 - m || ty < zone.y0 + m || ty > zone.y1 - m) return null;
  return { i, j, pos, n: nrm, tilt, rough, seal: Math.exp(-((rough / 0.0011) ** 2)), code: hit / inside };
}
export function findPicks(pic, shapes, top = -1) {
  const { zone } = pic, out = [];
  if (top === -1) for (const s of shapes) for (const k of s.px) if (pic.z[k] > top) top = pic.z[k];
  for (const s of shapes) {
    let best = null; const size = Math.sqrt(s.px.length);
    for (const k of s.px) {
      const i = k % pic.W, j = (k / pic.W) | 0;
      if ((i + j) & 1) continue;
      const g = trySpot(pic, i, j, s.id); if (!g) continue;
      const off = Math.hypot(i - s.ci, j - s.cj) / size;
      g.off = off;
      g.score = g.seal * Math.exp(-1.6 * off * off) * (1 - 0.35 * g.tilt / CFG.maxTilt) * (1 - 0.5 * g.code);
      // skip poses where the forearm and the tool form one straight line: the wrist would have to snap round
      if (g.seal < 0.05) continue;                                        // the cup would leak here
      if ((!best || g.score > best.score) && wristRoom(g) > 0.48) best = g;
    }
    if (best) {
      best.rank = best.score * (0.6 + 0.4 * (best.pos[2] - zone.z0) / Math.max(0.01, top - zone.z0));
      best.shape = best.rough < 0.00042 ? 'flat face' : best.rough < 0.001 ? 'round' : 'uneven';
      best.id = s.id; out.push(best);
    }
  }
  return out.sort((a, b) => b.rank - a.rank);
}

// Smallest wrist bend on the way down to a pick point and back up.
function wristRoom(g) {
  let m = 9;
  for (const [d, k] of [[0, 1], [0.05, 1], [0.08, 0.75], [0.12, 0.5], [0.16, 0.25]])
{
    const s = solveArm(add(g.pos, mul(g.n, d)), norm([g.n[0] * k, g.n[1] * k, lerp(1, g.n[2], k)]), 0); if (!s.ok) return 0;
    m = Math.min(m, s.q[4]);
  }
  return m;
}

/* ---------- arm: from tool position to six joint angles, and back ---------- */
export function solveArm(tip, up, spin) {
  const C = CFG, w = add(tip, mul(up, C.tool + C.wrist)), dx = w[0] - C.base[0], dy = w[1] - C.base[1];
  const q1 = Math.atan2(dy, dx), r = Math.hypot(dx, dy), h = w[2] - C.shoulder, D = Math.hypot(r, h);
  const ok = D < C.L1 + C.L2 - 0.002 && D > 0.12, d = clamp(D, 0.12, C.L1 + C.L2 - 0.002);
  const el = Math.atan2(h, r), a = Math.acos(clamp((C.L1 ** 2 + d * d - C.L2 ** 2) / (2 * C.L1 * d), -1, 1));
  const g = Math.acos(clamp((C.L1 ** 2 + C.L2 ** 2 - d * d) / (2 * C.L1 * C.L2), -1, 1));
  const upper = el + a, e = upper - (Math.PI - g);                         // angles above the horizon
  const c1 = Math.cos(q1), s1 = Math.sin(q1), ce = Math.cos(e), se = Math.sin(e);
  const X = [c1 * ce, s1 * ce, se], Y = [-s1, c1, 0], Z = cross(X, Y), t = mul(up, -1);
  const tx = dot(t, X), ty = dot(t, Y), tz = dot(t, Z);
  const q5 = Math.atan2(Math.hypot(ty, tz), tx), q4 = Math.hypot(ty, tz) < 1e-6 ? 0 : Math.atan2(ty, -tz);
  // turn of the last joint, so that the tool ends up with the wanted spin
  const side = add(mul(Y, Math.cos(q4)), mul(Z, Math.sin(q4)));
  const Q = qmul(qfromZ(up), qaxis([0, 0, 1], spin)), tyw = qrot(Q, [0, 1, 0]), third = cross(t, side);
  const q6 = Math.atan2(dot(tyw, third), dot(tyw, side));
  return { q: [q1, Math.PI / 2 - upper, -e - (Math.PI / 2 - upper), q4, q5, q6], ok };
}
export function armForward(q) {
  const C = CFG, y = a => qaxis([0, 1, 0], a), x = a => qaxis([1, 0, 0], a);
  const Q1 = qaxis([0, 0, 1], q[0]), Q2 = qmul(Q1, y(q[1])), Q3 = qmul(Q2, y(q[2])), Q5 = qmul(qmul(Q3, x(q[3])), y(q[4])), Q6 = qmul(Q5, x(q[5]));
  let p = [C.base[0], C.base[1], C.shoulder];
  p = add(p, qrot(Q2, [0, 0, C.L1])); p = add(p, qrot(Q3, [C.L2, 0, 0]));
  return { tip: add(p, qrot(Q6, [C.wrist + C.tool, 0, 0])), up: qrot(Q6, [-1, 0, 0]), side: qrot(Q6, [0, 1, 0]) };
}

/* ---------- totes on the conveyors ---------- */
// Items keep the coordinates of the work position. The tote only adds how far away it still is.
class Tote {
  constructor(kind, y) { this.kind = kind; this.pile = new Pile(); this.y = y; this.goal = y; this.v = 0; this.out = 0; this.id = Tote.next = (Tote.next || 0) + 1; }
  get here() { return this.goal === 0 && this.y < 0.0005; }
  get place() { const t = CFG.lane.turn; return [Math.max(0, this.out - t) * (this.kind === 'in' ? -1 : 1), this.out ? -Math.min(this.out, t) : this.y]; }
  get ready() { return this.pile.resting(SOURCE); }
  roll(dt) {
    const L = CFG.lane;
    if (this.leaving) { this.v = Math.min(L.speed, this.v + L.accel * dt); this.out += this.v * dt; return; }
    const d = this.y - this.goal; if (d <= 0) { this.v = 0; return; }
    this.v = Math.min(L.speed, this.v + L.accel * dt, Math.sqrt(2 * L.accel * d) + 0.01);
    this.y = Math.max(this.goal, this.y - this.v * dt); if (this.y - this.goal < 0.0005) { this.y = this.goal; this.v = 0; }
  }
}

/* ---------- the working cycle ---------- */
// Two jobs run side by side: the arm moves, and the camera plans the next pick
// as soon as the arm is out of its view.
export const STEPS = ['See', 'Choose', 'Pick', 'Scan', 'Sort'];
const HOME = { p: [-0.02, -0.2, 0.2], up: [0, 0, 1], spin: 0 };
export class Cell {
  constructor(seed = 7) {
    this.rand = rng(seed); this.pose = { ...HOME, p: [...HOME.p] };
    this.stats = { tries: 0, held: 0, lost: 0, sorted: 0, byHand: 0, wrong: 0, cycle: 0, ahead: 0, totes: 0 };
    this.stage = 0; this.eyeStage = 0; this.note = 'Starting'; this.weak = false; this.wish = null; this.vacuum = 0; this.read = null;
    this.time = 0; this.nextId = 1; this.queue = []; this.avoid = []; this.look = true; this.plan = null; this.going = false;
    const g = CFG.lane.gap;
    this.infeed = [0, 1, 2, 3].map(i => new Tote('in', i * g)); this.outfeed = [0, 1, 2, 3].map(i => new Tote('out', i * g)); this.gone = []; this.tray = new Pile();
    for (const t of this.infeed) { this.load(t); if (t === this.infeed[0]) while (!t.pile.resting(SOURCE)) t.pile.step(1 / 60); }
    this.arm = this.armJob(); this.eye = this.eyeJob();
  }
  get src() { return this.infeed[0]; }
  get dst() { return this.outfeed[0]; }
  // every item, with the place of its tote added
  *all() {
    for (const t of [...this.infeed, ...this.outfeed, ...this.gone]) for (const b of t.pile.items) yield [b, t];
    for (const b of this.tray.items) yield [b, null];
    if (this.held) yield [this.held, null];
  }
  say(note, stage = this.stage) { this.note = note; this.stage = stage; }
  make(def) {
    const n = def.unknown ? 5 : PRODUCTS.indexOf(def);
    return { id: this.nextId, def, p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], zone: SOURCE, slot: n, damaged: false, number: '40' + (n + 1) + String(100000 + (this.nextId++ * 7919) % 899999) };
  }
  toss(it, z) {
    const r = this.rand, s = CFG.source;
    it.p = [r.r(s.x0 + 0.07, s.x1 - 0.07), r.r(s.y0 + 0.07, s.y1 - 0.07), z];
    it.q = r() < 0.75 ? qmul(qaxis([0, 0, 1], r.r(0, 6.28)), qaxis(norm([r.n(), r.n(), 0.01]), r.r(-0.4, 0.4) + (r() < 0.5 ? Math.PI : 0))) : qnorm([r.n(), r.n(), r.n(), r.n()]);
    it.v = [0, 0, -0.4]; return it;
  }
  load(t) { for (let i = 0; i < CFG.lane.perTote; i++) t.pile.items.push(this.toss(this.make(PRODUCTS[Math.floor(this.rand() * PRODUCTS.length)]), -0.08 + i * 0.028)); }
  dropUnknown() { this.kind = ((this.kind ?? -1) + 1) % UNKNOWN.length; this.queue.push(UNKNOWN[this.kind]); return UNKNOWN[this.kind].name; }
  damage() { const it = this.src.pile.items.filter(b => !b.damaged && !b.def.unknown).sort((a, b) => b.p[2] - a.p[2])[0]; if (it) it.damaged = true; return it; }
  ask(x, y) { this.wish = [x, y]; if (!this.going) { this.plan = null; this.look = true; } }
  skip() { if (this.going || !this.src.here) return false; this.nextTote(this.infeed); this.plan = null; this.look = true; return true; }
  nextTote(lane) {
    const old = lane.shift(), g = CFG.lane.gap; old.leaving = true; this.gone.push(old); this.stats.totes++;
    lane.forEach((t, i) => t.goal = i * g);
    const t = new Tote(old.kind, Math.max(3 * g, lane[lane.length - 1].y) + g); t.goal = 3 * g; lane.push(t); if (old.kind === 'in') this.load(t);
  }
  feed(dt) {
    this.dropT = (this.dropT || 0) - dt;
    // a visitor's shape is only dropped while nobody is reaching into the tote
    if (!this.queue.length || this.dropT > 0 || this.going || !this.src.here || this.src.pile.items.length > 16) return;
    this.src.pile.items.push(this.toss(this.make(this.queue.shift()), 0.12)); this.src.pile.wake(SOURCE);
    this.dropT = 0.15; this.plan = null; this.look = true;
  }
  toolQ() { return qmul(qfromZ(this.pose.up), qaxis([0, 0, 1], this.pose.spin)); }
  carry() { const h = this.held; if (!h) return; const Q = this.toolQ(); h.p = add(this.pose.p, qrot(Q, h.gp)); h.q = qmul(Q, h.gq); }

  // One flowing move: up, across and down overlap. It goes around the arm's own base.
  *hop(to, dur, { up = [0, 0, 1], spin = this.pose.spin, top = CFG.travel } = {}) {
    const B = CFG.base, a = this.pose, back = x => x > Math.PI / 2 ? x - 2 * Math.PI : x;
    const polar = p => [back(Math.atan2(p[1] - B[1], p[0] - B[0])), Math.hypot(p[0] - B[0], p[1] - B[1])], A = polar(a.p), Z = polar(to), hi = Math.max(top, to[2]);
    for (let t = 0; t < dur;) {
      t += yield; const s = Math.min(1, t / dur), u = ease((s - 0.22) / 0.58), rise = ease(s / 0.38), fall = ease((s - 0.64) / 0.36);
      const an = lerp(A[0], Z[0], u), r = lerp(A[1], Z[1], u);
      this.pose = { p: [B[0] + r * Math.cos(an), B[1] + r * Math.sin(an), lerp(lerp(a.p[2], hi, rise), to[2], fall)], up: norm(add(mul(a.up, 1 - rise), add([0, 0, rise * (1 - fall) + 1e-9], mul(up, fall)))), spin: lerp(a.spin, spin, u) };
    }
    this.pose = { p: [...to], up: [...up], spin };
  }
  *push(to, dur) { const a = this.pose; for (let t = 0; t < dur;) { t += yield; this.pose = { ...a, p: add(a.p, mul(sub(to, a.p), ease(t / dur))) }; } }
  *wait(d) { for (let t = 0; t < d;) t += yield; }

  // Real contact check: does the cup close on the item that is truly there?
  grab(g) {
    let it = null, bd = 0.006;
    for (const b of this.src.pile.items) { const d = Math.abs(sdf(b.def, qrot(qconj(b.q), sub(g.pos, b.p)))); if (d < bd) { bd = d; it = b; } }
    if (!it) return null;
    const Q = qfromZ(g.n), qi = qconj(it.q); let leak = 0;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, w = add(g.pos, qrot(Q, [Math.cos(a) * CFG.cup, Math.sin(a) * CFG.cup, 0]));
      leak = Math.max(leak, sdf(it.def, qrot(qi, sub(w, it.p))));
    }
    const force = clamp(1 - leak / 0.0065, 0, 1) * (this.weak ? 0.62 : 1), lever = len(sub(g.pos, it.p)) / it.def.R;
    return { it, force, ok: force - 0.18 * Math.max(0, lever - 0.5) + this.rand.n() * 0.035 > 0.45 };
  }
  canRead(h) {
    if (h.damaged) return -1;
    const c = h.def.code, n = qrot(h.q, c.n), p = add(h.p, qrot(h.q, c.p));
    if (len(sub(p, this.pose.p)) < CFG.cup + 0.004) return -1;             // the cup covers it
    return CFG.readers.findIndex(r => dot(n, norm(sub(r, p))) > 0.72);
  }

  /* the camera's job */
  *eyeJob() {
    for (;;) {
      this.eyeStage = -1;
      while (!this.look || !this.src.here || !this.src.pile.items.length || this.queue.length || this.pose.p[0] < -0.19 || !this.src.pile.resting(SOURCE)) yield;
      this.look = false; this.eyeStage = 0; const ahead = !!this.held, items = this.src.pile.items;
      const pic = takePicture(items, this.rand); yield;
      const shapes = findShapes(pic), all = []; this.view = { pic, shapes, picks: [], chosen: null, stamp: this.time, ahead }; yield;
      yield* this.wait(0.12); this.eyeStage = 1;
      let top = -1; for (const s of shapes) for (const k of s.px) top = Math.max(top, pic.z[k]);
      for (const s of shapes) { all.push(...findPicks(pic, [s], top)); if (this.look) break; yield; }
      if (this.look) continue;                                               // something new fell in: look again
      const picks = all.sort((a, b) => b.rank - a.rank).filter(g => !this.avoid.some(a => len(sub(a, g.pos)) < 0.012));
      this.view.picks = picks; let wish = this.wish; this.wish = null;
      // a visitor's new shape goes first
      const guest = !wish && items.find(b => b.def.unknown && (b.tried || 0) < 12);
      let shake = !picks.length;
      if (guest) { guest.tried = (guest.tried || 0) + 1; shake ||= guest.tried % 3 === 0 || !picks.some(k => Math.hypot(k.pos[0] - guest.p[0], k.pos[1] - guest.p[1]) < 0.04); wish = guest.p; }
      if (shake) {                                                           // no safe spot: let the items land another way
        this.eyeNote = 'No good grip, shaking the tote'; this.shakeT = this.time; this.avoid = [];
        for (const b of items) { const k = b.def.unknown ? 18 : 6; b.v = [this.rand.n() * 0.25, this.rand.n() * 0.25, 0.7]; b.w = [this.rand.n() * k, this.rand.n() * k, 0]; b.age = 0; }
        this.src.pile.wake(SOURCE); this.look = true; yield* this.wait(0.5); this.eyeNote = ''; continue;
      }
      let g = picks[0];
      if (wish) { const n = picks.map(k => [Math.hypot(k.pos[0] - wish[0], k.pos[1] - wish[1]), k]).sort((a, b) => a[0] - b[0])[0]; if (n[0] < 0.04) g = n[1]; }
      yield* this.wait(0.06);
      if (this.look) continue;
      this.view.chosen = g; this.plan = g; if (ahead) this.stats.ahead++;
    }
  }

  /* the arm's job */
  *armJob() {
    const S = this.stats, C = CFG; let t0 = this.time;
    for (;;) {
      if (!this.plan) {
        this.say(this.src.here ? 'Waiting for the camera' : 'Next tote is rolling in', 0);
        if (this.pose.p[0] < -0.19 || this.pose.p[0] > 0.2) yield* this.hop(HOME.p, 0.4);
        while (!this.plan) yield;
        if (this.time - t0 > 6) t0 = this.time;
      }
      const g = this.plan; this.plan = null; this.going = true;
      this.pose.spin %= 2 * Math.PI; this.say('Reaching for the chosen point', 2);
      const far = Math.hypot(g.pos[0] - this.pose.p[0], g.pos[1] - this.pose.p[1]);
      yield* this.hop(add(g.pos, mul(g.n, 0.028)), 0.42 + 0.3 * far, { up: g.n });
      yield* this.push(g.pos, 0.1);
      S.tries++; const got = this.grab(g); this.vacuum = got ? got.force : 0.05; yield* this.wait(0.06);
      if (!got || !got.ok) {
        S.lost++; this.say('Vacuum too low, trying another point'); this.avoid.push(g.pos);
        yield* this.hop(HOME.p, 0.5); this.vacuum = 0; this.going = false; this.look = true; continue;
      }
      this.avoid = []; S.held++;
      const h = got.it, Qi = qconj(this.toolQ()), src = this.src; h.gp = qrot(Qi, sub(h.p, this.pose.p)); h.gq = qmul(Qi, h.q);
      src.pile.items = src.pile.items.filter(b => b !== h); src.pile.wake(SOURCE); for (const b of src.pile.items) b.age = 0;
      this.held = h; this.read = null; this.say('Vacuum holds, lifting');
      // out of the tote; from here on the camera can already plan the next pick
      const out = this.hop(C.scan, 0.66); let s = out.next();
      while (!s.done) {
        s = out.next(yield);
        if (this.going && this.pose.p[0] > -0.19) { this.going = false; if (!src.pile.items.length) this.nextTote(this.infeed); this.look = true; this.say('Turning the item in front of the readers', 3); }
      }
      this.carry(); let reader = this.canRead(h); const s0 = this.pose.spin;
      for (let t = 0; reader < 0 && t < 0.75;) { t += yield; this.pose.spin = s0 + 2 * Math.PI * Math.min(1, t / 0.75); this.carry(); reader = this.canRead(h); }
      if (reader < 0) {
        this.say('Not seen yet, tilting to show the top'); const r = C.readers[0], d = norm([r[0], r[1] - C.scan[1], 0]);
        yield* this.tilt([C.scan[0] + 0.02, C.scan[1] + 0.02, 0.15], 0.22, norm([d[0] * 0.88, d[1] * 0.88, 0.47])); this.carry(); reader = this.canRead(h);
        const s1 = this.pose.spin;
        for (let t = 0; reader < 0 && t < 0.7;) { t += yield; this.pose.spin = s1 + 2 * Math.PI * Math.min(1, t / 0.7); this.carry(); reader = this.canRead(h); }
        yield* this.tilt(C.scan, 0.16, [0, 0, 1]);
      }
      const slot = reader < 0 ? -1 : h.slot, zone = slot < 0 ? TRAY : SLOTS[slot], hand = slot < 0;
      this.read = { ok: !hand, reader, number: h.number, slot, name: h.def.name };
      this.say(hand ? 'No barcode found, setting it aside for a person' : 'Barcode ' + h.number + ' goes to ' + SLOT_NAMES[slot], 4);
      if (hand && this.fill(this.tray, TRAY) > 0.075) { for (const b of this.tray.items) b.leave = this.time; }
      while (!hand && !this.dst.here) yield;
      const pile = hand ? this.tray : this.dst.pile, hang = Math.max(...h.def.pts.map(p => -add(h.gp, qrot(h.gq, p))[2]));
      const cx = (zone.x0 + zone.x1) / 2 + (hand ? this.rand.r(-0.04, 0.04) : this.rand.r(-0.012, 0.012)), cy = (zone.y0 + zone.y1) / 2 + this.rand.r(-0.008, 0.008);
      // line the long side up with the compartment
      const long = qrot(h.gq, [1, 0, 0]), want = -Math.atan2(long[1], long[0]), turn = want + Math.PI * Math.round((this.pose.spin - want) / Math.PI);
      const base = hand ? zone.z0 : this.fill(pile, zone);
      yield* this.hop([cx, cy, base + hang + 0.008], hand ? 0.55 : 0.62, { spin: turn, top: Math.max(C.travel, hang + 0.03) });
      this.vacuum = 0; this.held = null; Object.assign(h, { zone, v: [0, 0, -0.05], w: [0, 0, 0], still: 0, age: 0, asleep: false }); pile.items.push(h); pile.wake(zone);
      for (const b of pile.items) if (b.zone === zone) b.age = 0;
      if (hand) S.byHand++; else { S.sorted++; if (slot !== h.slot) S.wrong++; }
      S.cycle = S.cycle ? lerp(S.cycle, this.time - t0, 0.2) : this.time - t0; t0 = this.time;
      yield* this.wait(0.03);
      // a full order tote leaves while the arm is away
      if (!hand && (this.dst.pile.items.length >= 14 || this.fill(pile, zone) > -0.02)) this.swapT = 0.24;
    }
  }
  *tilt(p, dur, up) { const a = this.pose; for (let t = 0; t < dur;) { t += yield; const s = ease(t / dur); this.pose = { p: add(a.p, mul(sub(p, a.p), s)), up: norm(add(mul(a.up, 1 - s), mul(up, s))), spin: a.spin }; } }
  fill(pile, zone) {
    let z = zone.z0;
    for (const b of pile.items) if (b.zone === zone) for (const p of b.def.pts) z = Math.max(z, b.p[2] + qrot(b.q, p)[2]);
    return z;
  }
  step(dt) {
    this.time += dt; this.feed(dt);
    if (this.swapT > 0 && (this.swapT -= dt) <= 0) this.nextTote(this.outfeed);
    for (const t of [...this.infeed, ...this.outfeed, ...this.gone]) t.roll(dt);
    this.src.pile.step(dt); this.dst.pile.step(dt);
    // totes further up are filled one at a time, to keep the picture smooth
    this.infeed.find((t, i) => i && !t.pile.resting(SOURCE))?.pile.step(dt);
    this.gone = this.gone.filter(t => t.out < 6);
    this.tray.step(dt); this.tray.items = this.tray.items.filter(b => !b.leave || (b.fade = 1 - (this.time - b.leave) / 0.5) > 0);
    if (!this.started) { this.eye.next(); this.arm.next(); this.started = true; }
    this.eye.next(dt); this.arm.next(dt); this.carry();
  }
}
