// The region as a small model: ten sort centers, roads, trucks, seasons. Places are invented.
import * as T from 'three';
import { OrbitControls } from 'three/orbit';
import { RoundedBoxGeometry } from 'three/roundedbox';
import { SITES, load } from 'app/engine';
const POS = { 1: [7.5, 5.2], 2: [0, 6], 3: [10, 11.5], 4: [-7, 10.5], 5: [-14, 5.8], 6: [-14.5, -7.6], 7: [-7, -12.4], 8: [-1, -6.2], 9: [6.5, -11.6], 10: [13, -6.2] };
const EDGES = [[6, 7], [7, 8], [8, 9], [9, 10], [8, 2], [2, 1], [1, 3], [2, 4], [4, 5], [6, 5], [8, 10], [3, 4]];
const c = h => new T.Color(h), mix = (a, b, t) => c(a).lerp(c(b), Math.max(0, Math.min(1, t)));
const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, flatShading: true, ...o });
export function createScene(box, { onPick, calm }) {
  const R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; box.append(R.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 300), orbit = new OrbitControls(cam, R.domElement);
  Object.assign(orbit, { enableDamping: true, enablePan: false, enableZoom: false, minPolarAngle: .35, maxPolarAngle: 1.12, minAzimuthAngle: -1.1, maxAzimuthAngle: .9 });
  R.domElement.style.touchAction = 'pan-y';
  S.add(new T.HemisphereLight('#ffffff', '#a8b9b0', 1.75));
  const sun = new T.DirectionalLight('#fff1d8', 2.3); sun.position.set(-22, 34, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 5, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; S.add(sun);

  // Land
  const shape = pts => new T.Shape(new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, -z, 0)), true, 'catmullrom', .5).getPoints(110).map(p => new T.Vector2(p.x, p.y)));
  const north = shape([[-20, -3], [-20.5, -10], [-17, -15], [-8, -17], [2, -16], [11, -16.5], [17, -12], [18.5, -7], [16, -3], [9, -1.6], [3, -2], [-4, -1], [-11, -2]]);
  const south = shape([[-20, 1.2], [-11, 1.6], [-4, 2.6], [3, 1.6], [9, 2], [14, 1.4], [13.4, 5], [12.4, 8], [14.6, 10.2], [17.6, 9], [18.6, 10.4], [16.6, 13], [11, 15.6], [2, 14.6], [-6, 15.4], [-15, 14], [-20.5, 9]]);
  const flat = (g, y) => { g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  const topN = mat('#fff'), topS = mat('#fff'), side = mat('#8b6f5c');
  for (const [s, m] of [[north, topN], [south, topS]]) {
    const land = new T.Mesh(flat(new T.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelSize: .25, bevelThickness: .2, bevelSegments: 2 }), -1.5), [m, side]); land.receiveShadow = land.castShadow = true; S.add(land);
    for (const [k, o] of [[1.05, .3], [1.1, .16]]) { const b = new T.Box3().setFromBufferAttribute(new T.ShapeGeometry(s).attributes.position).getCenter(new T.Vector3()), g = new T.ShapeGeometry(s, 4); g.translate(-b.x, -b.y, 0); g.scale(k, k + .03, 1); g.translate(b.x, b.y, 0);
      const ring = new T.Mesh(flat(g, -1.62 - k * .02), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false })); S.add(ring); }
  }
  const sea = new T.Mesh(flat(new T.PlaneGeometry(200, 200), -1.6), new T.ShadowMaterial({ opacity: .16 })); sea.receiveShadow = true; S.add(sea);

  // Roads
  const roadM = mat('#59606a'), curves = {};
  for (const [a, b] of EDGES) {
    const A = POS[a], B = POS[b], bend = ((a * 7 + b * 3) % 5 - 2) * .45, dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
    const p = (t, k) => new T.Vector3(A[0] + dx * t - dz / L * k, .04, A[1] + dz * t + dx / L * k + 1.35);
    const cv = new T.CatmullRomCurve3([p(0, 0), p(.33, bend), p(.67, -bend * .6), p(1, 0)]); curves[a + '-' + b] = cv;
    const v = [], ix = [], n = 48; for (let i = 0; i <= n; i++) { const q = cv.getPointAt(i / n), t = cv.getTangentAt(i / n), w = .36; v.push(q.x - t.z * w, .035, q.z + t.x * w, q.x + t.z * w, .035, q.z - t.x * w); if (i < n) { const j = i * 2; ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, roadM); roadM.side = T.DoubleSide; m.receiveShadow = true; S.add(m);
  }
  const box3 = (w, h, d, m, x, y, z, g, r = 0) => { const o = new T.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const M = { wall: mat('#f7f4ee'), pad: mat('#767d86'), door: mat('#3a4550'), trailer: mat('#ffffff'), stripe: mat('#1d4d49'), cab: mat('#1d4d49'), van: mat('#f2b632'), tire: mat('#262a2e'), dim: mat('#d8d2c6') };

  // Sites
  const badge = (text, bg) => { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'); x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = '700 66px "Avenir Next",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 69); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; };
  const sites = {}, hits = [], stop = badge('!', '#2b1b20');
  for (const s of SITES) {
    const g = new T.Group(), roof = mat('#b8321f'); g.position.set(POS[s.id][0], 0, POS[s.id][1]); S.add(g);
    box3(4.1, .08, 3.3, M.pad, 0, .04, .25, g); const b = box3(3.3, 1, 1.7, M.wall, 0, .55, -.35, g); box3(3.46, .2, 1.86, roof, 0, 1.12, -.35, g); box3(.9, .5, .8, M.wall, 1.5, .33, .75, g); box3(1, .12, .9, roof, 1.5, .62, .75, g);
    for (let i = 0; i < 6; i++) box3(.3, .46, .04, M.door, -1.4 + i * .42, .33, .51, g);
    for (const i of s.id % 2 ? [0, 2, 3] : [1, 3, 4]) box3(.3, .4, 1, M.trailer, -1.4 + i * .42, .38, 1.06, g);
    for (const x of [-.9, .1]) box3(.5, .16, .5, M.dim, x, 1.28, -.4, g);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: badge(s.id, '#1d4d49'), depthTest: false })); sp.scale.setScalar(1.5); sp.position.set(0, 2.75, -.3); sp.renderOrder = 5; g.add(sp);
    b.userData.id = sp.userData.id = s.id; hits.push(b, sp); sites[s.id] = { g, roof, sp, ok: sp.material.map, until: -1 };
  }
  // Trucks. They crawl when a site at either end is down.
  const trucks = [];
  const vehicle = van => { const g = new T.Group(); if (van) { box3(.34, .36, .72, M.van, 0, .28, 0, g, .05); box3(.3, .14, .05, M.door, 0, .34, .36, g); } else { box3(.34, .42, 1, M.trailer, 0, .36, -.2, g); box3(.35, .1, 1.01, M.stripe, 0, .3, -.2, g); box3(.32, .34, .32, M.cab, 0, .28, .52, g, .04); } for (const z of van ? [-.22, .22] : [-.55, .5]) box3(.38, .12, .14, M.tire, 0, .08, z, g); g.scale.setScalar(1.12); S.add(g); return g; };
  EDGES.forEach((e, i) => { for (const d of [1, -1]) trucks.push({ g: vehicle(), e, d, u: ((i * .37 + (d > 0 ? 0 : .45)) % .9) + .05, sp: 1 }); });
  const ride = (o, e, u, d) => { const cv = curves[e.join('-')], t = d > 0 ? u : 1 - u, p = cv.getPointAt(t), v = cv.getTangentAt(t).multiplyScalar(d); o.position.set(p.x - v.z * .17, .04, p.z + v.x * .17); o.rotation.y = Math.atan2(v.x, v.z); };
  const vans = [0, 1, 2].map(() => ({ g: vehicle(true), u: 2 })); vans.forEach(v => v.g.visible = false);
  const arcs = [0, 1, 2].map(() => { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#b8321f', transparent: true })); m.visible = false; S.add(m); return { m, t: 9 }; });

  // Trees, hills, a small city and a lighthouse
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const inside = (s, x, z) => { const p = s.getPoints(); let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > -z) !== (p[j].y > -z) && x < (p[j].x - p[i].x) * (-z - p[i].y) / (p[j].y - p[i].y) + p[i].x) r = !r; return r; };
  const roadPts = Object.values(curves).flatMap(k => k.getSpacedPoints(24)), clear = (x, z) => roadPts.every(p => Math.hypot(p.x - x, p.z - z) > .85) && Object.values(POS).every(([a, b]) => Math.abs(a - x) > 2.7 || z - b > 2.5 || z - b < -2);
  const pines = [], maples = []; for (let i = 0; i < 2600 && pines.length + maples.length < 330; i++) { const x = -20 + rnd() * 40, z = -17 + rnd() * 33, n = inside(north, x, z); if (!n && !inside(south, x, z) || !clear(x, z) || n && z < -13.4 && x > -3 && x < 4) continue; if (!n && x > 9.6 && x < 13.4 && z < 5.2 ) continue; (rnd() < (n ? .72 : .22) ? pines : maples).push({ x, z, n, k: .7 + rnd() * .6, h: rnd() }); }
  const inst = (g, m, list, y) => { const o = new T.InstancedMesh(g, m, list.length), d = new T.Object3D(); list.forEach((t, i) => { d.position.set(t.x, y * t.k, t.z); d.scale.setScalar(t.k); d.rotation.y = t.h * 6; d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, c('#fff')); }); o.castShadow = o.receiveShadow = true; S.add(o); return o; };
  const trunk = new T.CylinderGeometry(.06, .08, .5, 5); inst(trunk, mat('#6e5145'), [...pines, ...maples], .25);
  const p1 = inst(new T.ConeGeometry(.48, .9, 7), mat('#fff'), pines, .72), p2 = inst(new T.ConeGeometry(.34, .75, 7), mat('#fff'), pines, 1.2), leaf = inst(new T.IcosahedronGeometry(.5, 0), mat('#fff'), maples, .85);
  const caps = []; for (const [x, z, h, r] of [[-1.6, -14.6, 3, 1.9], [1.2, -14.4, 2.2, 1.6], [3.2, -15, 1.6, 1.2]]) { const a = new T.Mesh(new T.ConeGeometry(r, h, 6), mat('#8d8a90')); a.position.set(x, h / 2, z); a.castShadow = a.receiveShadow = true; const k = new T.Mesh(new T.ConeGeometry(r * .46, h * .46, 6), mat('#fff')); k.position.set(x, h * .775, z); caps.push(k); S.add(a, k); }
  const city = new T.Group(); S.add(city); [['#a4513f', 10.3, 2.9, 1.5], ['#c98a6b', 11.2, 2.7, 2.6], ['#8fa7ad', 12.1, 3, 3.4], ['#a4513f', 11.6, 3.9, 1.2], ['#d9c3a5', 12.7, 3.8, 1.9]].forEach(([k, x, z, h]) => { box3(.7, h, .7, mat(k), x, h / 2, z, city); box3(.5, .12, .5, M.wall, x, h + .06, z, city); });
  for (let i = 0; i < 4; i++) { const l = new T.Mesh(new T.CylinderGeometry(.3 - i * .035, .335 - i * .035, .5, 12), mat(i % 2 ? '#fff' : '#b8321f')); l.position.set(17.3, .25 + i * .5, 10.2); l.castShadow = true; S.add(l); } box3(.34, .3, .34, M.van, 17.3, 2.15, 10.2, S);
  const flakes = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: '#fff', size: .17, transparent: true, depthWrite: false })); { const a = []; for (let i = 0; i < 700; i++) a.push(-21 + rnd() * 42, rnd() * 11, -18 + rnd() * 35); flakes.geometry.setAttribute('position', new T.Float32BufferAttribute(a, 3)); } S.add(flakes);

  let last = -9;
  function season(w) {
    if (Math.abs(w - last) < .12) return; last = w;
    const winter = (a, b, d, e) => 1 - step(a, b, w) + step(d, e, w), sN = winter(9, 16, 44, 48), sS = winter(6, 12, 47, 51), fall = step(35, 40, w) * (1 - step(45, 48, w)), warm = step(13, 24, w);
    const grass = mix('#b9c77c', '#8db36a', warm).lerp(c('#c9b26a'), fall * .8);
    topN.color.copy(grass).lerp(c('#f6f9fa'), sN); topS.color.copy(grass).lerp(c('#f6f9fa'), sS);
    const col = new T.Color(), reds = ['#c0391f', '#e07a1f', '#f0ae2b', '#a92a1c'];
    pines.forEach((t, i) => { const s = t.n ? sN : sS; p1.setColorAt(i, col.copy(mix('#2f6a56', '#3f7d5c', t.h)).lerp(c('#e3eeec'), s * .35)); p2.setColorAt(i, col.copy(mix('#2f6a56', '#3f7d5c', t.h)).lerp(c('#ffffff'), s * .85)); });
    maples.forEach((t, i) => { const s = t.n ? sN : sS, f = Math.max(0, Math.min(1, fall * 1.5 - t.h * .35)); leaf.setColorAt(i, col.copy(mix('#a9c65a', '#5f9a4c', warm)).lerp(c(reds[i % 4]), Math.max(f, step(45, 46, w))).lerp(mix('#cdbfb6', '#eef2f2', t.h), s)); });
    for (const m of [p1, p2, leaf]) m.instanceColor.needsUpdate = true; flakes.material.opacity = Math.max(sN, sS) * .9; flakes.visible = sN > .05; caps.forEach(k => k.scale.setScalar(.75 + sN * .3));
  }
  const near = id => EDGES.filter(e => e.includes(id));
  // One breakdown on the model. secs = how long the site stays marked
  function breakdown(e, secs) {
    const s = sites[e.site]; s.until = Math.max(s.until, now + secs);
    if (calm) return;
    if (e.m.part === 120) { const v = vans.find(v => v.u > 1); if (v) { v.e = near(e.site).find(x => (x[0] > 5) === (x[1] > 5)); v.d = v.e[1] === e.site ? 1 : -1; v.u = 0; v.g.visible = true; } }
    if (e.m.help === 25) { const a = arcs.find(a => a.t > 1); if (a) { const o = near(e.site).at(-1).find(x => x !== e.site), A = POS[o], B = POS[e.site], hi = 2.5 + Math.hypot(A[0] - B[0], A[1] - B[1]) * .28; a.m.geometry.dispose(); a.m.geometry = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(A[0], 1.4, A[1]), new T.Vector3((A[0] + B[0]) / 2, hi * 2, (A[1] + B[1]) / 2), new T.Vector3(B[0], 1.4, B[1])), 40, .075, 6); a.t = 0; a.m.visible = true; } }
  }
  function clearAll() { for (const k in sites) sites[k].until = -1; vans.forEach(v => { v.u = 2; v.g.visible = false; }); arcs.forEach(a => { a.t = 9; a.m.visible = false; }); }
  let now = 0;
  function frame(dt, week, moving) {
    now += dt; season(week);
    const down = {}; for (const id in sites) { const s = sites[id], d = down[id] = s.until > now; s.roof.color.set(d ? '#2b1b20' : '#b8321f'); s.sp.material.map = d ? stop : s.ok; s.sp.scale.setScalar(d ? 1.9 : 1.5); }
    if (moving) for (const t of trucks) { const goal = down[t.e[0]] || down[t.e[1]] ? .08 : 1; t.sp += (goal - t.sp) * Math.min(1, dt * 5); t.u += dt * t.sp * 1.7 * load(Math.floor(week)) / curves[t.e.join('-')].getLength(); if (t.u > .92) t.u = .08; }
    for (const t of trucks) ride(t.g, t.e, t.u, t.d);
    for (const v of vans) if (v.u <= 1) { v.u += dt * .9; if (v.u > 1) v.g.visible = false; else ride(v.g, v.e, v.u, v.d); }
    for (const a of arcs) if (a.t <= 1) { a.t += dt * .8; const n = a.m.geometry.index.count; a.m.geometry.setDrawRange(0, Math.floor(n * Math.min(1, a.t * 2.2) / 3) * 3); a.m.material.opacity = Math.min(1, (1 - a.t) * 3); if (a.t > 1) a.m.visible = false; }
    if (flakes.visible && moving) { const p = flakes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 1.5; if (y < 0) y += 11; p.setY(i, y); } p.needsUpdate = true; }
    orbit.update(); R.render(S, cam);
  }
  function size() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); const d = Math.max(94, 111 / Math.max(.45, cam.aspect)), v = new T.Vector3(-.2, .8, .92).normalize().multiplyScalar(d); cam.position.copy(v); orbit.target.set(.3, 0, cam.aspect > 1 ? -2.6 : -2); cam.position.add(orbit.target); orbit.update(); R.render(S, cam); }   // draw at once: a new size empties the picture
  new ResizeObserver(size).observe(box); size();
  const ray = new T.Raycaster(), at = (x, y) => { const b = R.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); return ray.intersectObjects(hits)[0]?.object.userData.id; };
  let dn; R.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); R.domElement.addEventListener('pointerup', e => { if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) onPick(at(e.clientX, e.clientY)); });
  R.domElement.addEventListener('pointermove', e => { if (!e.buttons) R.domElement.style.cursor = at(e.clientX, e.clientY) ? 'pointer' : 'grab'; });
  return { frame, breakdown, clearAll };
}
