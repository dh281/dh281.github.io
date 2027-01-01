// The 3D cells, drawn in code. Reads the timed program and shows the state at any moment.
import * as T from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { fk, jointsAt, ROBOTS } from './engine.js';
import { plant } from './plant.js';
import { tcp, PCB, W, H } from './projects.js';
import { weldCell } from './weldcell.js';
import { assemblyCell, electronicsCell, tendingCell } from './cells.js';
import { finish, clear, hands } from '../kit/kit.js';
const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, INK = '#23262b', CLAY = '#f6f3ec', STEEL = '#aeb4ba';
const M = (color, rough = .55, metal = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
const mats = { clay: M(CLAY, .5), ink: M(INK, .6), steel: M(STEEL, .32, .75), dark: M('#4a4f57', .5, .3), belt: M('#33373d', .85), light: M('#dcdcd6', .6), brass: M('#d9a441', .3, .7), cast: M('#8d959d', .6, .45), glass: M('#bfe3ee', .1, 0, { transparent: true, opacity: .28 }) };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z, r = .012) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z);
const cyl = (r, h, m, x, y, z, ax = 'y', r2 = r) => { const o = mesh(new T.CylinderGeometry(r2, r, h, 40), m, x, y, z); if (ax === 'x') o.rotation.z = -PI / 2; if (ax === 'z') o.rotation.x = PI / 2; return o; };
const group = (...a) => { const g = new T.Group(); g.add(...a); return g; };
const place = m => { const g = new T.Group(); g.matrixAutoUpdate = false; g.matrix.copy(m); return g; };

/* ---------- robot ---------- */
function link(len, r0, r1, w, m) { // tapered arm along +x with rounded ends
  const s = new T.Shape(); s.absarc(0, 0, r0, PI / 2, PI * 1.5); s.absarc(len, 0, r1, -PI / 2, PI / 2); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 4, curveSegments: 28 }); g.translate(0, 0, -w / 2); return mesh(g, m);
}
function robot(R, ped, accent) {
  const r = R.r, root = new T.Group(), parts = Array.from({ length: 6 }, () => { const g = new T.Group(); g.matrixAutoUpdate = false; root.add(g); return g; });
  const base = group(cyl(r * 2.3, .03, mats.ink, 0, .015, 0), cyl(r * 1.9, R.h * .34, mats.clay, 0, R.h * .17 + .02, 0, 'y', r * 1.65), box(r * 2, R.h * .2, r * 1.7, mats.clay, -r * 1.9, R.h * .13 + .02, 0, .02));
  if (ped > .02) base.add(cyl(r * 2.1, ped, mats.dark, 0, -ped / 2, 0), cyl(r * 3.1, .03, mats.ink, 0, -ped + .015, 0));
  root.add(base);
  parts[0].add(cyl(r * 1.68, R.h * .2, accent, 0, R.h * .47, 0), cyl(r * 1.68, R.h * .22, mats.clay, 0, R.h * .67, 0, 'y', r * 1.5), box(R.a1 + r * 2.4, R.h * .36, r * 1.9, mats.clay, R.a1 * .5, R.h * .86, 0, .03));
  parts[1].add(cyl(r * 1.45, r * 3.5, mats.ink, 0, 0, 0, 'z'), cyl(r * 1.15, r * 3.9, accent, 0, 0, 0, 'z'), (() => { const l = link(R.L1, r * 1.25, r * .98, r * 1.05, mats.clay); l.position.z = r * 1.05; return l; })());
  parts[2].add(cyl(r * 1.05, r * 3.1, mats.ink, 0, 0, 0, 'z'), cyl(r * .8, r * 3.4, accent, 0, 0, 0, 'z'), link(R.L2 * .28, r * 1.02, r * .85, r * 1.0, mats.clay), cyl(r * .8, R.L2 * .28, mats.clay, R.L2 * .33, 0, 0, 'x', r * .66), cyl(r * .68, .02, accent, R.L2 * .475, 0, 0, 'x'));
  // the forearm turns with joint 4, so it hangs on part 3
  parts[3].add(cyl(r * .62, R.L2 * .44, mats.clay, -R.L2 * .29, 0, 0, 'x', r * .5), box(r * 1.3, r * .9, r * .34, mats.clay, -r * .2, 0, r * .52, .012), box(r * 1.3, r * .9, r * .34, mats.clay, -r * .2, 0, -r * .52, .012), cyl(r * .42, r * 1.44, mats.ink, 0, 0, 0, 'z'));
  const hose = (pts, w = .16) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 32, r * w, 10), mats.ink);
  parts[1].add(hose([[-r * .4, r * 1.5, r * .2], [R.L1 * .2, r * 1.42, r * .9], [R.L1 * .55, r * 1.3, r * .9], [R.L1 * .9, r * 1.25, r * .6]]), box(r * .3, r * .5, r * .5, mats.dark, R.L1 * .3, r * 1.3, r * .9), box(r * .3, r * .5, r * .5, mats.dark, R.L1 * .7, r * 1.2, r * .9));
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; parts[1].add(cyl(r * .07, r * .05, mats.steel, Math.cos(a) * r * .9, Math.sin(a) * r * .9, r * 1.97, 'z')); }
  parts[3].add(hose([[-R.L2 * .5, r * .75, r * .35], [-R.L2 * .3, r * .86, r * .3], [-R.L2 * .12, r * .8, r * .2], [R.lw * .3, r * .72, 0]], .12));
  parts[4].add(cyl(r * .4, R.lw * .9, mats.clay, R.lw * .4, 0, 0, 'x'), mesh(new T.SphereGeometry(r * .43, 28, 20), mats.clay));
  parts[5].add(cyl(r * .44, .018, mats.ink, -.009, 0, 0, 'x'));
  return { root, parts, set(q) { fk(R, q, new T.Matrix4()).forEach((m, i) => parts[i].matrix.copy(m)); } };
}
/* ---------- tools: bodies along +x of the tool frame ---------- */
function arm(ax, side, deg, ...a) { const g = place(tcp(ax, side, deg, 0)); g.add(...a); return g; }
const gripper = (len, w, over, s = 1) => { const f = []; for (const k of [-1, 1]) { const o = box(len * .42 + over, .016 * s, .03 * s, mats.steel, len - (len * .42 - over) / 2, 0, k * (w + .008 * s), .004); o.rotation.x = PI / 2; f.push(o); } return [box(len * .58, .062 * s, .075 * s + w, mats.ink, len * .29, 0, 0, .01), ...f]; };
const driver = (len, y) => [cyl(.022, len * .62, mats.ink, len * .31, y, 0, 'x'), cyl(.024, .02, mats.brass, len * .5, y, 0, 'x'), cyl(.009, len * .4, mats.steel, len * .8, y, 0, 'x')];

