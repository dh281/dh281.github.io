// Moves the parcels: dock, long belt, singulator, inductions, sorter, chute, box. No drawing.
// All numbers of G must match blender/thermal.py in the shared 3D kit.
// Side 0 is written in hall coordinates. Side 1 is the same line turned by half a circle.
export const G = { z: -9, y0: .95, y1: 2.16, dock: -49, coll: -42.4, xs: -41.4, xa: -39, xb: -27.5, x1: -24.2, w: 2.0, sx: -24.1, nx: 9, nz: 6, cx: .78, cz: .40, al: -15.4, sc: -13.6, lane: -11.6, laneX: [-10.6, -7.4, -4.2], end: -3.2, loop: { L: 17, R: 5, y: 2.10 }, chX: [2.4, 4.4, 6.4, 8.4, 10.4, 12.4, 14.4, 16.4], doors: [-3.6, 0, 3.6] };
G.sEnd = G.sx + G.nx * G.cx;
const VB = 1.05, VF = 1.95, VL = 2.0;
export const beltY = x => x < G.xa ? G.y0 : x < G.xb ? G.y0 + (x - G.xa) / (G.xb - G.xa) * (G.y1 - G.y0) : G.y1;
export const tilt = x => x > G.xa && x < G.xb ? Math.atan2(G.y1 - G.y0, G.xb - G.xa) : 0;
/** height and angle of a chute at a distance from the middle of the sorter */
export const slope = o => { const u = Math.max(0, Math.min(1, (o - .81) / 2.34)); return [2.03 - .97 * (1.45 * u - .45 * u * u), Math.atan(.97 * (1.45 - .9 * u) / 2.34)]; };
/** the oval of the crossbelt sorter and its carriers */
export function makeLoop({ L, R, y }, pitch = 1.147) {
  const len = 4 * L + 2 * Math.PI * R, N = Math.floor(len / pitch), P = len / N, H = Math.PI * R;
  const path = s => { s = ((s % len) + len) % len; if (s < 2 * L) return [-L + s, -R, 0]; s -= 2 * L; if (s < H) return [L + R * Math.sin(s / R), -R * Math.cos(s / R), s / R]; s -= H; if (s < 2 * L) return [L - s, R, Math.PI]; s -= 2 * L; return [-L - R * Math.sin(s / R), R * Math.cos(s / R), Math.PI + s / R]; };
  return { L, R, y, len, N, path, cars: Array.from({ length: N }, (_, i) => ({ n: i, s: i * P, p: null, spin: 0, on: 0, held: false })) };
}
export class Flow {
  constructor(loop, seed = 5) { this.loop = loop; this.sd = seed; this.sides = [0, 1].map(k => ({ k, crowd: [], dock: [], lanes: [[], [], []], fly: [], next: [0, .6, 1.2], turn: 0, speed: new Float32Array(G.nx * G.nz) })); this.slides = []; this.bad = { cell: 0 }; this.count = 0; for (const c of loop.cars) c.side = -1; }
  rnd() { return (this.sd = (this.sd * 16807) % 2147483647) / 2147483647; }
  make(o) { const r = () => this.rnd(), bag = r() < .34; return { bag, l: bag ? .34 + r() * .14 : .3 + r() * .28, h: bag ? .07 + r() * .06 : .12 + r() * .24, w: bag ? .26 + r() * .1 : .24 + r() * .2, yaw: (r() - .5) * 1.1, tone: Math.floor(r() * 6), hot: 0, v: VB, ...o }; }
  step(dt, move = 1) { const d = dt * move; if (d <= 0) return; for (const q of this.sides) { this.docks(q, d); this.pile(q, d); this.lanes(q, d); } this.sorter(d); for (let i = this.slides.length; i--;) { const p = this.slides[i]; p.u += d / 1.15; if (p.u >= 1) { this.slides.splice(i, 1); this.count++; } } }
  docks(q, d) { // three doors feed one collecting belt
    G.doors.forEach((dz, i) => { q.next[i] -= d; if (q.next[i] <= 0) { q.dock.push(this.make({ x: G.dock - .3, z: dz + (this.rnd() - .5) * .22, i, t: 0 })); q.next[i] = 1.0 + this.rnd() * .75; } });
    const off = [.62, 0, -.62]; for (const p of q.dock) { if (p.x < G.coll + (p.i - 1) * -.45 && !p.turned) p.x += .95 * d; else { p.turned = 1; const g = off[p.i] + p.w * .1; p.z += Math.sign(g - p.z) * Math.min(Math.abs(g - p.z), 1.1 * d); if (Math.abs(p.z - g) < 1) p.x += .75 * d; } }
    q.dock = q.dock.filter(p => { if (p.x > G.xs + .2) { p.v = VB; q.crowd.push(p); return false; } return true; });
  }
  pile(q, d) {
    const L = q.crowd, a = G.sx, b = G.sEnd; L.sort((m, n) => n.x - m.x); let lead = null;
    for (const p of L) { let v = VB; if (p.x > a) { const u = (p.x - a) / (b - a), gap = lead ? lead.x - lead.l / 2 - p.x - p.l / 2 : 9, need = .46 * Math.min(1, .3 + u); v = gap < need && u < 1 ? .12 + .55 * Math.max(0, gap / need) : VF;
        const dz = -p.z; if (u > .75) { let side = false; for (const o of L) if (o !== p && Math.abs(o.x - p.x) < (o.l + p.l) / 2 && Math.abs(o.z - p.z) < (o.w + p.w) / 2 + .03 && Math.sign(o.z - p.z) === Math.sign(dz)) { side = true; break; } if (!side) p.z += Math.sign(dz) * Math.min(Math.abs(dz), d * 1.2); p.yaw *= Math.exp(-2.2 * d); } }
      for (const o of L) if (o !== p && o.x > p.x && Math.abs(o.z - p.z) < (o.w + p.w) / 2 - .02) { const room = o.x - o.l / 2 - p.x - p.l / 2; if (room < .04) v = Math.min(v, Math.max(0, o.v + (room - .04) * 4)); }
      p.v = v; lead = p; }
    for (const p of L) p.x += p.v * d;
    q.crowd = L.filter(p => { if (p.x < G.lane) return true; let k = q.turn; for (let i = 0; i < 3; i++) if (q.lanes[(k + i) % 3].length < q.lanes[k].length) k = (k + i) % 3; q.turn = (k + 1) % 3; p.d = 0; p.lane = k; p.z = 0; q.lanes[k].push(p); return false; }); if (q.crowd.length > 70) q.crowd.length = 70;
    // speed of each small belt = speed of the parcel on it
    q.speed.fill(.75); for (const p of q.crowd) if (p.x > a - .4 && p.x < b + .4) { const i0 = Math.floor((p.x - p.l / 2 - a) / G.cx), i1 = Math.floor((p.x + p.l / 2 - a) / G.cx), k0 = Math.floor((p.z - p.w / 2) / G.cz + G.nz / 2), k1 = Math.floor((p.z + p.w / 2) / G.cz + G.nz / 2); for (let i = Math.max(0, i0); i <= Math.min(G.nx - 1, i1); i++) for (let k = Math.max(0, k0); k <= Math.min(G.nz - 1, k1); k++) q.speed[i * G.nz + k] = p.v; }
  }
  /** point on an induction lane: along the collecting belt, then 45 degrees to the sorter */
  lanePos(k, d) { const run = G.laneX[k] - G.lane, D = 4 * Math.SQRT2; if (d < run - .4) return [G.lane + d, G.z, 0]; const e = d - run; if (e < .4) { const u = (e + .4) / .8, s = u * u * (3 - 2 * u); return [G.lane + run + e * (1 - .29 * u), G.z + Math.max(0, e) * .707 * u, s * Math.PI / 4]; } return [G.laneX[k] + e * .707, G.z + e * .707, Math.PI / 4]; }
  lanes(q, d) {
    const C = this.loop, D = 4 * Math.SQRT2, half = C.len / 2;
    q.lanes.forEach((L, k) => { const run = G.laneX[k] - G.lane, hold = run + D - 1.75; let lead = null;
      for (const p of L) { let t = Math.min(hold, p.d + VF * d); if (lead) t = Math.min(t, lead.d - (lead.l + p.l) / 2 - .16); p.d = Math.max(p.d, t); p.yaw *= Math.exp(-2 * d); lead = p; }
      const p = L[0]; if (p && p.d >= hold - .01) { const T = 1.0, sm = (G.laneX[k] + 4 + C.L) + q.k * half; for (const c of C.cars) { if (c.p || c.held) continue; let e = c.s + VL * T - sm; e = ((e + C.len / 2) % C.len + C.len) % C.len - C.len / 2; if (Math.abs(e) < .045) { c.held = true; L.shift(); q.fly.push({ p, c, t: 0, T, k, d0: p.d, d1: run + D }); break; } } } });
    q.fly = q.fly.filter(f => { f.t += d; if (f.t < f.T) return true; f.c.held = false; f.c.p = f.p; f.p.z = 0; f.p.out = 0; const j = Math.floor(this.rnd() * 16); f.p.to = j % 8; f.p.dir = j < 8 ? 1 : -1; f.p.half = q.k; return false; });
  }
  sorter(d) { const C = this.loop; for (const c of C.cars) { c.s = (c.s + VL * d) % C.len; c.on = 0; const p = c.p; if (!p) continue; const target = G.chX[p.to] + C.L + p.half * C.len / 2, e = ((c.s - target + C.len / 2) % C.len + C.len) % C.len - C.len / 2; if (e > -.62 && e < 3) { c.on = p.dir; p.out = Math.min(2.4, p.out + 8 * d); p.z += p.dir * p.out * d; c.spin -= p.dir * p.out * d; } if (Math.abs(p.z) > .6) { c.p = null; this.slides.push({ p, u: 0, x: G.chX[p.to], x0: C.path(c.s)[0] * (p.half ? -1 : 1), side: -p.dir, k: p.half, r: this.rnd() - .5 }); } } }
  /** calls f(parcel, x, y, z, yaw, tilt) for every parcel */
  each(f) {
    const C = this.loop; for (const q of this.sides) { const s = q.k ? -1 : 1, yaw = q.k ? Math.PI : 0, w = (p, x, y, z, a, t) => f(p, x * s, y, z * s, a + yaw, t);
      for (const p of q.dock) w(p, p.x, p.x > G.coll - 1.1 ? G.y0 : 1.0, G.z + p.z, p.yaw, 0); for (const p of q.crowd) w(p, p.x, beltY(p.x), G.z + p.z, p.yaw, tilt(p.x));
      q.lanes.forEach((L, k) => { for (const p of L) { const [x, z, a] = this.lanePos(k, p.d); w(p, x, G.y1, z, p.yaw - a, 0); } });
      for (const o of q.fly) { const u = o.t / o.T, [x, z] = this.lanePos(o.k, o.d0 + (o.d1 - o.d0) * (u * .35 + u * u * .65)), [cx, cz, h] = C.path(o.c.s), b = Math.max(0, (u - .6) / .4), m = b * b * (3 - 2 * b); f(o.p, (x * s) * (1 - m) + cx * m, G.y1 + .02, (z * s) * (1 - m) + cz * m, yaw - Math.PI / 4 * (1 - m) , 0); } }
    for (const c of C.cars) if (c.p) { const [x, z, h] = C.path(c.s), p = c.p, n = p.z; f(p, x + Math.sin(h) * n, C.y + .005, z - Math.cos(h) * n, p.yaw - h, 0); }
    for (const o of this.slides) { const s = o.k ? -1 : 1, u = o.u, e = Math.min(1, u * 1.5), w = .7 + 3.12 * u, z = -C.R + o.side * w, a = o.x0 + (o.x + o.r * .5 - o.x0) * e, fall = Math.max(0, w - 3.17) / .65, [h, g] = slope(w), y = h - fall * fall * .36, on = Math.min(1, Math.max(0, (w - .85) * 5)); f(o.p, a * s, y, z * s, o.p.yaw * (1 - .6 * e) + (o.k ? Math.PI : 0) + u * o.r, 0, o.side * s * g * on * (1 - fall)); }
  }
}
