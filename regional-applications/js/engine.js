// Robot math, no drawing: inverse kinematics, move times, program compiler, clearance check, shift simulation.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180;

// Three invented robot sizes. Lengths in metres, speeds in degrees per second, payload in kg.
export const ROBOTS = {
  S: { name: 'Compact', h: .40, a1: .05, L1: .44, L2: .43, lw: .08, r: .055, pay: 8, vmax: [280, 260, 300, 400, 400, 500], acc: .16 },
  M: { name: 'Medium', h: .48, a1: .15, L1: .70, L2: .72, lw: .10, r: .08, pay: 20, vmax: [200, 190, 200, 340, 340, 420], acc: .22 },
  L: { name: 'Large', h: .68, a1: .30, L1: .98, L2: 1.02, lw: .16, r: .115, pay: 70, vmax: [130, 120, 125, 200, 200, 260], acc: .32 },
};
export const LIM = [[-170, 170], [-60, 165], [-160, -12], [-200, 200], [-125, 125], [-360, 360]];

// Matrix with x = tool direction, y = up mark of the tool.
export function frame(p, a, u) {
  const x = a.clone().normalize(), y = u.clone().addScaledVector(x, -u.dot(x)).normalize(), z = x.clone().cross(y);
  return new T.Matrix4().makeBasis(x, y, z).setPosition(p);
}
export function fk(R, q, base) {
  const m = [], M = base.clone(), t = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  M.multiply(new T.Matrix4().makeRotationY(q[0])); m.push(M.clone());
  M.multiply(t(R.a1, R.h, 0)).multiply(new T.Matrix4().makeRotationZ(q[1])); m.push(M.clone());
  M.multiply(t(R.L1, 0, 0)).multiply(new T.Matrix4().makeRotationZ(q[2])); m.push(M.clone());
  M.multiply(t(R.L2, 0, 0)).multiply(new T.Matrix4().makeRotationX(q[3])); m.push(M.clone());
  M.multiply(new T.Matrix4().makeRotationZ(q[4])); m.push(M.clone());
  M.multiply(t(R.lw, 0, 0)).multiply(new T.Matrix4().makeRotationX(q[5])); m.push(M.clone());
  return m; // m[5] is the flange
}
const near = (a, ref) => { while (a - ref > Math.PI) a -= 2 * Math.PI; while (a - ref < -Math.PI) a += 2 * Math.PI; return a; };

