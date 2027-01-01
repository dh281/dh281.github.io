// The 3D picture of the hall. Reads the state of the fleet and draws it with the shared 3D kit. Everything in metres, one square is 1.4 m.
import * as T from 'three';
import { OrbitControls } from 'three/orbit';
import * as K from 'app/kit';
import { W, H, CELL as U, WALK_X, cx, cy } from 'app/engine';
import { paint, signs, drive, face } from 'app/building';
import { Cells } from 'app/cells';

const X = x => (x - (W - 1) / 2) * U, Z = y => (y - (H - 1) / 2) * U, V = (x, y, z) => new T.Vector3(x, y, z), C = h => new T.Color(h), PI = Math.PI;
const ACCENT = '#1d5a9e', TINT = { accent: ACCENT }, ICE = C('#7fd4ff').multiplyScalar(1.5), WAIT = C('#ffc83a').multiplyScalar(1.5), CHARGE = C('#54f59a').multiplyScalar(1.3), PATH = '#1d7dff';
// name: camera, point to look at, half width that must fit
const VIEWS = { floor: [[-8.6, 9.0, 23.4], [.8, 0, -1.6], 13], cell: [[-17.2, 4.7, 17.4], [-10.0, 1.0, 7.2], 4.4], wrap: [[7.0, 2.6, .4], [12.3, 1.25, -5.8], 2.8], dock: [[-4.2, 3.7, -3.4], [-12.4, .7, -11.4], 4], top: [[0, 44, 8], [0, 0, .6], 20.5] };

