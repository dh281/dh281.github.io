// Draws the cell. The engine decides everything, this file only shows it.
// Engine (x along, y across, z up from the belt) becomes three.js (x, z, y), and the belt is .8 m above the floor.
// Models and stored light come from the shared 3D kit in kit/.
import * as THREE from 'three';
import { OrbitControls } from 'three/orbit';
import { RoundedBoxGeometry } from 'three/roundedbox';
import * as K from 'kit3d';
import { CFG, CODES, arm, toolAt, moveTime } from 'app/engine';
import * as TX from 'app/textures';
import { buildHub, SLIDES, TAKE } from 'app/hub';
const V = (p, o = new THREE.Vector3()) => o.set(p.x, p.z, p.y);
const UP = 0.8, PI = Math.PI, TINT = { accent: '#e2572e', board: '#2f9e5b', boots: '#8a5a3a', yellow: '#eab022', red: '#d8402f' };
const ROB = { base: .92, h: .5, L1: CFG.L1, L2: CFG.L2, lw: .1, tool: .14 };      // must match size U in blender/robot.py of the kit

export async function createScene(host, { small, calm }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9f3fb').multiplyScalar(1.7);
  const cam = new THREE.PerspectiveCamera(36, 1, 0.08, 60);
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.enableZoom = false; ctl.enablePan = false; ctl.maxPolarAngle = 1.5; ctl.minPolarAngle = 0.15; ctl.minAzimuthAngle = -1.5; ctl.maxAzimuthAngle = 1.5;
  renderer.domElement.style.touchAction = 'pan-y';
  const hand = K.hands(ctl, cam); let keep = 3;      // keep: metres around the point we look at that never fade
  const Y = '#d9a21c', W = '#d5d8d6', lines = [[.3, 1.72, 6.6, .04, Y], [0, 2.55, 16, .045, W], [-3, 5.6, 13, .045, W], [.3, -2.72, 2.6, .04, Y], [-12.4, -2.0, 5, .04, Y], [7.9, -3.5, .9, .04, Y]];
  const [hall, rob, tool, rotor, roll] = await Promise.all([K.hall(renderer, 'scene-labeling', { lines, tint: TINT, eye: [.2, 1.9, .9], shade: [13, 6, 1.6, -.4] }), K.robot('U', TINT), K.model('labeling', 'ltool', TINT), K.model('labeling', 'lrotor', TINT), K.model('labeling', 'lroll', { carton: '#b98a58' })]);
  const hub = await buildHub(scene, { small, tint: TINT });
  scene.environment = hall.env; scene.add(hall.root); host.appendChild(renderer.domElement);
  const world = new THREE.Group(); world.position.y = UP; scene.add(world);              // engine space

  const M = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const add = (geo, m, x, y, z, parent = world, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const rbox = (w, h, d, r = .012) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

  /* one strong lamp for everything that moves, the hall already has its stored light */
  const sun = new THREE.DirectionalLight('#ffeed8', 2.2); sun.position.set(2.7, 6.2, 3.1); sun.target.position.set(1.6, .8, -.3); sun.castShadow = true; sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 2.6, bottom: -2.6, near: 1, far: 10 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .010; sun.shadow.radius = 4; scene.add(sun, sun.target);
  const catcher = new THREE.ShadowMaterial({ opacity: .42, color: '#0b1014' }), pads = [], pad = (w, d, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), catcher); o.position.set(x, y, z); o.rotation.x = rx; o.receiveShadow = true; scene.add(o); pads.push(o); };
  for (const S of SLIDES) { pad(.74, 1.5, S.x, UP - .77 * .343 - .0045, -1.22, -.33); pad(.76, .76, S.x, .1585, -2.4); } pad(3.8, .74, 4.6, .1045, 1.02);
  const hide = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (const x of [-4.25, 7.45]) add(new THREE.BoxGeometry(1.3, .1, 1.3), hide, x, 1.12, 0).receiveShadow = false;      // the tunnels shade what is inside

  /* belt: moves, so it is drawn here on top of the stored conveyor */
  const LEN = 12.98, bt = TX.beltTex(); bt.repeat.set(LEN / 3.2, 1); const rub = M('#15181a', .85);
  add(new THREE.BoxGeometry(LEN, .016, CFG.belt.w), [rub, rub, M('#ffffff', .74, .05, { map: bt }), rub, rub, rub], 1.65, -.008, 0);
  const dim = new THREE.MeshBasicMaterial({ map: TX.fade(), transparent: true, depthWrite: false }); for (const [x, r] of [[-4.25, 0], [7.45, PI]]) { const o = add(new THREE.PlaneGeometry(1.3, .92).rotateX(-PI / 2), dim, x, .0015, 0, world, false); o.rotation.y = r; }

  /* robot with its tool, label roll, screen of the printer, camera light */
  const P = CFG.printer; rob.root.position.set(CFG.base.x, ROB.base, CFG.base.y); scene.add(rob.root); rob.parts[5].add(tool, rotor); rotor.position.x = .060;
  const cables = [K.hose(.0055), K.hose(.0042)]; scene.add(...cables); roll.position.set(.62, 1.62, -1.415); scene.add(roll); let rollTo = 0;
  const heldAt = new THREE.Group(); world.add(heldAt); const screen = add(new THREE.PlaneGeometry(.104, .0676), new THREE.MeshBasicMaterial({ color: '#fff' }), .585, 1.290 - UP, -1.2565, world, false);
  const gx = CFG.camX, beamG = new THREE.BufferGeometry(); beamG.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.20 - UP, 0, 0, .001, -.46, 0, .001, .46], 3));
  const beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: '#57c7ff', transparent: true, opacity: .1, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.x = gx; world.add(beam);
  const scanLine = add(new THREE.BoxGeometry(.008, .003, .92), new THREE.MeshBasicMaterial({ color: '#7fd6ff' }), gx, .003, 0, world, false);

  /* labels */
  const codeMat = Object.fromEntries(CODES.map(c => [c.text, new THREE.MeshStandardMaterial({ map: TX.sortLabel(c), roughness: .6, side: THREE.DoubleSide })]));
  const labGeo = new THREE.PlaneGeometry(CFG.label.l, CFG.label.w);
  const held = new THREE.Mesh(labGeo, codeMat['RED 2']); held.rotation.x = -Math.PI / 2; held.position.y = -.0008; heldAt.add(held); held.castShadow = true;
  const waiting = new THREE.Mesh(labGeo, codeMat['RED 2']); waiting.rotation.x = -Math.PI / 2; waiting.position.set(P.x, P.z - .0085, P.y); waiting.receiveShadow = true; world.add(waiting);

  /* parcels */
  const cards = ['#b98a58', '#c79a68', '#a87a4c', '#d2ab7b', '#b08050'].map(c => { const s = TX.cardboard(c, false, true), s2 = TX.cardboard(c, false, false), t = TX.cardboard(c, true); const m = x => new THREE.MeshStandardMaterial({ map: x, roughness: .86 }); const a = m(s), b = m(s2), k = m(t); return [b, b, k, b, a, a]; });
  const tones = ['#e9ebe8', '#6e7f8c', '#d9d3c4', '#48555f'].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .3, clearcoatRoughness: .4 }));
  const wv = TX.weave(); wv.repeat.set(1, 1); const sackM = new THREE.MeshStandardMaterial({ map: wv, bumpMap: wv, bumpScale: 1.4, roughness: .95 });
  const olds = [0, 1, 2, 3].map(i => new THREE.MeshStandardMaterial({ map: TX.oldLabel(i), roughness: .65 })), coverM = M('#c9382b', .55);
  const glowT = TX.glow();
  function blob(L, W, H, seed, bumps) {              // soft bag: a rounded, slightly wrinkled cushion
    const g = new THREE.SphereGeometry(1, 84, 48), a = g.attributes.position, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), px = pw(x, .5), pz = pw(z, .5), e = Math.max(Math.abs(px), Math.abs(pz)); let py = pw(y, .42) * (1 - .5 * e ** 6); py += bumps * (Math.sin(px * 7 + seed) * Math.sin(pz * 6 + seed * 2) * .5 + Math.sin(px * 15 + pz * 9 + seed) * .25 + Math.sin(px * 27 - pz * 21 + seed * 3) * .10 + Math.sin(px * 9 + pz * 33 + seed) * .08) * (y > 0 ? 1 : 0) * Math.min(1, e * 1.6); a.setXYZ(i, px * L / 2, py * H / 2, pz * W / 2); }
    const uv = g.attributes.uv; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = H / 2 - a.getY(i); uv.setXY(i, (x + Math.tanh(x * 9) * d) / .16, (z + Math.tanh(z * 9) * d) / .16); }
    g.computeVertexNormals(); return g;
  }
  const cord = M('#c9382b', .6), knot = new THREE.TorusGeometry(.03, .007, 10, 28).rotateY(PI / 2), neck = new THREE.CylinderGeometry(.052, .024, .07, 20, 1).rotateZ(-PI / 2);
  const views = new Map();
  function makeView(p) {
    const g = new THREE.Group(), i = Math.floor(p.tone * 997); let m;
    if (p.kind === 'box') m = add(rbox(p.L, p.H, p.W, .007), cards[i % 5], 0, p.H / 2, 0, g);
    else if (p.kind === 'soft') m = add(blob(p.L, p.W, p.H, i, .07), tones[i % 4], 0, p.H / 2, 0, g);
    else { m = add(blob(p.L, p.W, p.H, i, .13), sackM, 0, p.H / 2, 0, g); add(neck, sackM, p.L / 2 + .012, p.H * .55, 0, g); add(knot, cord, p.L / 2 + .004, p.H * .55, 0, g); }
    if (p.kind !== 'mesh') { const o = new THREE.Mesh(new THREE.PlaneGeometry(p.old.l, p.old.b), p.old.full ? coverM : olds[i % 4]); o.rotation.x = -Math.PI / 2; o.position.set(p.old.u, p.H + .0025, p.old.w); o.receiveShadow = true; g.add(o);
      if (p.old.full) { const q = new THREE.Mesh(new THREE.PlaneGeometry(p.old.l * .8, p.old.b * .5), olds[i % 4]); q.rotation.x = -Math.PI / 2; q.position.set(0, p.H + .004, 0); g.add(q); } }
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(p.L + .02, p.H + .01, p.W + .02)), new THREE.LineBasicMaterial({ color: '#6fd2ff', transparent: true, opacity: 0 })); e.position.y = p.H / 2; g.add(e);
    g.rotation.y = -p.yaw; world.add(g); const v = { g, edges: e, seenAt: -9, tagAt: -9 }; views.set(p.id, v); return v;
  }
  function putTag(v, p, text, color, t) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.tag(text, color), transparent: true, depthTest: false, toneMapped: false, opacity: 0 })); s.layers.set(1); s.scale.set(.56, .14, 1); s.position.y = p.H + .2; s.renderOrder = 5; v.g.add(s); v.tag = s; v.tagAt = t; }

  /* the plan, drawn in the air */
  const pathN = 48, pathG = new THREE.BufferGeometry(); pathG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pathN * 3), 3));
  const path = new THREE.Line(pathG, new THREE.LineBasicMaterial({ color: '#ffb35c', transparent: true, opacity: .85 })); path.frustumCulled = false; world.add(path);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.075, .085, 48), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, side: THREE.DoubleSide, depthTest: false })); ring.renderOrder = 4; world.add(ring);
  const pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); world.add(pulse); let pulseAt = -9;

  /* events from the engine */
  const WHY = { mesh: 'MESH SACK: BY HAND', spot: 'NO FREE SPOT: BY HAND', close: 'TOO CLOSE: BY HAND', reach: 'OUT OF REACH: BY HAND', time: 'NO TIME: BY HAND' };
  let cell, beltX = 0, nextCode = 'RED 2'; const carts = [null, null, null, null];
  function attach(c) {
    cell = c; for (const v of views.values()) drop(v); views.clear(); carts.forEach((v, i) => { if (v) drop(v); carts[i] = null; }); for (const p of c.parcels) makeView(p);
    c.listeners.push((k, p) => {
      if (k === 'new') makeView(p);
      if (k === 'gone') { const v = views.get(p.id); if (v && !v.inCart) drop(v); views.delete(p.id); }
      if (k === 'seen') { views.get(p.id).seenAt = c.t; }
      if (k === 'go') { const a = pathG.attributes.position; for (let i = 0; i < pathN; i++) { const q = toolAt(p, p.tGo + p.Treal * i / (pathN - 1)).pos; a.setXYZ(i, q.x, q.z, q.y); } a.needsUpdate = true; V({ x: p.X, y: p.Y, z: p.Z }, ring.position).addScaledVector(V(p.dir), -.006); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(p.dir).negate()); held.material = codeMat[p.parcel.code.text]; }
      if (k === 'person' && views.get(p.id)) putTag(views.get(p.id), p, WHY[p.why], '#9aa7a8', c.t);
      if (k === 'label') {
        const v = views.get(p.id), s = p.label.spot, m = new THREE.Mesh(labGeo, codeMat[p.code.text]); m.receiveShadow = true;
        const cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), du = p.label.ex * cs + p.label.ey * sn, dw = -p.label.ex * sn + p.label.ey * cs;
        if (s.face === 'top') { m.rotation.x = -Math.PI / 2; m.position.set(s.u + du, p.H + .0045, s.w + dw); } else { m.rotation.y = Math.PI; m.position.set(s.u + du, s.z, s.w - .003); }
        v.g.add(m); putTag(v, p, `${p.code.text}   ${Math.round(p.error * 1000)} mm off`, p.code.color, c.t); world.updateMatrixWorld(true); world.worldToLocal(m.getWorldPosition(pulse.position)); rollTo += .9; pulse.material.color.set(p.code.color); pulseAt = c.t;
      }
    });
  }
  function drop(v) { world.remove(v.g); v.g.traverse(o => { if (o.geometry && ![labGeo, knot, neck].includes(o.geometry)) o.geometry.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); }

  /* views */
  const shots = { cell: [[1.5, 2.55, 4.2], [.12, 1.22, -.7]], sort: [[2.1, 2.95, 3.5], [4.6, .92, -.75]], top: [[0, 5.8, .4], [0, .8, -.35]], hub: [[-3.5, 4.3, 7.2], [1.7, 1.55, -3.4]], printer: [[1.28, 1.72, -.18], [.50, 1.32, -1.22]], tool: null };
  const KEEP = { cell: 2.2, sort: 2.4, top: 3.2, hub: 7, printer: .7 };
  let view = 'cell', glide = 1, slow = 1.1; const from = [new THREE.Vector3(), new THREE.Vector3()], to = [new THREE.Vector3(), new THREE.Vector3()];
  function setView(n, now) {
    view = n; hand.reset(); if (n === 'tool') { ctl.enabled = false; return; } ctl.enabled = true; const [a, b] = shots[n], k = cam.aspect < 1.25 ? Math.min(1.75, 1.25 / cam.aspect + .12) : 1;
    keep = KEEP[n]; to[1].set(...b); to[0].set(...a).sub(to[1]).multiplyScalar(n === 'printer' ? Math.min(k, 1.3) : k).add(to[1]); to[0].z = Math.min(to[0].z, 8.6); to[0].y = Math.min(to[0].y, 6.2); from[0].copy(cam.position); from[1].copy(ctl.target); glide = 0; slow = 1.4; if (now) { glide = 1; cam.position.copy(to[0]); ctl.target.copy(to[1]); }
  }
  ctl.addEventListener('start', () => { glide = 1; });
  const film = K.finish(renderer, scene, cam, { glow: .16, samples: small ? 2 : 4 }); let points = small ? .85 : 1;
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const pr = Math.min(devicePixelRatio, 2) * points; renderer.setPixelRatio(pr); renderer.setSize(w, h); film.size(w, h, pr); cam.aspect = w / h; cam.updateProjectionMatrix(); if (view !== 'tool' && glide >= 1 && !moved) setView(view, true); }
  let moved = false; ctl.addEventListener('start', () => { moved = true; });
  new ResizeObserver(resize).observe(host);

  /* the six joints as matrices for the kit */
  const mt = () => new THREE.Matrix4(), F = Array.from({ length: 6 }, mt), A = mt(), B = mt(), want = mt(), rel = mt(); let last = [0, -1.2, 0];
  const near = (x, y) => x + 2 * PI * Math.round((y - x) / (2 * PI));
  function joints(j, ax, dir) {                     // ax = long side of the label, dir = where the tool points
    const c = Math.cos(j.yaw), s = Math.sin(j.yaw), run = (p, q) => (q.x - p.x) * c + (q.y - p.y) * s, q1 = Math.atan2(j.elbow.z - j.shoulder.z, run(j.shoulder, j.elbow)), up = Math.atan2(j.wrist.z - j.elbow.z, run(j.elbow, j.wrist));
    F[0].makeRotationY(-j.yaw); F[1].copy(F[0]).multiply(A.makeTranslation(0, ROB.h, 0)).multiply(B.makeRotationZ(q1)); F[2].copy(F[1]).multiply(A.makeTranslation(ROB.L1, 0, 0)).multiply(B.makeRotationZ(up - q1));
    X.copy(dir); Z.copy(ax).negate(); N.crossVectors(Z, X); want.makeBasis(X, N, Z); rel.extractRotation(F[2]).invert().multiply(want); const e = rel.elements, bend = Math.acos(Math.max(-1, Math.min(1, e[0])));
    let best = null; for (const k of [-1, 1]) {      // two ways to hold the wrist: take the one closer to the last picture
      const q4 = k * bend, q3 = bend < 1e-3 ? last[0] : near(Math.atan2(k * e[2], k * e[1]), last[0]); A.makeRotationX(q3).multiply(B.makeRotationZ(q4)).invert().multiply(rel); const q5 = near(Math.atan2(A.elements[6], A.elements[5]), last[2]), far = Math.abs(q3 - last[0]) + Math.abs(q5 - last[2]) + Math.abs(q4 - last[1]); if (!best || far < best[3]) best = [q3, q4, q5, far];
    }
    last = best; F[3].copy(F[2]).multiply(A.makeTranslation(ROB.L2, 0, 0)).multiply(B.makeRotationX(best[0])); F[4].copy(F[3]).multiply(B.makeRotationZ(best[1])); F[5].copy(F[4]).multiply(A.makeTranslation(ROB.lw, 0, 0)).multiply(B.makeRotationX(best[2])); rob.set(F);
    const at = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).add(rob.root.position), way = (m, x, y, z, k) => new THREE.Vector3(x, y, z).transformDirection(m).multiplyScalar(k);
    cables[0].set(at(F[3], -.30, .072, .012), way(F[3], .8, .6, .1, .19), at(F[5], .012, .042, .004), way(F[5], -.6, 1, .1, .13)); cables[1].set(at(F[3], -.30, .070, -.012), way(F[3], .8, .5, -.1, .17), at(F[5], .022, .040, -.012), way(F[5], -.6, 1, -.1, .11));
  }
  const X = new THREE.Vector3(), N = new THREE.Vector3(), Z = new THREE.Vector3(), a = new THREE.Vector3(), m4 = mt(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), tp = new THREE.Vector3(), HOME = { pos: { x: P.x, y: P.y, z: P.z }, dir: { x: 0, y: 0, z: -1 } };
  let pose = HOME, prevT = 0;
  const jobs = [null, null];
  function sorting(p, v, t) {                       // a person pushes the parcel to the slide with its color
    if (!v.slide) { if (p.state !== 'done') return false; v.slide = SLIDES.find(S => S.code.text === p.code.text); if (!v.slide) { v.slide = 'none'; } }
    const S = v.slide; if (S === 'none' || p.x < S.x - .12) return false; if (v.inCart) return true;
    v.from ??= { t, x: p.x }; const u = t - v.from.t, k = Math.min(1, u / TAKE), e = k * k * (3 - 2 * k), edge = -.62, z0 = p.y + (edge - p.y) * e, x = v.from.x + (S.x - v.from.x) * e; let z = z0, y = 0, tilt = 0;
    if (u > TAKE) {
      const q = u - TAKE, run = .25 * q + 1.5 * q * q; z = Math.max(-2.38, edge - run); const f = Math.min(1, run / .3), d = THREE.MathUtils.smoothstep(-z, 1.93, 2.36); tilt = -.33 * f * (1 - d); y = Math.min(0, (z + .45) * .343) * f; y += (-.640 - y) * d * d;
      if (z <= -2.38) { const i = SLIDES.indexOf(S); if (carts[i]) drop(carts[i]); carts[i] = v; v.inCart = true; y = -.640; tilt = 0; }      // it stays in the cart until the next one lands on it
    }
    v.edges.material.opacity = 0; v.g.position.set(x, y + .005, z); v.g.rotation.set(tilt, -p.yaw * (1 - e * .8), 0, 'XYZ');
    if (k < 1) jobs[S.worker] = { x, z: z0, k, L: p.L, W: p.W, H: p.H }; if (v.tag) v.tag.material.opacity = Math.max(0, 1 - u * 2.5); return true;
  }
  function draw(realDt) {
    const t = cell.t, dt = Math.max(0, t - prevT); prevT = t; beltX += cell.beltSpeed() * dt; bt.offset.x = -(beltX / LEN * bt.repeat.x) % 1;
    jobs[0] = jobs[1] = null;
    for (const p of cell.parcels) {
      const v = views.get(p.id); if (!v) continue; if (sorting(p, v, t)) continue; v.g.position.set(p.x, 0, p.y);
      const s = t - v.seenAt, d = cell.delay; v.edges.material.opacity = s < 0 ? 0 : s < d ? .35 + .5 * (s / d) : Math.max(0, .85 - (s - d) * 1.4); v.edges.scale.y = s < d ? .15 + .85 * Math.min(1, s / Math.max(.1, d)) : 1; v.edges.position.y = p.H / 2 * v.edges.scale.y;
      if (v.tag) { const k = t - v.tagAt; v.tag.material.opacity = Math.min(1, k * 6) * (1 - THREE.MathUtils.smoothstep(p.x, 6.2, 6.8)); v.tag.position.y = p.H + .13 + .07 * Math.min(1, k * 4); v.tag.material.depthTest = false; }
    }
    const pl = cell.plan; pose = pl ? toolAt(pl, t) : HOME;
    V(pose.pos, tp); V(pose.dir, a); ay.copy(a).negate(); const yw = pl ? pl.parcel.yaw * Math.min(1, Math.max(0, t < pl.tGo + pl.Treal ? (t - pl.tGo) / pl.Treal : (pl.tEnd - t) / pl.Tback)) : 0; ax.set(Math.cos(yw), 0, Math.sin(yw)); az.crossVectors(ax, ay).normalize(); ax.crossVectors(ay, az).normalize(); m4.makeBasis(ax, ay, az); heldAt.quaternion.setFromRotationMatrix(m4); heldAt.position.copy(tp);
    const j = arm(pose.pos, pose.dir); if (j) joints(j, ax, a);
    held.visible = !!pl && !pl.stuck; const nx = cell.parcels.find(p => p.state === 'riding' && p.kind !== 'mesh' && p.seen && p !== pl?.parcel); waiting.visible = !pl || t > pl.tGo + .35; if (nx) { nextCode = nx.code.text; } waiting.material = codeMat[nextCode]; screen.material.map = codeMat[nextCode].map;
    hub.update(t, Math.max(dt, .0001), jobs, cell, nextCode);
    rotor.rotation.x += realDt * (pl && !pl.stuck ? 38 : 14); roll.rotation.x += (rollTo - roll.rotation.x) * (1 - Math.exp(-dt * 5));
    path.visible = ring.visible = !!pl && !pl.stuck; if (pl) { ring.material.opacity = .95; const k = 1 + .25 * Math.max(0, 1 - (t - pl.tGo) / pl.Treal); ring.scale.setScalar(k); }
    const u = t - pulseAt; pulse.material.opacity = u >= 0 && u < .5 ? .7 * (1 - u / .5) : 0; pulse.scale.setScalar(.2 + u * 1.1);
    const sc = Math.min(...[...views.values()].map(v => t - v.seenAt).filter(x => x >= 0), 9); beam.material.opacity = .05 + .28 * Math.max(0, 1 - sc / .5); scanLine.material.color.setScalar(.55 + .45 * Math.max(0, 1 - sc / .5)).multiply(new THREE.Color('#7fd6ff'));
    if (view === 'tool') { const y = tp.y + UP; a.set(tp.x + .75, y + .5, tp.z + 1.05); const f = 1 - Math.exp(-realDt * 3.2); cam.position.lerp(a, f); ctl.target.lerp(a.set(tp.x, y, tp.z), 1 - Math.exp(-realDt * 6)); cam.lookAt(ctl.target); }
    else { if (glide < 1) { glide = Math.min(1, glide + realDt / slow); const e = glide * glide * (3 - 2 * glide); cam.position.lerpVectors(from[0], to[0], e); ctl.target.lerpVectors(from[1], to[1], e); } ctl.update(); }
    film.lens.focus = Math.max(.6, cam.position.distanceTo(ctl.target)) * (view === 'tool' || view === 'printer' ? 1 : 1.3);
    if (view === 'top') hand.low(.6);
    K.clear(cam, ctl.target, view === 'tool' ? 1e9 : keep, view === 'hub' ? .12 : .35, view === 'cell' ? cam.position.x > ctl.target.x ? 2 : 1.4 : 0);   // the fence ends at x = -1.5 and 2.1
    hall.mirror(scene, cam, small ? [...pads, ...hub.goods] : pads, small ? .35 : .45); film.render();
    const back = scene.background; scene.background = null; renderer.autoClear = renderer.shadowMap.autoUpdate = false; cam.layers.set(1); renderer.render(scene, cam); cam.layers.set(0); renderer.autoClear = renderer.shadowMap.autoUpdate = true; scene.background = back;
  }
  resize(); setView('hub', true); if (!calm) { setView('cell'); slow = 3.6; } else setView('cell', true);
  return { attach, draw, setView: n => { moved = false; setView(n); }, jobs, lighter() { if (points > .5) { points *= .82; resize(); } }, info: () => renderer.info.render,
    gap() { const e = F[5].elements, o = rob.root.position; return Math.hypot(e[12] + e[0] * ROB.tool + o.x - tp.x, e[13] + e[1] * ROB.tool + o.y - UP - tp.y, e[14] + e[2] * ROB.tool + o.z - tp.z); }, wrist: () => last };
}