// flange: wanted flange matrix in the world. Returns joints, how much of the arm length is used, and the tightest joint margin.
export function ik(R, base, flange, prev = [0, 1.6, -1.6, 0, 0, 0]) {
  const F = base.clone().invert().multiply(flange), e = F.elements;
  const a = V(e[0], e[1], e[2]), u = V(e[4], e[5], e[6]), wc = V(e[12], e[13], e[14]).addScaledVector(a, -R.lw);
  const q1 = Math.atan2(-wc.z, wc.x), r = Math.hypot(wc.x, wc.z) - R.a1, y = wc.y - R.h, d = Math.hypot(r, y);
  const use = d / (R.L1 + R.L2);
  let ok = use <= .999 && d > Math.abs(R.L1 - R.L2) + .02; const dd = Math.min(d, (R.L1 + R.L2) * .999);
  const cl = v => Math.acos(Math.max(-1, Math.min(1, v)));
  const q3 = -(Math.PI - cl((R.L1 ** 2 + R.L2 ** 2 - dd ** 2) / (2 * R.L1 * R.L2)));
  const q2 = Math.atan2(y, r) + cl((R.L1 ** 2 + dd ** 2 - R.L2 ** 2) / (2 * R.L1 * dd));
  const inv = new T.Matrix4().makeRotationY(q1).multiply(new T.Matrix4().makeRotationZ(q2 + q3)).invert();
  const v = a.clone().transformDirection(inv); let best = null;
  for (const s of [1, -1]) {
    const q5 = s * cl(v.x);
    const q4 = Math.hypot(v.y, v.z) < 1e-6 ? prev[3] : near(Math.atan2(s * v.z, s * v.y), prev[3]);
    const w = u.clone().transformDirection(inv.clone().premultiply(new T.Matrix4().makeRotationX(q4).multiply(new T.Matrix4().makeRotationZ(q5)).invert()));
    const n6 = near(Math.atan2(w.z, w.y), prev[5]);
    for (const k6 of [0, 1, -1]) { const q6 = n6 + k6 * 2 * Math.PI, q = [q1, q2, q3, q4, q5, q6];
    const mar = Math.min(...q.map((x, i) => Math.min(x / D - LIM[i][0], LIM[i][1] - x / D)));
    const cost = Math.max(Math.abs(q4 - prev[3]), Math.abs(q5 - prev[4]), Math.abs(q6 - prev[5]) * .7) + (mar < 0 ? 50 : 0);
    if (!best || cost < best.cost) best = { q, mar, cost }; }
  }
  if (best.mar < 0) ok = false;
  return { q: best.q, ok, use, margin: best.mar };
}
// Trapezoid profile: distance d, top speed v, acceleration a.
const trap = (d, v, a) => d <= 0 ? 0 : d > v * v / a ? d / v + v / a : 2 * Math.sqrt(d / a);
const at = (s, T0, v, a, d) => { // distance after s seconds
  const ta = Math.min(v / a, Math.sqrt(d / a)), vp = ta * a;
  if (s <= ta) return a * s * s / 2; if (s >= T0 - ta) return d - a * (T0 - s) ** 2 / 2; return a * ta * ta / 2 + vp * (s - ta);
};
const smooth = x => x * x * x * (x * (6 * x - 15) + 10);

/* A program is a list of steps:
   { go: matrix of the tool point, tool: matrix flange to tool point, lin: true for straight moves, v: speed m/s }
   { wait: seconds }   each with  g: group name, k: kind (move, handle, process, wait), ev: events when the step ends */
