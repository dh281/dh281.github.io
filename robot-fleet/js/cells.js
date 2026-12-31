// What moves in the robot cells: four large arms, wood pallets, cartons, film and the turning arm of the wrapper. Everything in metres.
import * as T from 'three';
import * as K from 'app/kit';
import { RoundedBoxGeometry } from 'three/roundedbox';
import { W, H, CELL as U, WRAPPER, WRAP, MACHINE, cx, cy } from 'app/engine';
import { face } from 'app/building';

const X = x => (x - (W - 1) / 2) * U, Z = y => (y - (H - 1) / 2) * U, V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
const DECK = .42, WOOD = .145, BELT = 1.0, BOX = { w: .56, h: .364, d: .476 }, BELT_Z = Z(14);
// the arm of the kit, size X, on a pedestal. TL = tool length
const R = { h: .85, a1: .38, L1: 1.35, L2: 1.65, lw: .20, r: .165, TL: .34, ped: .60 };
const seat = i => [(i % 2 ? .287 : -.287), WOOD + (i >> 2) * (BOX.h + .003), ((i >> 1) % 2 ? .245 : -.245)]; // where box number i stands on its pallet
const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), wob = (a, b) => Math.sin(a * 91.7 + b * 47.3) * 43758.5 % 1;

const fk = q => { const m = [], M = new T.Matrix4(), t = (x, y) => new T.Matrix4().makeTranslation(x, y, 0), r = (a, k) => new T.Matrix4()['makeRotation' + k](a); for (const s of [[r(q[0], 'Y')], [t(R.a1, R.h), r(q[1], 'Z')], [t(R.L1, 0), r(q[2], 'Z')], [t(R.L2, 0), r(q[3], 'X')], [r(q[4], 'Z')], [t(R.lw, 0), r(q[5], 'X')]]) { s.forEach(x => M.multiply(x)); m.push(M.clone()); } return m; };
function reach(yaw, r, y) { // cups at distance r and height y, tool straight down, box edges along the hall
  const dx = r - R.a1, dy = y + R.TL + R.lw - R.ped - R.h, d = Math.min(R.L1 + R.L2 - .004, Math.hypot(dx, dy)), a = Math.atan2(dy, dx), b = Math.acos((R.L1 ** 2 + d * d - R.L2 ** 2) / (2 * R.L1 * d)), c = Math.acos((R.L1 ** 2 + R.L2 ** 2 - d * d) / (2 * R.L1 * R.L2)), q1 = yaw - PI / 2;
  return [q1, a + b, c - PI, 0, -PI / 2 - (a + b + c - PI), q1];
}
function carton(kind, aniso) { // one picture for all six sides
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), made = kind === 'made', base = made ? '#e9e6dd' : '#c1935c', ink = made ? '#1d5a9e' : '#5d3f20'; let s = made ? 11 : 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const side = (X0, Y0, w, h, top) => { x.save(); x.beginPath(); x.rect(X0, Y0, w, h); x.clip(); x.translate(X0, Y0); x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = rnd() < .5 ? '#00000009' : '#ffffff0c'; x.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 120, 1 + rnd() * 2); }
    if (made && !top) { x.fillStyle = ink; x.fillRect(0, h * .70, w, h * .30); x.beginPath(); x.moveTo(0, h * .70); x.lineTo(w * .55, h * .70); x.lineTo(0, h * .38); x.fill(); x.fillStyle = '#fff'; face(x, h * .15); x.fillText('READY TO SHIP', w * .06, h * .90); }
    x.fillStyle = made ? '#cfd6d8' : '#d9bd8c'; if (top) x.fillRect(0, h / 2 - 32, w, 64); else x.fillRect(w / 2 - 30, 0, 60, h * .20); x.fillStyle = '#00000040'; if (top) x.fillRect(0, h / 2 - 1.5, w, 3);
    const lx = w * .62, ly = h * (top ? .10 : .12), lw = w * .30, lh = h * (top ? .22 : .32); x.fillStyle = '#f6f5f1'; x.fillRect(lx, ly, lw, lh); x.fillStyle = '#15171a'; for (let u = lx + 12; u < lx + lw - 14;) { const b = 1.5 + rnd() * 4; x.fillRect(u, ly + 10, b, lh * .52); u += b + 2 + rnd() * 4; } x.fillRect(lx + 12, ly + lh * .74, lw * .6, 5); x.fillRect(lx + 12, ly + lh * .86, lw * .4, 5);
    if (!top) { x.fillStyle = ink; for (const u of [w * .08, w * .17]) { x.beginPath(); x.moveTo(u - 20, h * .34); x.lineTo(u, h * .22); x.lineTo(u + 20, h * .34); x.fill(); x.fillRect(u - 6, h * .33, 12, h * .17); } x.fillRect(w * .045, h * .52, w * .17, 6); if (!made) { face(x, h * .10); x.fillText('THIS SIDE UP', w * .05, h * .90); face(x, h * .10, 600); x.textAlign = 'right'; x.fillText('24 PCS', w * .94, h * .90); x.textAlign = 'left'; } }
    const e = 26; for (const [a, b, p, q, u, v] of [[0, 0, w, e, 0, 1], [0, h - e * 1.6, w, e * 1.6, 0, -1], [0, 0, e, h, 1, 0], [w - e, 0, e, h, -1, 0]]) { const g = x.createLinearGradient(u < 0 ? w : 0, v < 0 ? h : 0, u < 0 ? w - e : u * e, v < 0 ? h - e * 1.6 : v * e); g.addColorStop(0, '#0a080570'); g.addColorStop(.25, '#0a080524'); g.addColorStop(1, '#0a080500'); x.fillStyle = g; x.fillRect(a, b, p, q); } x.restore(); };
  side(0, 0, 560, 364); side(560, 0, 464, 364); side(0, 364, 1024, 660, true); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso;
  const g = new RoundedBoxGeometry(BOX.w - .008, BOX.h - .002, BOX.d - .008, 1, .006), p = g.attributes.position, uv = g.attributes.uv, A = [[560, 0, 464, 364], [0, 364, 1024, 660], [0, 0, 560, 364]], k = v => Math.max(.004, Math.min(.996, v)); g.translate(0, BOX.h / 2, 0);
  g.groups.forEach((q, n) => { const [X0, Y0, w, h] = A[n >> 1]; for (let i = q.start; i < q.start + q.count; i++) { const a = p.getX(i) / BOX.w + .5, b = 1 - p.getY(i) / BOX.h, d = p.getZ(i) / BOX.d + .5, [u, v] = [[1 - d, b], [d, b], [a, d], [a, d], [a, b], [1 - a, b]][n]; uv.setXY(i, (X0 + k(u) * w) / 1024, 1 - (Y0 + k(v) * h) / 1024); } }); g.clearGroups(); return [g, new T.MeshStandardMaterial({ map: t, roughness: .8 })];
}
function film() { // stretched film: thin streaks that catch the light
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, 256, 512); let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(255,255,255,${r() * .30})`; x.lineWidth = .6 + r() * 3; const y = r() * 512; x.beginPath(); x.moveTo(-5, y); x.quadraticCurveTo(128, y + (r() - .5) * 30, 261, y + (r() - .5) * 46); x.stroke(); }
  const t = new T.CanvasTexture(c); return new T.MeshStandardMaterial({ color: '#eaf5fa', roughness: .14, metalness: .1, transparent: true, opacity: .62, alphaMap: t, depthWrite: false });
}

class Cells {
  constructor(scene, fleet) { this.s = scene; this.f = fleet; }
  many(group, n) { return group.children.map(o => { const i = new T.InstancedMesh(o.geometry, o.material, n); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; i.count = 0; this.s.add(i); return i; }); }
  async load(tint, aniso) {
    const s = this.s, F = this.f, [pal, warm, roll, ...rob] = await Promise.all([K.model('fleet', 'pallet12'), K.model('fleet', 'warm', tint), K.model('fleet', 'wroll', tint), ...F.arms.map(() => K.robot('X', tint))]); this.wood = this.many(pal, 60); this.wood.forEach(w => w.setColorAt(0, new T.Color(1, 1, 1)));
    for (const k of ['raw', 'made']) { const [g, m] = carton(k, aniso), i = this[k] = new T.InstancedMesh(g, m, 600); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; i.setColorAt(0, new T.Color(1, 1, 1)); s.add(i); }
    this.wrap = new T.InstancedMesh(new T.BoxGeometry(1.165, 1, 1.0).translate(0, .5, 0), film(), 30); this.wrap.frustumCulled = false; this.wrap.receiveShadow = true; s.add(this.wrap);
    this.arms = await Promise.all(F.arms.map(async (a, i) => { const v = rob[i], x = X(a.x), z = Z(12); v.root.position.set(x, R.ped, z); v.parts[5].add(await K.model('fleet', 'vacuum', tint)); s.add(v.root);
      const t = K.sticker(.46, .12, (g, w, h) => { g.fillStyle = '#23272c'; face(g, h * .95); g.textAlign = 'center'; g.fillText('R' + a.no, w / 2, h * .88); }, { px: 1200 }); t.position.set(R.L1 * .52, 0, R.r * 1.285); v.parts[1].add(t);
      const hoses = [K.hose(.024), K.hose(.013, 'blue')]; s.add(...hoses);
      const eyes = a.type === 'unload' ? a.places.map(q => { const k = new T.Mesh(new T.ConeGeometry(.98, 3.2, 4, 1, true).rotateY(PI / 4), this.cm ||= new T.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: .10, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); k.position.set(X(q.x), 2.2, z); s.add(k); return { q, k }; }) : [];
      return { a, v, x, z, eyes, hoses, last: { yaw: 0, r: 2.1, y: 2.2 }, from: null, to: null, key: '' }; }));
    const m = this.mast = new T.Group(); m.position.set(X(cx(WRAPPER)), 0, Z(cy(WRAPPER))); m.add(warm, roll); this.roll = roll; this.sheet = new T.Mesh(new T.PlaneGeometry(1, .5), this.wrap.material); const p = V(.80, 0, .15), q = V(.18, 0, .53); this.sheet.position.copy(p).add(q).multiplyScalar(.5); this.sheet.scale.x = p.distanceTo(q); this.sheet.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); this.sheet.material.side = T.DoubleSide; m.add(this.sheet); s.add(m);
    // the finished models already hold their light, so moving shadows need a surface of their own on belt and lanes
    const sm = new T.ShadowMaterial({ opacity: .5, color: '#0b1014' }), catcher = (w, d, x, y, z) => { const k = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), sm); k.position.set(x, y, z); k.receiveShadow = true; s.add(k); return k; };
    this.hide = [catcher(X(24.8) - X(3.1), .66, (X(24.8) + X(3.1)) / 2, BELT + .001, BELT_Z), ...F.places.filter(q => q.type === 'in' || q.type === 'out').map(q => catcher(1.3, 5.2, X(q.x), DECK + .001, Z(0) - 3.26))];
  }
  update(dt, t) {
    const F = this.f, M = this.M ||= new T.Matrix4(), Q = this.Q ||= new T.Quaternion(), P = this.P ||= V(), S = this.S ||= V(1, 1, 1), UP = this.UP ||= V(0, 1, 0), col = this.C ||= new T.Color(), n = { raw: 0, made: 0 }; let w = 0, k = 0;
    const crate = (made, x, y, z, a = 0, b = 0, sh = 1) => { const m = made ? 'made' : 'raw'; if (n[m] >= 600) return; M.compose(P.set(x + wob(a, b) * .005, y, z + wob(b, a) * .005), Q.setFromAxisAngle(UP, wob(a + 3, b) * .014), S.setScalar(1)); this[m].setMatrixAt(n[m], M); this[m].setColorAt(n[m]++, col.setScalar(sh * (.95 + .05 * wob(a, b + 7)))); };
    for (const p of F.pallets) {
      const a = p.robot, q = p.place, x = X(a ? a.x : q.x), y = a ? Math.max(DECK, .385 + a.lift * .105) : DECK, z = Z(a ? a.y : q.y) - p.slide * 6.3, sh = 1 - .55 * ease((p.slide - .72) / .25); if (w < 60) { M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, wob(p.id, 1) * .008), S.setScalar(1)); for (const m of this.wood) { m.setMatrixAt(w, M); m.setColorAt(w, col.setScalar(sh * (.9 + .1 * wob(p.id, 4)))); } w++; }
      const made = p.kind === 'done' || q?.type === 'load' || (p.kind === 'empty' && p.n > 0 && q?.type !== 'unload'); for (let i = 0; i < p.n; i++) { const s = seat(i); crate(made, x + s[0], y + s[1], z + s[2], p.id, i, sh); }
      if (p.wrapped > 0 && k < 30) { M.compose(P.set(x, y + .02, z), Q.identity(), S.set(1, Math.max(.02, p.wrapped * (WOOD + 3 * BOX.h)), 1)); this.wrap.setMatrixAt(k++, M); }
    }
    for (const b of F.belt) crate(b.made, X(b.x), BELT, BELT_Z, b.id || 1, 2);
    for (const c of this.arms) {
      const { a, v } = c, key = a.cycles + a.phase, spot = (p, i) => { const s = seat(i), dx = X(p.x) + s[0] - c.x, dz = s[2]; return { yaw: Math.atan2(dx, dz), r: Math.hypot(dx, dz), y: DECK + s[1] + BOX.h }; }, belt = { yaw: 0, r: BELT_Z - c.z, y: BELT + BOX.h };
      if (key !== c.key) { c.key = key; c.from = { ...c.last }; const un = a.type === 'unload'; if (a.phase === 'take') c.to = un ? spot(a.place, a.place.pallet.n - 1) : belt; else if (a.phase === 'put') c.to = un ? belt : spot(a.place, a.index); else c.to = null; }
      if (c.to) { const p = Math.min(1, a.t / a.dur), across = ease((p - .12) / .7), top = 2.08, y = p < .5 ? c.from.y + (Math.max(top, c.from.y) - c.from.y) * ease(p / .32) : top + (c.to.y - top) * ease((p - .62) / .38), sag = Math.sin(across * PI) * .42; c.last = { yaw: c.from.yaw + (c.to.yaw - c.from.yaw) * across, r: c.from.r + (c.to.r - c.from.r) * across - sag, y }; }
      const f = fk(reach(c.last.yaw, c.last.r, c.last.y)); v.set(f); if (a.box) crate(a.box.made || a.type === 'load', c.x + Math.sin(c.last.yaw) * c.last.r, c.last.y - BOX.h, c.z + Math.cos(c.last.yaw) * c.last.r, a.box.id || 1, 2);
      const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m).add(v.root.position), dir = (m, x, y, z, l) => V(x, y, z).transformDirection(m).multiplyScalar(l); [[0, 0], [.035, .03]].forEach(([o, u], i) => c.hoses[i].set(at(f[2], -R.L2 * .24 + R.L2, R.r * 1.16, u * 2), dir(f[2], .8, .7, 0, .50 + o * 2), at(f[5], .075, .125 + o * .3, u), dir(f[5], -1, .9, 0, .34 + o)));
      for (const { q, k } of c.eyes) k.visible = a.place?.cell === q.cell && (a.phase === 'put' || (a.phase === 'take' && a.t < .5));
    }
    for (const m of this.wood) { m.count = w; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } for (const m of ['raw', 'made']) { this[m].count = n[m]; this[m].instanceMatrix.needsUpdate = this[m].instanceColor.needsUpdate = true; } this.wrap.count = k; this.wrap.instanceMatrix.needsUpdate = true;
    // the wrapper turns while a pallet is inside and always stops beside the way of the robots
    const r = F.robots.find(a => a.state === 'at wrapper'), u = r?.load?.wrapped || 0, on = u > 0 && u < 1; this.mast.rotation.y = on ? ease(u) * PI * 18 : 0; this.roll.position.y = on ? .75 + u * .95 : .75; this.sheet.visible = on; this.sheet.position.y = this.roll.position.y;
  }
}
export { Cells };