export class Stage {
  constructor(el, fleet, still) {
    this.el = el; this.fleet = fleet; this.still = still; this.view = 'floor'; this.bots = new Map(); this.sel = null; this.cell = -1; this.q = 1;
    const r = this.r = new T.WebGLRenderer({ antialias: false }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1; el.append(r.domElement); r.domElement.style.touchAction = 'pan-y';
    this.note = document.createElement('p'); this.note.textContent = 'Opening the hall…'; Object.assign(this.note.style, { position: 'absolute', right: '8%', top: '46%', margin: 0, fontWeight: 600 }); el.append(this.note);
    const s = this.s = new T.Scene(); s.background = C('#e9f3fb').multiplyScalar(1.5);
    const sun = this.sun = new T.DirectionalLight('#ffeed8', 1.7); sun.position.set(6, 24, 9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 14, bottom: -19, near: 5, far: 50 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .025; sun.shadow.radius = 3; s.add(sun);
    this.cam = new T.PerspectiveCamera(40, 1, .3, 90); const o = this.ctl = new OrbitControls(this.cam, r.domElement); Object.assign(o, { enableZoom: false, enablePan: false, enableDamping: true, minPolarAngle: .1, maxPolarAngle: 1.5 }); o.addEventListener('start', () => { this.fly = null; this.hands = true; }); this.hand = K.hands(o, this.cam, { max: 4 });
    this.fin = K.finish(r, s, this.cam, { glow: .16 }); this.o = new T.Object3D(); new ResizeObserver(() => this.size()).observe(el); this.size(); this.pick();
  }
  async load() {
    const s = this.s, an = Math.min(8, this.r.capabilities.getMaxAnisotropy()), L = '#d3d6d3', Y = '#d9a21c', cells = this.cells = new Cells(s, this.fleet), walk = [...Array(8).keys()].map(k => K.model('fleet', 'walk' + k));
    const hall = this.hall = await K.hall(this.r, 'scene-fleet', { tint: TINT, eye: [0, 2.4, 1.5], shade: [42, 30, 0, -3], lines: [[0, -17.0, 20.3, .05, Y], [0, -19.2, 20.3, .05, Y], [0, 13.0, 20.3, .05, L], [0, 15.6, 6, .05, L], [-20.3, 1, .05, 12, L], [20.3, 1, .05, 12, L]] }); s.environment = hall.env; s.add(hall.root);
    await cells.load(TINT, an); s.add(this.floor = paint(hall, an)); const G = new T.Group(); signs(G); s.add(G);
    [this.body, this.plate, this.glow, this.truck, this.op, ...this.steps] = await Promise.all([K.model('fleet', 'carrier', TINT), K.model('fleet', 'plate'), K.model('fleet', 'glow'), K.model('fleet', 'truck', { yellow: '#d8541f' }), K.worker(TINT, 'cap'), ...walk]);
    this.op.root.position.set(X(WALK_X) - 1.35, 0, 11.98); this.walker = new T.Group(); this.walker.add(...this.steps); this.walker.visible = false; s.add(this.truck, this.op.root, this.walker);
    const basic = (c, o = 1, k = 1) => new T.MeshBasicMaterial({ color: C(c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false }), flat = (g, m, y) => { const q = new T.Mesh(g.rotateX(-PI / 2), m); q.position.y = y; q.renderOrder = 3; s.add(q); return q; };
    this.dots = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), basic('#fff', .9), 1600); this.dots.frustumCulled = false; this.dots.renderOrder = 3; this.dots.setColorAt(0, C('#fff')); s.add(this.dots);
    this.mark = flat(new T.RingGeometry(.87, .97, 4, 1, PI / 4), basic(PATH, 1, 1.4), .016); this.halo = flat(new T.RingGeometry(.80, .88, 64), basic(PATH, 1, 1.4), .014); this.stop = flat(new T.RingGeometry(.74, 1.02, 64), basic('#ffc02a', .9, 1.2), .018);
    this.shut = new T.InstancedMesh(new T.PlaneGeometry(1.34, 1.34).rotateX(-PI / 2), basic('#1c1210', .55), 30); this.shut.count = 0; this.shut.frustumCulled = false; this.shut.renderOrder = 2; s.add(this.shut); this.cones = cells.many(await K.model('fleet', 'cone'), 60);
    this.hide = [this.floor, this.dots, this.mark, this.halo, this.stop, this.shut, ...cells.hide]; this.ready = true; this.note.remove(); this.go(this.view, true);
  }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; const p = Math.min(1.75, devicePixelRatio) * this.q; this.r.setPixelRatio(p); this.r.setSize(w, h); this.fin.size(w, h, p); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.view !== 'ride' && !this.hands) this.go(this.view, true); }
  go(v, now) {
    this.view = v; this.hands = false; this.hand.reset(); this.ctl.enabled = v !== 'ride'; const c = this.cam, a = c.aspect, top = v === 'top'; c.near = top ? 34 : .3; c.far = top ? 60 : 90; c.fov = v === 'ride' ? 52 : 40; c.updateProjectionMatrix(); if (v === 'ride') return;
    const [p, l, half] = VIEWS[v], L = V(...l), d = V(...p).sub(L), n = d.length(), wide = 2 * Math.atan(half / (n * a)) * 180 / PI; // a narrow window gets a wider lens, so the camera stays inside the hall
    if (top) d.multiplyScalar(Math.max(1, wide / 40 * 1.04)); else c.fov = Math.min(64, Math.max(40, wide)); if (top) { c.near = d.length() - 5.2; c.far = d.length() + 25; } c.updateProjectionMatrix();
    if (v === 'floor' && a > 1.3) L.x -= 2.2; this.fly = { p: L.clone().add(d), t: L }; if (now || this.still || top || this.was === 'top') { c.position.copy(this.fly.p); this.ctl.target.copy(L); this.ctl.update(); this.fly = null; } this.was = v;
  }
  pick() {
    const c = this.r.domElement, ray = new T.Raycaster(), v = new T.Vector2(), hit = V(0, 0, 0), plane = new T.Plane(V(0, 1, 0), 0); let d = null;
    c.addEventListener('pointerdown', e => d = [e.clientX, e.clientY]);
    c.addEventListener('pointerup', e => { if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6) return; const b = c.getBoundingClientRect(); v.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(v, this.cam); if (!ray.ray.intersectPlane(plane, hit)) return; const x = Math.round(hit.x / U + (W - 1) / 2), y = Math.round(hit.z / U + (H - 1) / 2); if (x >= 0 && y >= 0 && x < W && y < H) this.onpick?.(x, y); });
  }
  bot(a) {
    const g = new T.Group(), plate = this.plate.clone(), glow = new T.Mesh(this.glow.children[0].geometry, new T.MeshBasicMaterial({ color: ICE })), num = (w, col) => K.sticker(w, w * .6, (x, W, H) => { x.fillStyle = col; face(x, H * 1.1, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(a.no).padStart(2, '0'), W / 2, H * .56); }, { px: 700 });
    const n = num(.40, '#f1f1ec'); n.rotation.set(-PI / 2, 0, -PI / 2); n.position.y = .3815; plate.add(n); for (const s of [-1, 1]) { const q = num(.115, '#fff'); q.position.set(.29 * s, .262, .4315 * s); if (s < 0) q.rotation.y = PI; g.add(q); }
    g.add(this.body.clone(), plate, glow); this.s.add(g); return { g, plate, glow };
  }
  draw(dt, t) {
    if (!this.ready) return; const F = this.fleet, o = this.o, live = new Set(), still = this.still;
    for (const a of F.robots) { live.add(a); let b = this.bots.get(a); if (!b) this.bots.set(a, b = this.bot(a)); b.g.position.set(X(a.x), 0, Z(a.y)); b.g.rotation.y = -a.h * PI / 2; b.plate.position.y = a.lift * .105; b.glow.material.color.copy(a.hold > 0 ? WAIT : a.state === 'charging' ? CHARGE : ICE); }
    for (const [a, b] of this.bots) if (!live.has(a)) { this.s.remove(b.g); this.bots.delete(a); }
    this.cells.update(dt, t);
    // routes: what each robot has booked next
    let n = 0; const white = this.w ||= C('#fff'), blue = this.i ||= C(PATH).multiplyScalar(1.5);
    for (const a of F.robots) { const me = a === this.sel; let steps = 0, px = cx(a.cell), py = cy(a.cell); for (const k of a.plan) { if (k.type !== 'move') continue; if (++steps > (me ? 90 : 7)) break; const x = cx(k.to), y = cy(k.to), dir = x !== px; for (const f of [.33, .66, 1]) { if (steps === 1 && f <= a.p + .2) continue; if (n >= 1600) break; o.position.set(X(px + (x - px) * f), me ? .012 : .009, Z(py + (y - py) * f)); o.rotation.set(0, 0, 0); const w = me ? .12 : .06 * (1 - steps / 10); o.scale.set(dir ? .27 : w, 1, dir ? w : .27); o.updateMatrix(); this.dots.setMatrixAt(n, o.matrix); this.dots.setColorAt(n++, me ? blue : white); } px = x; py = y; } }
    this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
    this.halo.visible = !!this.sel; if (this.sel) this.halo.position.set(X(this.sel.x), .014, Z(this.sel.y));
    const held = F.robots.find(a => a.hold > 0); this.stop.visible = !!held; if (held) { this.stop.position.set(X(held.x), .018, Z(held.y)); this.stop.scale.setScalar(still ? 1 : 1 + .10 * Math.sin(t * 6)); }
    this.mark.visible = this.cell >= 0; if (this.cell >= 0) this.mark.position.set(X(cx(this.cell)), .016, Z(cy(this.cell)));
    let k = 0, s = 0; for (const c of F.closed) { o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(X(cx(c)), .010, Z(cy(c))); o.updateMatrix(); this.shut.setMatrixAt(s++, o.matrix); if (!F.line[c].length) for (const [x, z] of [[-.42, -.42], [.42, .42], [.42, -.42], [-.42, .42]]) { o.position.set(X(cx(c)) + x, 0, Z(cy(c)) + z); o.updateMatrix(); for (const m of this.cones) m.setMatrixAt(k, o.matrix); k++; } }
    this.shut.count = s; this.shut.instanceMatrix.needsUpdate = true; for (const m of this.cones) { m.count = k; m.instanceMatrix.needsUpdate = true; }
    // people: one crosses the floor when asked, one works at the packing machine
    const w = F.agents.find(a => a.walker); this.walker.visible = !!w; if (w) { const z = Z(w.y), go = w.p > 0 && w.hold <= 0, i = go ? ((Math.floor(-z / 1.40 * 8) % 8) + 8) % 8 : 2; this.steps.forEach((p, k) => p.visible = k === i); this.walker.position.set(X(w.x), 0, z); this.walker.rotation.y = PI / 2; }
    { const u = t % 13, f = (a, b) => { const v = Math.max(0, Math.min(1, (u - a) / (b - a))); return v * v * (3 - 2 * v); }, tap = f(2, 2.8) - f(6, 6.8), up = f(8, 9) - f(11.5, 12.5), b = Math.sin(t * 1.5) * .004, q = tap * (.5 + .5 * Math.sin(t * 7)) * .025; this.op.set({ l: V(.20 + .05 * tap, 1.02 + b, -.16), r: V(.12 + .36 * tap - q, .96 + .23 * tap + b, .20 - .10 * tap), lean: .04 + .05 * tap, yaw: PI / 2 - .1, twist: 0, nod: .30 - .32 * up, look: .6 * up, grip: 0 }); }
    drive(this.truck, still ? 6 : t + 4); this.camera(dt);
    // a slow computer gets fewer pixels, not a slow picture
    if (dt > 0) { this.avg = (this.avg || .016) * .95 + dt * .05; this.cnt = (this.cnt || 0) + 1; if (this.cnt > 60 && this.avg > .034 && this.q > .5) { this.q = Math.max(.5, this.q * .82); this.cnt = 0; this.avg = .016; this.size(); } }
    this.r.shadowMap.autoUpdate = false; if ((this.count = (this.count || 0) + 1) % 2) this.r.shadowMap.needsUpdate = true; // shadows every second picture are enough
    const l = this.fin.lens; l.focus = this.view === 'top' ? 999 : this.view === 'ride' ? 9 : this.cam.position.distanceTo(this.ctl.target) * (this.view === 'floor' ? 1.25 : 1); if (this.view === 'top') this.hand.low(.2); K.clear(this.cam, this.ctl.target, { floor: 15, cell: 4.6, wrap: 3, dock: 4.4 }[this.view]); if (this.view === 'top') this.hall.noMirror(); else this.hall.mirror(this.s, this.cam, this.hide, .5); this.fin.render();
  }
  camera(dt) {
    const c = this.cam; this.look ||= V(0, 0, 0); this.tmp ||= V(0, 0, 0);
    if (this.view === 'ride' && this.sel) { const a = this.sel, h = a.h * PI / 2, fx = Math.cos(h), fz = Math.sin(h), e = this.still ? 1 : 1 - Math.exp(-dt * 3); c.position.lerp(this.tmp.set(X(a.x) - fx * 4.3, 2.9, Z(a.y) - fz * 4.3), e); this.look.lerp(this.tmp.set(X(a.x) + fx * 1.8, .4, Z(a.y) + fz * 1.8), Math.min(1, e * 1.6)); c.lookAt(this.look); return; }
    if (this.fly) { const e = 1 - Math.exp(-dt * 4); c.position.lerp(this.fly.p, e); this.ctl.target.lerp(this.fly.t, e); if (c.position.distanceTo(this.fly.p) < .02) this.fly = null; }
    if (this.view === 'floor' && !this.fly && !this.hands && !this.still) { this.sway = (this.sway || 0) + dt; c.position.x += Math.cos(this.sway * .12) * dt * .4; }
    this.ctl.update(); if (this.view !== 'top') { const p = c.position; p.set(Math.max(-21, Math.min(21, p.x)), Math.max(.5, Math.min(9.2, p.y)), Math.max(-16.6, Math.min(25, p.z))); c.lookAt(this.ctl.target); } this.look.copy(this.ctl.target);
  }
}