// Runs the cycle a few times until it ends in the same joint position it started from, so that it can repeat for ever.
export function compile(R, base, steps, home) {
  let r, q = home.q;
  for (let i = 0; i < 5; i++) { r = once(R, base, steps, { ...home, q }, i === 4); const e = r.segs.at(-1).q1; r.gap = Math.max(...e.map((x, j) => Math.abs(x - r.segs[0].q0[j]))); if (r.gap < 1e-6) break; q = e; }
  return r;
}
function once(R, base, steps, home, force) { // force: turn the wrist back to the start angle where a step allows it
  let q = null, t = 0, pose = null; const segs = [], pts = []; let bad = 0;
  const flangeOf = s => s.go.clone().multiply(s.tool.clone().invert());
  q = ik(R, base, flangeOf(home), home.q).q; pose = flangeOf(home); const q00 = q;
  const solve = (list) => {
    for (const s of list) {
      const t0 = t; let seg;
      if (s.go) {
        const F = flangeOf(s), r = ik(R, base, F, q), k = s.k || 'move'; if (force && s.start) r.q = q00;
        if (!r.ok) bad++;
        pts.push({ g: s.g, name: s.name, use: r.use, margin: r.margin, ok: r.ok, p: V(0, 0, 0).setFromMatrixPosition(s.go) });
        if (s.lin) {
          const d = V(0, 0, 0).setFromMatrixPosition(F).distanceTo(V(0, 0, 0).setFromMatrixPosition(pose));
          const v = s.v || .6, a = s.k === 'process' ? 3 : 4, dur = Math.max(trap(d, v, a), .05);
          seg = { t0, t1: t + dur, k, lin: 1, A: pose, B: F, d, v, a, q0: q, q1: r.q };
        } else {
          let dur = .1; r.q.forEach((x, i) => { const dq = Math.abs(x - q[i]) / D, vm = R.vmax[i]; dur = Math.max(dur, trap(dq, vm, vm / R.acc)); });
          seg = { t0, t1: t + dur, k, q0: q, q1: r.q };
        }
        q = r.q; pose = F;
      } else seg = { t0, t1: t + s.wait, k: s.k || 'wait', q0: q, q1: q };
      if (s.until !== undefined) seg.t1 = Math.max(t, s.until(segs, t)); // waits for a machine
      Object.assign(seg, { g: s.g, name: s.name, id: s.id, ev: s.ev || [], fx: s.fx }); segs.push(seg); t = seg.t1;
    }
  };
  solve(steps); solve([{ ...home, g: home.g, name: 'Back to start', start: true }]);
  return { segs, T: t, pts, bad };
}
export function jointsAt(R, base, prog, t) {
  let s = prog.segs.find(x => t < x.t1) || prog.segs.at(-1);
  const dur = s.t1 - s.t0; if (dur <= 0) return { q: s.q1, s, f: 1 };
  const f = Math.max(0, Math.min(1, (t - s.t0) / dur));
  if (s.lin) {
    const x = s.d > 0 ? at(f * dur, Math.max(trap(s.d, s.v, s.a), .05), s.v, s.a, s.d) / s.d : f;
    const pa = V(0, 0, 0), pb = V(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion(), sc = V(1, 1, 1);
    s.A.decompose(pa, qa, sc); s.B.decompose(pb, qb, sc); pa.lerp(pb, Math.max(0, Math.min(1, x))); qa.slerp(qb, x);
    const ref = s.q0.map((v, i) => v + (s.q1[i] - v) * f);
    return { q: ik(R, base, new T.Matrix4().compose(pa, qa, V(1, 1, 1)), ref).q, s, f: x };
  }
  const w = smooth(f); return { q: s.q0.map((v, i) => v + (s.q1[i] - v) * w), s, f };
}
// Smallest gap between the arm (as thick lines) and the boxes, over the whole cycle.
export function clearance(R, base, prog, boxes, dt = .04) {
  let min = 9, when = 0; const p = V(0, 0, 0), B = boxes.map(b => new T.Box3(V(b[0], b[1], b[2]), V(b[3], b[4], b[5])));
  for (let t = 0; t < prog.T; t += dt) {
    const m = fk(R, jointsAt(R, base, prog, t).q, base).map(x => V(0, 0, 0).setFromMatrixPosition(x));
    for (const [a, b, r] of [[m[1], m[2], R.r], [m[2], m[3], R.r * .8], [m[3], m[5], R.r * .6]])
      for (let i = 0; i <= 8; i++) { p.lerpVectors(a, b, i / 8); for (const x of B) { const d = x.distanceToPoint(p) - r; if (d < min) { min = d; when = t; } } }
  }
  return { min, when };
}
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// One 8 hour shift: every cycle varies a little, and short stops come at random (on average one each 35 min, 2.5 min long).
export function shift(cycle, per, seed = 1, hours = 8) {
  const r = rng(seed), out = [[0, 0]]; let t = 0, n = 0, stops = 0, down = 0; const ex = m => -m * Math.log(1 - r()); let next = ex(2100);
  while (t < hours * 3600) {
    t += cycle * (1 + (r() + r() - 1) * .04);
    if (t > next) { const d = 30 + ex(120); t += d; down += d; stops++; next = t + ex(2100); }
    if (t <= hours * 3600) { n += per; if (t - out.at(-1)[0] * 3600 > 300) out.push([t / 3600, n]); }
  }
  out.push([hours, n]); return { n, stops, down, out };
}
export function shifts(cycle, per, runs = 60) { const a = Array.from({ length: runs }, (_, i) => shift(cycle, per, i * 97 + 5).n).sort((x, y) => x - y); return { low: a[Math.floor(runs * .1)], mid: a[runs >> 1], high: a[Math.floor(runs * .9)] }; }
