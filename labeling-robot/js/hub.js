// What moves in the parcel hub around the cell: goods on the sorting lines, the people, the screens and signs.
// The hall itself comes with its stored light from the shared 3D kit. An invented building, not a copy of a real one.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/roundedbox';
import * as K from 'kit3d';
import * as TX from 'app/textures';
import { CODES } from 'app/engine';
const UP = 0.8, PI = Math.PI, clamp = v => Math.max(0, Math.min(1, v)), step = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
export const SLIDES = CODES.slice(0, 4).map((c, i) => ({ code: c, x: 3.3 + i * 0.86, worker: i < 2 ? 0 : 1 }));
export const TAKE = 0.75;                                   // seconds a person needs to push a parcel over

export async function buildHub(scene, { small, tint }) {
  const R = (() => { let a = 5; return () => (a = (a * 16807) % 2147483647) / 2147483647; })(), o = new THREE.Object3D(), people = await Promise.all([0, 1, 2].map(() => K.worker(tint, 'cap')));

  /* goods on the lines. Heights must match LINES in blender/labeling.py of the kit */
  const flat = y => () => [y, 0], down = x => x < -8.5 ? [2.3, 0] : [2.3 - (x + 8.5) * .4167, -.3948];
  const lines = [{ z: -5.9, at: flat(2.8), dir: 1, v: .9 }, { z: -8.6, at: flat(4.1), dir: -1, v: 1.25 }, { z: -12.6, at: flat(1.9), dir: 1, v: 1.1 }, { z: 0, at: down, dir: 1, v: .55, x0: -16.5, x1: -4.75, gap: 1.35 }];
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, .025), side = new THREE.MeshStandardMaterial({ map: TX.cardboard('#ffffff', false, false), roughness: .86 }), top = new THREE.MeshStandardMaterial({ map: TX.cardboard('#ffffff', true), roughness: .84 }), mats = [side, side, top, side, side, side], tones = ['#b98a58', '#c79a68', '#a87a4c', '#d2ab7b', '#e6e4da', '#8b9aa3'].map(c => new THREE.Color(c));
  for (const L of lines) {
    L.x0 ??= -16.5; L.x1 ??= 8.5; const len = L.x1 - L.x0, n = Math.round(len / ((L.gap || .95) * (small ? 1.5 : 1)));
    L.items = Array.from({ length: n }, (_, i) => ({ x: i * len / n + R() * .3, s: [.28 + R() * .4, .10 + R() * .36, .28 + R() * .28], z: (R() - .5) * .16, a: (R() - .5) * .5 }));
    L.mesh = new THREE.InstancedMesh(geo, mats, n); L.items.forEach((_, i) => L.mesh.setColorAt(i, tones[Math.floor(R() * tones.length)])); L.mesh.frustumCulled = false; scene.add(L.mesh);
  }

  /* signs */
  const put = (m, x, y, z, ry = 0, p = scene) => { m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; }, F = '"Arial Narrow","Avenir Next Condensed","Roboto Condensed",Arial,sans-serif';
  const plate = (a, bg, ink) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `700 ${h * .62}px ${F}`; x.fillText(a, w / 2, h * .54, w * .9); };
  for (const S of SLIDES) put(new THREE.Mesh(new THREE.PlaneGeometry(.58, .377), K.cut(new THREE.MeshBasicMaterial({ map: TX.sortLabel(S.code), color: '#d8d4ca' }))), S.x, 2.22, -1.083);
  const danger = (x, w, h) => { x.fillStyle = '#f2bd1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#17191c'; x.fillRect(0, h * .62, w, h * .38); x.beginPath(); x.moveTo(w / 2, h * .07); x.lineTo(w * .78, h * .55); x.lineTo(w * .22, h * .55); x.closePath(); x.fill(); x.textAlign = 'center'; x.fillStyle = '#f2bd1d'; x.font = `800 ${h * .34}px ${F}`; x.fillText('!', w / 2, h * .515); x.fillStyle = '#fff'; x.font = `700 ${h * .13}px ${F}`; x.fillText('ROBOT AREA', w / 2, h * .79, w * .9); x.font = `500 ${h * .09}px ${F}`; x.fillText('Starts without warning', w / 2, h * .91, w * .92); };
  put(K.sticker(.24, .31, danger), 1.5, 1.48, -2.232); put(K.sticker(.24, .31, danger), -1.468, 1.48, -1.5, PI / 2);
  for (let i = 0; i < 6; i++) put(K.sticker(.62, .30, plate('DOCK ' + (i + 1), '#1c2527', '#fff'), { px: 300 }), -13.6 + i * 4, 3.75, -14.75);
  put(K.sticker(.95, .085, plate('PARCELS IN', '#1c2527', '#fff')), -3.583, 1.915, 0, PI / 2); put(K.sticker(.95, .085, plate('CHECK BY HAND', '#1c2527', '#fff')), 6.783, 1.915, 0, -PI / 2);

  /* the live screen on the operator stand and the cabinets */
  const scr = document.createElement('canvas'); scr.width = 800; scr.height = 440; const tex = new THREE.CanvasTexture(scr); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const sm = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.1, 1.1, 1.1) }), pic = (w = .4, h = .22) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm);
  const stand = new THREE.Group(), tilt = new THREE.Group(); stand.position.set(-2.85, 0, 1.28); stand.rotation.y = -PI / 2 + .20; tilt.position.set(.02, 1.17, 0); tilt.rotation.z = .25; stand.add(tilt); scene.add(stand); put(pic(), .0505, .035, 0, PI / 2, tilt); put(pic(.36, .24), -2.95 + .064, 1.511, -1.95 + .285); put(pic(.36, .24), -2.20 + .048, 1.511, -1.95 + .285);
  let drawn = -9;
  function screen(cell, next) {
    if (cell.t >= drawn && cell.t - drawn < .4) return; drawn = cell.t; const g = scr.getContext('2d'), s = cell.stats, e = s.errs, f = (n, w = 700) => { g.font = `${w} ${n}px ${F}`; }; g.fillStyle = '#0f1a1c'; g.fillRect(0, 0, 800, 440); g.fillStyle = '#fff'; f(44); g.fillText('Labeling cell 1', 28, 62); g.fillStyle = '#1f8f5c'; g.beginPath(); g.roundRect(650, 22, 122, 50, 8); g.fill(); g.fillStyle = '#fff'; f(30); g.fillText('AUTO', 681, 58);
    g.fillStyle = '#8fb0ad'; f(28, 500); g.fillText('Labeled', 28, 130); g.fillText('By hand', 290, 130); g.fillText('Average miss', 530, 130); g.fillStyle = '#fff'; f(66); g.fillText(s.done, 28, 196); g.fillText(s.person, 290, 196); g.fillText(e.length ? Math.round(e.reduce((a, b) => a + b, 0) / e.length * 1000) + ' mm' : '0 mm', 530, 196);
    g.fillStyle = '#8fb0ad'; f(28, 500); g.fillText('Next label', 28, 262); const c = CODES.find(q => q.text === next) || CODES[0]; g.fillStyle = c.color; g.fillRect(28, 280, 330, 46); g.fillStyle = '#fffef9'; g.fillRect(28, 326, 330, 88); g.fillStyle = '#15181c'; f(80); g.fillText(c.text, 52, 398);
    g.fillStyle = '#8fb0ad'; f(28, 500); g.fillText('Last misses, limit 2 cm', 400, 262); g.fillStyle = '#23383b'; g.fillRect(400, 280, 372, 134); g.fillStyle = '#ffb35c'; g.fillRect(400, 346, 372, 2); e.slice(-18).forEach((v, i) => { const h = Math.min(130, v / .04 * 134); g.fillStyle = v <= .02 ? '#58cf8a' : '#ffb35c'; g.fillRect(406 + i * 20.4, 414 - h, 14, h); }); tex.needsUpdate = true;
  }

  /* two people sort, one looks after the cell */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), workers = [3.72, 5.45].map((x, i) => ({ w: people[i], x, home: x, lean: .1, l: V3(.32, .98, -.2), r: V3(.32, .98, .2), nod: .3 })); workers.forEach(w => { w.w.root.position.set(w.x, .10, .82); scene.add(w.w.root); });
  const op = people[2]; op.root.position.set(-2.69, 0, 1.88); scene.add(op.root); const tl = V3(0, 0, 0), tr = V3(0, 0, 0); let first = true;
  function update(t, dt, jobs, cell, next) {
    for (const L of lines) { const len = L.x1 - L.x0; L.items.forEach((q, i) => { const x = L.x0 + ((q.x + L.dir * L.v * t) % len + len) % len, [y, a] = L.at(x); o.position.set(x + Math.sin(-a) * q.s[1] / 2, y + Math.cos(a) * q.s[1] / 2 + .004, L.z + q.z); o.scale.set(...q.s); o.rotation.set(0, q.a, a, 'ZYX'); o.updateMatrix(); L.mesh.setMatrixAt(i, o.matrix); }); L.mesh.instanceMatrix.needsUpdate = true; }
    const k = first ? 1 : 1 - Math.exp(-dt * 13); first = false;
    workers.forEach((w, i) => {
      const j = jobs[i], push = j ? Math.sin(PI * Math.min(1, j.k * .85 + .12)) : 0, slow = first ? 1 : 1 - Math.exp(-dt * 5); w.x += ((j ? w.home + (j.x - w.home) * .75 : w.home) - w.x) * slow; w.lean += ((j ? .22 + .55 * push : .07 + .015 * Math.sin(t * 1.4 + i)) - w.lean) * k; w.nod += ((j ? .10 : .30) - w.nod) * k;
      // hands are given in the space of the figure: forward, up, to its right
      if (j) { const f = .82 - Math.min(.7, j.z + j.W / 2 + .03), y = UP - .10 + Math.max(.07, Math.min(.42, j.H * .6)), h = Math.min(.2, j.L * .4); tl.set(f, y, j.x - w.x - h); tr.set(f, y, j.x - w.x + h); }
      else { const b = .012 * Math.sin(t * 1.4 + i); tl.set(.31, .95 + b, -.19); tr.set(.33, .96 + b, .17); }
      w.l.lerp(tl, k); w.r.lerp(tr, k); w.w.root.position.x = w.x; w.w.set({ l: w.l, r: w.r, lean: w.lean, yaw: PI / 2, twist: 0, nod: w.nod, look: j ? 0 : .55 + .15 * Math.sin(t * .6 + i), grip: 0 });
    });
    const c = (t + 5) % 15, tap = step(2, 2.8, c) - step(5.4, 6.2, c), look = step(8, 9, c) - step(12.5, 13.5, c), b = Math.sin(t * 1.5) * .004, q = tap * (.5 + .5 * Math.sin(t * 7)) * .025; op.set({ l: tl.set(.20 + .05 * tap, 1.02 + b, -.16), r: tr.set(.12 + .36 * tap - q, .96 + .23 * tap + b, .20 - .10 * tap), lean: .04 + .05 * tap, yaw: PI / 2 + .10, twist: 0, nod: .30 - .28 * look, look: -.75 * look, grip: 0 });
    screen(cell, next);
  }
  return { update, goods: lines.map(L => L.mesh) };
}