/* ---------- small people for scale ---------- */
function person(color) {
  const c = M(color, .7), legs = [-1, 1].map(k => { const l = group(cyl(.062, .8, mats.ink, 0, -.4, 0, 'y', .085), box(.23, .07, .1, mats.dark, .045, -.8, 0, .025)); l.position.set(0, .835, k * .09); return l; }), g = group(...legs, cyl(.15, .56, c, 0, 1.08, 0, 'y', .19), cyl(.05, .14, M('#c99672', .7), 0, 1.42, 0), mesh(new T.SphereGeometry(.15, 28, 14, 0, PI * 2, 0, PI / 2), c, 0, 1.355, 0), mesh(new T.SphereGeometry(.105, 28, 20), M('#c99672', .7), 0, 1.56, 0));
  g.children.at(-2).scale.y = .35;
  g.legs = legs; g.add(cyl(.186, .05, M('#e9e36a', .5), 0, 1.14, 0, 'y', .189), cyl(.168, .05, M('#e9e36a', .5), 0, .98, 0, 'y', .171));
  const cap = mesh(new T.SphereGeometry(.113, 28, 14, 0, PI * 2, 0, PI / 2), mats.clay, 0, 1.575, 0); g.add(cap, box(.12, .014, .16, mats.clay, .1, 1.58, 0, .006));
  g.arms = [-1, 1].map(k => { const a = group(cyl(.045, .5, c, 0, -.25, 0)); a.add(mesh(new T.SphereGeometry(.05, 16, 12), M('#c99672', .7), 0, -.52, 0)); a.position.set(0, 1.32, k * .23); g.add(a); return a; });
  return g;
}
const belt = (len, w, top, axis) => { const g = group(box(axis === 'x' ? len : w, .05, axis === 'x' ? w : len, mats.belt, 0, top - .028, 0, .02));
  for (const k of [-1, 1]) g.add(box(axis === 'x' ? len : .025, .075, axis === 'x' ? .025 : len, mats.clay, axis === 'x' ? 0 : k * (w / 2 + .012), top - .035, axis === 'x' ? k * (w / 2 + .012) : 0));
  for (const e of [-.36, 0, .36]) for (const k of [-1, 1]) g.add(axis === 'x' ? box(.04, top - .07, .04, mats.dark, e * len, (top - .07) / 2, k * w * .4) : box(.04, top - .07, .04, mats.dark, k * w * .4, (top - .07) / 2, e * len)); return g; };

const seams = (w, h, x, y, z, face) => { // thin joints, a vent and a handle on a sheet metal side; face: 'x' or 'z', sign gives the side
  const k = Math.sign(face), ax = Math.abs(face) === 1 ? 'x' : 'z', b = (a, hh, u, v, m, t = .008) => ax === 'x' ? box(t, hh, a, m, x, y + v, z + u, .002) : box(a, hh, t, m, x + u, y + v, z, .002), l = [];
  l.push(b(w * .86, .005, 0, h * .42, mats.dark), b(w * .86, .005, 0, -h * .42, mats.dark), b(.005, h * .84, -w * .43, 0, mats.dark), b(.005, h * .84, w * .43, 0, mats.dark)); for (let i = 0; i < 6; i++) l.push(b(w * .3, .008, w * .18, -h * .32 + i * .022, mats.ink)); l.push(b(.02, Math.min(.16, h * .3), -w * .34, 0, mats.ink, .03)); return group(...l); };
/* ---------- the four cells: returns { root, objs, tool, tick } ---------- */
const CELLS = {
  assembly(c, col) {
    const root = new T.Group(), objs = {}, accent = M(col, .5), hx = .86;
    const conv = belt(3.3, .3, .80, 'z'); conv.position.x = hx; root.add(conv);
    for (const z of [-1.62, 1.62]) root.add(box(.46, .62, .42, mats.clay, hx, .98, z, .03), box(.47, .05, .43, accent, hx, 1.22, z, .01), box(.3, .3, .01, mats.ink, hx, .95, z - Math.sign(z) * .212, .003), seams(.42, .5, hx + .232, .93, z, 1), box(.4, .66, .36, mats.dark, hx, .34, z, .02), cyl(.012, .05, mats.steel, hx + .1, 1.3, z), cyl(.03, .05, M('#23c25a', .4, 0, { emissive: '#23d160', emissiveIntensity: 1 }), hx + .1, 1.34, z));
    const cover = () => { const g = group(cyl(.1, .025, mats.steel, .0125, 0, 0, 'x'), cyl(.034, .04, mats.steel, -.018, 0, 0, 'x')); for (let i = 0; i < 6; i++) g.add(cyl(.013, .004, mats.ink, -.001, Math.cos(i * PI / 3) * .078, Math.sin(i * PI / 3) * .078, 'x')); return g; };
    const bolt = () => group(cyl(.0115, .014, mats.brass, 0, .007, 0));
    const housing = done => { const g = group(box(.26, .03, .28, mats.dark, 0, .815, 0), cyl(.088, .15, mats.cast, 0, .905, 0), cyl(.1, .025, mats.cast, 0, .9875, 0), cyl(.034, .13, mats.cast, 0, .90, .1, 'z'), cyl(.05, .016, mats.cast, 0, .90, .16, 'z'));
      if (done) { const k = place(new T.Matrix4().makeTranslation(0, 1.025, 0).multiply(new T.Matrix4().makeRotationZ(-PI / 2))); k.add(cover()); g.add(k); for (let i = 0; i < 6; i++) { const b = bolt(); b.position.set(Math.cos(i * PI / 3) * .078, 1.025, Math.sin(i * PI / 3) * .078); g.add(b); } } return g; };
    objs.hOld = housing(1); objs.hNew = housing(0); objs.cover = cover();
    for (let i = 0; i < 6; i++) { objs['b' + i] = bolt(); objs['b' + i].home = new T.Matrix4().makeTranslation(hx + Math.cos(i * PI / 3) * .078, 1.025, Math.sin(i * PI / 3) * .078); }
    root.add(box(.34, .9, .56, mats.clay, .56, .45, -.76, .03), box(.35, .04, .57, accent, .56, .84, -.76, .01), box(.32, .34, .26, mats.steel, .56, 1.07, -.93, .02), cyl(.17, .2, mats.steel, .56, 1.32, -.93, 'y', .22), box(.2, .16, .01, mats.ink, .56, 1.0, -.797, .003), seams(.46, .7, .732, .42, -.76, 1));
    const tool = group(box(.10, .11, .11, mats.ink, .05, 0, 0), arm(.10, 0, 45, ...gripper(.16, .03, .02)), arm(.10, 0, -45, ...(c.concept === 'B' ? [box(.07, .21, .07, mats.dark, .05, 0, 0), ...driver(.22, .078), ...driver(.22, -.078)] : driver(.22, 0))));
    const p = person('#3b4a5c'); p.position.set(1.35, 0, -2.15); p.rotation.y = -2.2; root.add(p);
    return { root, objs, tool, cam: [2.9, 1.62, 1.95], look: [.35, 1.0, -.1], fit: 1.72 };
  },
  electronics(c, col) {
    const root = new T.Group(), objs = {}, accent = M(col, .5), board = M('#17324a', .5), gold = mats.brass;
    root.add(box(1.35, .07, 1.7, mats.clay, .28, .765, 0, .02), box(1.36, .02, 1.71, accent, .28, .74, 0, .008)); for (const x of [-.3, .86]) for (const z of [-.76, .76]) root.add(box(.06, .73, .06, mats.dark, x, .365, z));
    for (const x of [-.108, .108]) root.add(box(.025, .045, 1.9, mats.ink, PCB.x + x, .82, 0, .006));
    for (const z of [-.94, .94]) root.add(box(.36, .3, .3, mats.clay, PCB.x, .93, z, .03), box(.365, .03, .305, accent, PCB.x, 1.03, z, .008), box(.23, .11, .01, mats.ink, PCB.x, .87, z - Math.sign(z) * .152, .003), seams(.28, .2, PCB.x + .181, .92, z, 1));
    const part = i => i % 2 === 0 ? group(box(.007, .062, .062, mats.steel, .026, 0, 0, .002), ...[-2, -1, 0, 1, 2].map(k => box(.026, .055, .005, mats.steel, .013, 0, k * .012, .001)))
      : group(box(.018, .085, .024, i === 1 ? accent : mats.clay, .009, 0, 0, .003), ...[-3, -2, -1, 0, 1, 2, 3].map(k => box(.008, .003, .012, gold, .02, k * .011, 0, .001)));
    const pcb = done => { const g = group(box(.2, .008, .25, board, 0, 0, 0, .003)); for (const [x, z, w, d] of [[0, -.01, .04, .04], [.06, -.005, .02, .03], [-.065, -.01, .03, .014], [.0, .1, .05, .014], [-.02, -.11, .02, .012]]) g.add(box(w, .008, d, mats.ink, x, .008, z, .002)); for (let k = 0; k < 9; k++) g.add(box(.006, .004, .009, gold, -.085 + k * .021, .006, .036 - (k % 2) * .07, .001));
      for (const [x, z] of PCB.sites) g.add(box(.05, .002, .06, gold, x, .005, z, .001));
      if (done) PCB.sites.forEach(([x, z], i) => { const h = [.03, .02, .03, .02][i], k = place(new T.Matrix4().makeTranslation(x, .006 + h, z).multiply(new T.Matrix4().makeBasis(V(0, -1, 0), V(1, 0, 0), V(0, 0, 1)))); k.add(part(i)); g.add(k); }); return g; };
    objs.pOld = pcb(1); objs.pNew = pcb(0); for (let i = 0; i < 4; i++) objs['e' + i] = part(i);
    root.add(box(.36, .07, .16, mats.dark, .28, .836, -.40, .008), box(.4, .15, .22, mats.clay, .28, .875, -.60, .02), box(.405, .02, .225, accent, .28, .92, -.60, .006));
    const ring = M('#ffffff', .4, 0, { emissive: '#ffffff', emissiveIntensity: .25 }); root.add(box(.08, .06, .08, mats.ink, .36, .83, -.22), cyl(.036, .02, ring, .36, .87, -.22), cyl(.02, .024, mats.ink, .36, .871, -.22));
    const g = () => gripper(.12, .03, .012, .55), tool = group(box(.07, c.concept === 'B' ? .11 : .06, .07, mats.ink, .035, 0, 0), ...(c.concept === 'B' ? [arm(.07, .036, 0, ...g()), arm(.07, -.036, 0, ...g())] : [arm(.07, 0, 0, ...g())]));
    return { root, objs, tool, cam: [2.0, 1.72, 1.2], look: [.2, 1.1, -.08], fit: 1.08, tick: (t, s, tip) => { ring.emissiveIntensity = s.fx === 'flash' ? 1.4 : .25; } };
  },
  welding(c, col, S) {
    const root = new T.Group(), accent = M(col, .5), turn = c.concept === 'B', table = new T.Group(); table.position.set(turn ? W.cx : W.x, 0, 0); root.add(table);
    const beadM = () => M('#6d625c', .45, .5, { emissive: '#ff6a1f', emissiveIntensity: 0 });
    const work = () => { const g = group(box(.32, .012, .34, mats.steel, 0, W.y + .006, 0, .003)); g.beads = [];
      for (const k of [-1, 1]) g.add(box(.012, .13, .29, mats.steel, k * W.ux, W.y + .077, 0, .003), box(.1, .02, .05, accent, 0, W.y + .024, k * .15, .004));
      [[-1, -1], [-1, 1], [1, 1], [1, -1]].forEach(([sd, h]) => { const z0 = sd < 0 ? (h < 0 ? -W.gap / 2 - W.seam : W.gap / 2) : (h > 0 ? W.gap / 2 + W.seam : -W.gap / 2), dir = sd < 0 ? 1 : -1, b = cyl(.0075, W.seam, beadM(), sd * (W.ux + .009), W.y + .016, z0 + dir * W.seam / 2, 'z'); b.z0 = z0; b.dir = dir; g.add(b); g.beads.push(b); }); return g; };
    const P1 = work(), P2 = work(), dx = W.cx - W.x;
    if (turn) { P1.position.x = -dx; P2.position.x = dx; table.add(P1, P2, box(1.52, .06, .56, mats.clay, 0, .785, 0, .02), box(1.53, .02, .57, accent, 0, .765, 0, .008), box(.03, .95, .66, M('#f3d9c8', .5, 0, { transparent: true, opacity: .8 }), 0, 1.28, 0)); root.add(cyl(.2, .72, mats.dark, W.cx, .38, 0, 'y', .16), cyl(.36, .04, mats.ink, W.cx, .02, 0)); }
    else table.add(P1, box(.56, .06, .56, mats.clay, 0, .785, 0, .02), box(.57, .02, .57, accent, 0, .765, 0, .008), cyl(.14, .75, mats.dark, 0, .375, 0), cyl(.28, .04, mats.ink, 0, .02, 0));
    root.add(cyl(.055, .9, mats.dark, .52, .45, -.62), cyl(.07, .05, accent, .52, .9, -.62), box(.4, .95, .62, mats.clay, -.55, .475, -.75, .03), box(.02, .3, .4, mats.ink, -.345, .68, -.75), cyl(.11, .84, accent, -.6, .44, -.2), cyl(.05, .1, mats.steel, -.6, .9, -.2));
    const p = person('#3b4a5c'); p.position.set(turn ? 2.42 : 1.42, 0, turn ? .0 : .05); p.rotation.y = PI; root.add(p);
    const neck = arm(.24, 0, -35, cyl(.013, .15, mats.steel, .075, 0, 0, 'x'), cyl(.009, .02, mats.brass, .158, 0, 0, 'x'));
    const tool = group(cyl(.03, .07, mats.ink, .035, 0, 0, 'x'), cyl(.021, .18, mats.ink, .15, 0, 0, 'x'), mesh(new T.SphereGeometry(.021, 20, 14), mats.ink, .24, 0, 0), neck);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: S.glowMap, color: '#fff2dc', depthTest: false, blending: T.AdditiveBlending, depthWrite: false, transparent: true })), lamp = new T.PointLight('#cfe4ff', 0, 1.8, 1.6), N = 60, geo = new T.BufferGeometry(), arr = new Float32Array(N * 3); geo.setAttribute('position', new T.BufferAttribute(arr, 3));
    const sparks = new T.Points(geo, new T.PointsMaterial({ color: '#ffe08a', size: .02, transparent: true })); sparks.frustumCulled = false; root.add(glow, lamp, sparks);
    return { root, objs: {}, tool, cam: [2.5, 1.55, 2.6], look: [.75, 1.0, -.1], fit: 1.62, tick: (t, s, tip, prog) => {
      const a = Math.min(1, t / 3.6); table.rotation.y = turn ? PI * a * a * (3 - 2 * a) : 0;
      const w = turn ? P2 : P1, o = turn ? P1 : null, swap = turn ? prog.T * .45 : 16;
      [0, 1, 2, 3].forEach(i => { const g = prog.segs.find(x => x.id === 'w' + i), f = !turn && t < swap ? 1 : Math.max(0, Math.min(1, (t - g.t0) / (g.t1 - g.t0))), b = w.beads[i];
        b.visible = f > 0; b.scale.y = Math.max(f, .001); b.position.z = b.z0 + b.dir * W.seam * f / 2; const cool = t - g.t0 > 0 ? Math.max(0, 1 - Math.max(0, t - g.t1) / 8) : 0; b.material.emissiveIntensity = f < 1 || t < g.t1 + 8 ? cool * 1.5 : 0;
        if (o) o.beads[i].visible = t < swap; });
      const busy = Math.abs(t - swap) < 5; p.arms.forEach((m, i) => m.rotation.z = busy ? 1.15 + Math.sin(t * 2.4 + i) * .16 : .08);
      const on = s.fx === 'arc'; glow.visible = lamp.visible = sparks.visible = on; if (on) { const fl = .92 + .08 * Math.sin(t * 9); glow.position.copy(tip); glow.scale.setScalar(.34 * fl); lamp.position.copy(tip).add(V(0, .06, 0)); lamp.intensity = 1.6 * fl;
        for (let i = 0; i < N; i++) { const h = Math.sin(i * 91.7) * 43758.5, r = h - Math.floor(h), u = (t * .9 + r) % 1 * .4, an = i * 2.4 + Math.floor(t * .9 + r) * 1.7, v = .25 + r * .5; arr[i * 3] = tip.x + Math.cos(an) * v * u; arr[i * 3 + 1] = Math.max(W.y + .015, tip.y + (.9 * r + .3) * u - 4.9 * u * u); arr[i * 3 + 2] = tip.z + Math.sin(an) * v * u; } geo.attributes.position.needsUpdate = true; } } };
  },
  handling(c, col) {
    const root = new T.Group(), objs = {}, accent = M(col, .5), dual = c.concept === 'B', inner = M('#3a3f46', .8), doors = [], chucks = [];
    for (const k of [-1, 1]) { const w = (x0, x1, y0, y1) => box(x1 - x0, y1 - y0, .06, mats.clay, (x0 + x1) / 2, (y0 + y1) / 2, k * (H.wall + .03), .01), [a, b] = H.ox, [l, h] = H.oy;
      root.add(w(-.25, a, .08, 1.85), w(b, 1.25, .08, 1.85), w(a, b, .08, l), w(a, b, h, 1.85), box(1.5, .06, 1.1, mats.clay, .5, 1.85, k * 1.42, .02), box(.06, 1.77, 1.05, mats.clay, -.22, .965, k * 1.42), box(.06, 1.77, 1.05, mats.clay, 1.22, .965, k * 1.42), box(1.42, 1.7, .04, inner, .5, .95, k * 1.92), box(1.52, .08, 1.12, mats.ink, .5, .04, k * 1.42),
        box(1.52, .07, .065, accent, .5, 1.68, k * (H.wall + .028), .005), box(.2, .3, .03, mats.ink, 1.04, 1.25, k * (H.wall - .012)), box(1.36, .5, .9, inner, .5, .36, k * 1.42), seams(.95, .95, 1.252, 1.2, k * 1.42, 1), seams(.95, .5, 1.252, .4, k * 1.42, 1), box(.012, .1, .3, mats.ink, 1.253, 1.77, k * 1.42, .003), box(.14, .2, .01, M('#9fe0ff', .3, 0, { emissive: '#4db4e8', emissiveIntensity: .5 }), 1.04, 1.28, k * (H.wall - .03)), cyl(.03, .16, M('#23c25a', .4, 0, { emissive: '#23d160', emissiveIntensity: 1 }), 1.1, 1.96, k * 1.0), cyl(.09, .5, mats.steel, .2, 2.1, k * 1.5), cyl(.13, .12, mats.dark, .2, 2.38, k * 1.5));
      const ch = group(cyl(.11, .16, mats.steel, 0, 0, k * .08, 'z'), cyl(.15, .4, mats.dark, 0, 0, k * .36, 'z'), ...[0, 1, 2].map(i => box(.03, .06, .05, mats.ink, Math.cos(i * 2.094) * .07, Math.sin(i * 2.094) * .07, -k * .012, .004))); ch.position.set(H.cx, H.cy, k * (H.z + .085)); root.add(ch); chucks.push(ch);
      const d = group(box(.6, .68, .02, mats.glass, 0, 0, 0), box(.6, .04, .03, mats.ink, 0, .33, 0), box(.6, .04, .03, mats.ink, 0, -.33, 0), box(.03, .66, .03, mats.ink, .29, 0, 0), box(.03, .66, .03, mats.ink, -.29, 0, 0)); d.position.set(H.cx, 1.1, k * (H.wall - .02)); d.children[0].castShadow = false; root.add(d); doors.push(d); }
    for (const z of [-.24, .24]) { const b = belt(1.7, .15, .855, 'x'); b.position.set(1.68, 0, z); root.add(b); }
    root.add(box(.6, .3, .8, mats.dark, 2.3, 1.0, 0, .02), box(.62, .03, .82, accent, 2.3, 1.165, 0, .008), box(.61, .02, .3, mats.glass, 2.3, 1.18, -.2), seams(.7, .24, 2.602, 1.0, 0, 1)); for (const z of [-.24, .24]) root.add(box(.012, .2, .13, mats.ink, 1.997, .96, z, .003));
    const shaft = done => { const m = done ? mats.steel : mats.cast, g = group(cyl(.034, .16, m, .02, 0, 0, 'x')); if (done) g.add(cyl(.0345, .006, mats.ink, -.01, 0, 0, 'x'), cyl(.0345, .006, mats.ink, .05, 0, 0, 'x'), cyl(.024, .012, mats.steel, -.066, 0, 0, 'x')); return g; };
    for (const n of ['r0', 'r1', 'r2', 'q1', 'q2', 'q3']) if (dual || n !== 'r0') { const a = shaft(0), b = shaft(1); b.visible = false; objs[n] = group(a, b); }
    for (const n of ['f1', 'f2', 'o1', 'o2']) objs[n] = shaft(1);
    const tool = group(box(.1, .11, .11, mats.ink, .05, 0, 0), ...(dual ? [arm(.09, 0, 45, ...gripper(.15, .036, .03, 1.1)), arm(.09, 0, -45, ...gripper(.15, .036, .03, 1.1))] : [arm(.09, 0, 0, ...gripper(.16, .036, .03, 1.1))]));
    const p = person('#3b4a5c'); p.position.set(1.95, 0, -1.55); p.rotation.y = -2.0; root.add(p);
    return { root, objs, tool, cam: [4.6, 2.75, .7], look: [.45, 1.03, -.05], fit: 2.2, tick: (t, s, tip, prog) => {
      [-1, 1].forEach((k, i) => { const g = prog.groups[k], T0 = prog.T; let open = 0; for (const o of [-T0, 0, T0]) open = Math.max(open, Math.min(1, Math.max(0, (t - g[0] - o) / .9)) * Math.min(1, Math.max(0, (g[1] + .9 + o - t) / .9)));
        doors[i].position.x = H.cx - open * .6; chucks[i].rotation.z = open > 0 ? 0 : t * 9; }); } };
  },
};

/* ---------- where every loose part is, over time ---------- */
export function tracks(st, objs) {
  const { R, base, b, prog } = st, tr = {}, fl = t => fk(R, jointsAt(R, base, prog, t).q, base)[5], I = new T.Matrix4();
  const mk = v => v.isVector3 ? new T.Matrix4().makeTranslation(v.x, v.y, v.z) : v.clone();
  for (const n in objs) { const i = b.init[n]; tr[n] = [{ t: 0, vis: !b.hidden.includes(n), tool: !!(i && i.tool), m: i ? (i.tool ? i.tool.clone() : mk(i)) : (objs[n].home || I).clone() }]; }
  const wAt = (e, t) => { const k = e.by ? Math.max(0, Math.min(1, (t - e.t) / e.dur)) : 0, w = k * k * (3 - 2 * k); return e.by ? new T.Matrix4().makeTranslation(e.by.x * w, e.by.y * w, e.by.z * w).multiply(e.m) : e.m; };
  const apply = (e, t, F) => { const l = tr[e.o]; if (!l) return; const c = l.at(-1);
    if (e.vis) l.push({ ...c, t, vis: true }); else if (e.by) l.push({ t, vis: c.vis, tool: false, m: wAt(c, t).clone(), by: e.by, dur: e.dur });
    else if (e.grab) l.push({ t, vis: true, tool: true, m: F.clone().invert().multiply(wAt(c, t)) }); else if (e.drop) l.push({ t, vis: true, tool: false, m: F.clone().multiply(c.m) }); };
  for (const e of b.start) apply(e, 0);
  for (const s of prog.segs) if (s.ev.length) { const F = fk(R, s.q1, base)[5]; for (const e of s.ev) apply(e, s.t1, F); }
  return { tr, at(n, t, F) { const l = tr[n]; let e = l[0]; for (const x of l) if (x.t <= t + 1e-9) e = x; return { vis: e.vis, m: e.tool ? F.clone().multiply(e.m) : wAt(e, t) }; } };
}

const KITTED = { welding: weldCell, assembly: assemblyCell, electronics: electronicsCell, handling: tendingCell };
export class Stage {
  constructor(el) {
    this.el = el; const r = this.r = new T.WebGLRenderer({ antialias: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; el.prepend(r.domElement);
    this.scene = new T.Scene(); const pm = new T.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .62;
    const sun = this.sun = new T.DirectionalLight('#fff6e8', 2.3); sun.position.set(2.4, 5, 3); sun.target.position.set(.6, .5, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: .5, far: 14 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; this.scene.add(sun, sun.target);
    this.scene.add(this.hemi = new T.HemisphereLight('#eef4f8', '#7d776c', .32));
    this.cam = new T.PerspectiveCamera(33, 1, .1, 60); const o = this.ctl = new OrbitControls(this.cam, r.domElement); o.enableZoom = false; o.enablePan = false; o.enableDamping = true; o.maxPolarAngle = 1.5; o.minAzimuthAngle = -.1; o.maxAzimuthAngle = 1.75; o.minPolarAngle = .35; this.hand = hands(o, this.cam);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,240,215,.7)'); g.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.glowMap = new T.CanvasTexture(c);
    this.plainEnv = this.scene.environment; this.fin = finish(r, this.scene, this.cam); this.q = 1; this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el);
  }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; const p = Math.min(devicePixelRatio, 2) * (this.kit ? this.q : 1); this.r.setPixelRatio(p); this.r.setSize(w, h, false); if (this.kit) this.fin.size(w, h, p); this.cam.aspect = w / h; this.frame(); }
  track(objs) { return tracks(this.st0, objs); }
  /** flies to one of the close-up views of the cell */
  go(i) { const a = this.cell?.views?.[i]; if (!a) return; const p = this.cam.position.clone(), l = this.ctl.target.clone(); Object.assign(this.cell, { cam: a[1], look: a[2], fit: a[3] }); this.near = i > 0; this.hand.reset(); this.frame(true); this.fly = { p, l, q: this.cam.position.clone(), m: this.ctl.target.clone(), t: 0 }; this.cam.position.copy(p); this.ctl.target.copy(l); this.ctl.enabled = false; }
  move(d) { const f = this.fly; if (!f) return; f.t = Math.min(1, f.t + d / 1.1); const u = f.t * f.t * (3 - 2 * f.t); this.cam.position.lerpVectors(f.p, f.q, u); this.ctl.target.lerpVectors(f.l, f.m, u); if (f.t >= 1) { this.fly = null; this.ctl.enabled = true; } }
  frame(reset) { const C = this.cell; if (!C) return; this.fly = null; this.ctl.enabled = true; const L = V(...C.look), dir = reset || !this.dir ? V(...C.cam).sub(L).normalize() : this.cam.position.clone().sub(this.ctl.target).normalize(), f = Math.tan(this.cam.fov * PI / 360), fit = C.fit * (this.reach ? 1.28 : 1), d = Math.max(fit * .72 / f, fit / (f * this.cam.aspect)); this.dir = dir; this.ctl.target.copy(L); this.cam.position.copy(L).addScaledVector(dir, d); this.cam.updateProjectionMatrix(); this.ctl.update(); }
  load(P, cfg, st, color, reset) {
    const no = this.loadNo = (this.loadNo || 0) + 1; this.el.classList.remove('loading'); this.busy = !!KITTED[P.id]; this.st0 = st; if (this.busy) { this.el.classList.add('loading'); KITTED[P.id](this, cfg, color).then(k => { if (no !== this.loadNo) return; this.el.classList.remove('loading'); this.show(P, cfg, st, color, reset, k); }, e => { console.error(e); this.el.classList.remove('loading'); this.show(P, cfg, st, color, reset); }); } else this.show(P, cfg, st, color, reset);
  }
  show(P, cfg, st, color, reset, kit) {
    this.busy = false;
    const was = this.kit; this.kit = kit; if (was) { this.scene.remove(was.root); if (was.hall !== kit?.hall) was.hall.root.traverse(o => { o.geometry?.dispose(); o.material?.uniforms?.uL?.value?.dispose(); }); } // frees the graphics memory of the other hall, it comes back by itself when needed if (!!was !== !!kit) { reset = true; }
    if (this.root) { this.scene.remove(this.root); this.root.traverse(o => { o.geometry?.dispose(); if (o.material && !Object.values(mats).includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); }
    this.st = st; const C = this.cell = kit || CELLS[P.id](cfg, color, this); const root = this.root = new T.Group();
    if (kit) this.lightKit(kit); else {
    this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1; this.hemi.intensity = .32; this.sun.position.set(2.4, 5, 3); this.sun.color.set('#fff6e8'); this.scene.environment = this.plainEnv; const H0 = this.hall = plant(P.id, color, { box, cyl, group, person, robot, ROBOTS }); root.add(H0.g); this.scene.background = new T.Color(H0.L.fog); this.scene.fog = new T.Fog(H0.L.fog, 7, 30); this.scene.environmentIntensity = H0.L.amb; this.sun.intensity = H0.L.sun;
    this.rob = robot(st.R, P.ped, M(color, .5)); this.rob.root.position.set(cfg.dx, P.ped, 0); this.tool = new T.Group(); this.tool.add(C.tool); this.rob.parts[5].add(this.tool); root.add(C.root, this.rob.root); for (const n in C.objs) { C.objs[n].matrixAutoUpdate = false; root.add(C.objs[n]); }
    this.trk = tracks(st, C.objs); }
    st.prog.groups = {}; if (P.id === 'handling') for (const k of [-1, 1]) st.prog.groups[k] = [st.prog.segs.find(s => s.g === `Lathe ${k < 0 ? 1 : 2}: change part`).t0, st.prog.segs.find(s => s.id === 'load' + k).t1];
    // reach picture
    const g = this.env = new T.Group(), R = st.R, rad = R.L1 + R.L2 + R.a1 + R.lw * .5; g.position.set(cfg.dx, P.ped + R.h, 0); const shell = new T.Mesh(new T.SphereGeometry(rad, 64, 40), new T.MeshBasicMaterial({ color, transparent: true, opacity: .16, depthWrite: false, fog: false })); g.add(shell);
    for (const [y, o] of [[0, .95], [rad * .5, .5], [-Math.min(rad * .5, P.ped + R.h - .02), .5]]) { const q = Math.sqrt(rad * rad - y * y), pts = Array.from({ length: 129 }, (_, i) => V(Math.cos(i / 64 * PI) * q, y, Math.sin(i / 64 * PI) * q)); g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#fff', transparent: true, opacity: o, fog: false }))); }
    this.dots = new T.Group(); const seen = new Set(); for (const p of st.prog.pts) { const k = p.p.toArray().map(v => v.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); const bad = !p.ok, m = new T.MeshBasicMaterial({ color: bad ? '#d4145a' : p.use > .93 || p.margin < 10 ? '#ffd23f' : '#ffffff', depthTest: false }); const d = new T.Mesh(new T.SphereGeometry(bad ? .032 : .02, 18, 12), m), e = new T.Mesh(new T.SphereGeometry(bad ? .042 : .028, 18, 12), new T.MeshBasicMaterial({ color: INK, depthTest: false })); d.position.copy(p.p); e.position.copy(p.p); e.renderOrder = 5; d.renderOrder = 6; this.dots.add(e, d); }
    root.add(g, this.dots); this.scene.add(root); this.view(this.reach); this.size(); this.frame(reset); this.onViews?.(this.cell.views);
  }
  lightKit(k) { this.scene.add(k.root); this.hall = null; this.scene.fog = null; this.scene.background = new T.Color('#e9f3fb').multiplyScalar(1.7); this.scene.environment = k.hall.env; this.scene.environmentIntensity = 1.0; this.hemi.intensity = 0; this.sun.position.set(...k.sun); this.sun.color.set('#ffe9cf'); this.sun.intensity = 1.9; this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05; }
  view(reach) { const ch = this.reach !== reach; this.reach = reach; if (this.env) this.env.visible = this.dots.visible = !!reach; if (ch) this.frame(); }
  film(now) { const w = performance.now(); this.move(Math.min(.05, (w - (this.clk || w)) / 1000)); this.clk = w; this.fin.lens.focus = this.cam.position.distanceTo(this.ctl.target); // mirror floor, picture, glow. Lowers the resolution when the computer is too slow for it
    clear(this.cam, this.ctl.target, this.reach ? 1e9 : this.cell.fit * 1.1); this.kit.hall.mirror(this.scene, this.cam, [this.env, this.dots, ...this.kit.hide()], .5); this.fin.render();
    const d = now - (this.was || now); this.was = now; if (d > 0 && d < .25) { this.avg = (this.avg || .016) * .95 + d * .05; this.cnt = (this.cnt || 0) + 1; if (this.cnt > 50 && this.avg > .030 && this.q > .5) { this.q = Math.max(.5, this.q * .82); this.cnt = 0; this.avg = .016; const p = this.cam.position.clone(); this.size(); this.cam.position.copy(p); } }
  }
  draw(t, now = 0) {
    this.hall?.tick(now);
    const { R, base, prog } = this.st, j = jointsAt(R, base, prog, t), F = fk(R, j.q, base)[5]; if (!this.kit) this.rob.set(j.q); else this.kit.rob.set(fk(R, j.q, new T.Matrix4()));
    if (!this.kit) for (const n in this.cell.objs) { const o = this.cell.objs[n], a = this.trk.at(n, t, F); o.visible = a.vis; o.matrix.copy(a.m); }
    const tip = V(0, 0, 0).applyMatrix4(F.clone().multiply(this.toolTip || (this.toolTip = tcp(.24, 0, -35, .17)))); this.cell.tick?.(t, j.s, tip, prog, this.kit && fk(R, j.q, base)); this.ctl.update(); if (!this.kit) this.r.render(this.scene, this.cam); else this.film(now); return j.s;
  }
}
