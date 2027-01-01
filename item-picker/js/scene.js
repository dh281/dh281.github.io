// Everything you see in 3D. Reads the state of the engine, decides nothing.
// Models and stored light come from the shared 3D kit (kit/). The engine counts z up from the table, the picture counts y up from the floor.
import * as T from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import * as K from '../kit/kit.js';
import { CFG, TUBE_SIZE as TUBE, solveArm, qfromZ, cross } from './engine.js';

const V = a => new T.Vector3(...a), PI = Math.PI, UP = 0.88, FONT = '"Avenir Next","Segoe UI",sans-serif';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
export const BLUE = '#1f6fff', GREEN = '#17b26a', AMBER = '#f0a21a', TINT = { accent: '#1557d6', warn: '#f0a21a' };
const font = (x, s, w = 700) => { x.font = `${w} ${s}px ${FONT}`; };

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function barcode(number, damaged) {
  return canvasTexture(208, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111';
    let x = 14, s = +number % 9973; while (x < w - 16) { s = (s * 137 + 71) % 9973; const b = 2 + s % 3 * 2; g.fillRect(x, 12, b, h - 46); x += b + 2 + (s >> 3) % 3 * 2; }
    g.font = '22px Menlo, Consolas, monospace'; g.textAlign = 'center'; g.fillText(number, w / 2, h - 10);
    if (damaged) { g.strokeStyle = '#4a4038'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 90); g.lineTo(80, 25); g.lineTo(110, 95); g.lineTo(195, 22); g.stroke(); }
  });
}


/* ---------- robot: the six joints as matrices for the kit ---------- */
const R = { h: CFG.shoulder, L1: CFG.L1, L2: CFG.L2, lw: CFG.wrist };
export function fk(s) {
  const q = [s[0], PI / 2 - s[1], -PI / 2 - s[2], s[3], -s[4], s[5]], m = [], M = new T.Matrix4(), t = (x, y = 0) => new T.Matrix4().makeTranslation(x, y, 0), r = (a, k) => new T.Matrix4()['makeRotation' + k](a);
  for (const p of [[r(q[0], 'Y')], [t(0, R.h), r(q[1], 'Z')], [t(R.L1), r(q[2], 'Z')], [t(R.L2), r(q[3], 'X')], [r(q[4], 'Z')], [t(R.lw), r(q[5], 'X')]]) { p.forEach(x => M.multiply(x)); m.push(M.clone()); } return m;
}

/* ---------- goods: invented packages, printed on all sides ---------- */
const ART = {
  carton: { t: 'Plasters', s: '24 strips, washable', base: '#edebdc', ink: '#1d4f8c', mark: '#f2c233' },
  tall: { t: 'Herbal tea', s: '20 bags, mint', base: '#e05c38', ink: '#fff6e8', mark: '#8e2513' },
  flat: { t: 'USB cable', s: '1.5 m, black', base: '#c2a880', ink: '#38281c', mark: '#38281c' },
};
function icon(x, key, cx, cy, r) {
  const c = (a, b, q) => { x.beginPath(); x.arc(cx + a * r, cy + b * r, q * r, 0, 7); x.fill(); };
  if (key === 'carton') { x.save(); x.translate(cx, cy); for (const a of [0.7, -0.87]) { x.save(); x.rotate(a); x.beginPath(); x.roundRect(-r, -r * 0.3, 2 * r, r * 0.6, r * 0.3); x.fill(); x.restore(); } x.restore(); }
  if (key === 'tall') for (const a of [-0.9, 0, 0.9]) { x.save(); x.translate(cx, cy + r * 0.8); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * 0.55, -r * 0.8, 0, -r * 1.7); x.quadraticCurveTo(-r * 0.55, -r * 0.8, 0, 0); x.fill(); x.restore(); }
  if (key === 'flat') { x.lineWidth = r * 0.22; x.strokeStyle = x.fillStyle; x.beginPath(); x.arc(cx, cy, r * 0.75, 0.6, 6.0); x.stroke(); x.fillRect(cx + r * 0.45, cy + r * 0.25, r * 0.55, r * 0.4); }
}
function pack(D) {
  const A = ART[D.key], [w, d, h] = D.prims[0].h.map(x => 2 * x), P = [[0, 0, 1024, 1024 * d / w], [0, 700, 640, 640 * h / w], [660, 700, 364, 364 * h / d]];
  const map = canvasTexture(1024, 1024, x => {
    P.forEach(([X, Y, W, H], k) => {
      x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.fillStyle = A.base; x.fillRect(0, 0, W, H);
      if (D.key === 'flat') for (let i = 0; i < 700; i++) { x.fillStyle = i % 2 ? 'rgba(70,45,20,.09)' : 'rgba(255,240,215,.10)'; x.fillRect((i * 397) % W, (i * 211) % H, 4 + i % 23, 1.5); }
      x.fillStyle = A.mark;
      if (k === 0) { if (D.key === 'flat') x.fillRect(W * 0.055, 0, W * 0.045, H); else { x.beginPath(); x.moveTo(0, 0); x.lineTo(W * 0.27, 0); x.quadraticCurveTo(W * 0.17, H * 0.5, W * 0.25, H); x.lineTo(0, H); x.fill(); } x.fillStyle = D.key === 'flat' ? A.ink : D.key === 'tall' ? '#f3c9a0' : '#fffdf3'; icon(x, D.key, W * (D.key === 'flat' ? 0.86 : 0.105), H * (D.key === 'flat' ? 0.26 : 0.46), H * 0.12); x.fillStyle = A.ink; font(x, H * 0.2, 800); x.fillText(A.t, W * (D.key === 'flat' ? 0.15 : 0.31), H * 0.36, W * 0.62); font(x, H * 0.085, 500); x.fillText(A.s, W * (D.key === 'flat' ? 0.15 : 0.31), H * 0.52); }
      else { x.fillRect(0, H * 0.8, W, H * 0.2); x.fillStyle = A.ink; font(x, Math.min(H * 0.5, W * 0.17), 800); x.fillText(A.t, W * 0.06, H * 0.58, W * (k === 1 ? 0.6 : 0.88)); }
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,14,8,.20)'); g.addColorStop(0.05, 'rgba(20,14,8,0)'); g.addColorStop(0.95, 'rgba(20,14,8,0)'); g.addColorStop(1, 'rgba(20,14,8,.20)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
    });
  });
  const g = new RoundedBoxGeometry(w, d, h, 3, 0.0014), p = g.attributes.position, uv = g.attributes.uv;
  g.groups.forEach((q, k) => { const [X, Y, W, H] = P[k < 2 ? 2 : k < 4 ? 1 : 0]; for (let i = q.start; i < q.start + q.count; i++) { const a = p.getX(i) / w, b = p.getY(i) / d, c = p.getZ(i) / h, [u, v] = [[b, c], [-b, c], [-a, c], [a, c], [a, b], [-a, b]][k]; uv.setXY(i, (X + (clamp(u, -0.496, 0.496) + 0.5) * W) / 1024, 1 - (Y + (0.5 - clamp(v, -0.49, 0.49)) * H) / 1024); } });
  g.clearGroups(); return [g, new T.MeshPhysicalMaterial({ map, roughness: D.key === 'flat' ? 0.8 : 0.42, clearcoat: D.key === 'flat' ? 0 : 0.35, clearcoatRoughness: 0.3 })];
}

export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    const S = this.scene = new T.Scene(); S.background = new T.Color('#e9f3fb').multiplyScalar(1.7);
    this.cam = new T.PerspectiveCamera(33, 1, 0.08, 60); this.ctl = new OrbitControls(this.cam, canvas);
    Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.08, minDistance: 0.4, maxDistance: 9, minPolarAngle: 0.25, maxPolarAngle: 1.5, minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, enablePan: false, enableZoom: false });
    this.hand = K.hands(this.ctl, this.cam, { max: 2.5 }); this.ctl.addEventListener('start', () => { this.goal = null; this.follow = false; });
    const sun = new T.DirectionalLight('#ffeed8', 2.1); sun.position.set(0.9, 5.2, 2.9); sun.target.position.set(-0.1, 0.8, -0.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.2, bottom: -2.2, near: 1, far: 9 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.006; sun.shadow.radius = 4; S.add(sun, sun.target);
    this.flash = new T.PointLight('#eaf4ff', 0, 1.6, 1.6); this.flash.position.set(-0.42, 1.8, -0.07); S.add(this.flash);
    this.w = new T.Group(); this.w.rotation.x = -PI / 2; this.w.position.y = UP; S.add(this.w);        // engine space: z up from the table
    this.geo = {}; this.meshes = new Map(); this.totes = new Map(); this.marks(); this.fin = K.finish(r, S, this.cam, { glow: 0.16 });
    const l = new URLSearchParams(location.search).get('level'); this.locked = l !== null; this.q = [1, 0.75, 0.5][l ?? 0]; this.ready = this.load();
  }
  m(color, roughness = 0.6, metalness = 0, more = {}) { return new T.MeshStandardMaterial({ color, roughness, metalness, ...more }); }
  add(geo, mat, p, parent = this.w, shadow = true) { const o = new T.Mesh(geo, mat); if (p) o.position.set(...p); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; }

  async load() {
    const S = this.scene, Y = '#d9a21c', W = '#d5d8d6', blueTote = { blue: '#2c67ad' }, greyTote = { low: '#68757b' };
    const lines = [[0, 1.72, 5.7, 0.04, Y], [-3.45, -5.2, 0.04, 6.2, Y], [3.45, -5.2, 0.04, 6.2, Y], [-5.35, -5.2, 0.04, 6.2, Y], [5.35, -5.2, 0.04, 6.2, Y], [0, -8.2, 3.4, 0.04, Y], [-1, 5.4, 8.8, 0.05, W], [-8.4, -3, 0.05, 9, W]];
    const [hall, rob, tin, tout, tool, cup, rd, sh, amr, op] = await Promise.all([K.hall(this.r, 'scene-picker', { lines, tint: TINT, eye: [0.1, 1.5, 0.9], shade: [7, 4.4, 0, 0] }), K.robot('P', TINT), K.model('picker', 'tote_in', blueTote), K.model('picker', 'tote_out', greyTote), K.model('picker', 'ptool', TINT), K.model('picker', 'pcup', { warn: '#f3c93a' }), K.model('picker', 'preader', TINT), K.model('picker', 'pshuttle', TINT), K.model('picker', 'pamr', TINT), K.worker(TINT, 'cap')]);
    this.hall = hall; S.environment = hall.env; S.add(hall.root); this.kind = { in: tin, out: tout };
    // robot, tool, hoses
    this.rob = rob; rob.root.children[0].rotation.y = -PI / 2; rob.root.position.set(CFG.base[0], UP, -CFG.base[1]); S.add(rob.root); rob.parts[5].add(tool, cup); this.cup = cup; this.hoses = [K.hose(0.0085), K.hose(0.0042, 'blue')]; S.add(...this.hoses);
    // still surfaces catch the shadows of moving things
    const sm = new T.ShadowMaterial({ opacity: 0.45, color: '#0b1014' }), pad = (w, d, x, y, z) => { const o = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), sm); o.position.set(x, y, z); o.receiveShadow = true; S.add(o); return o; };
    this.pads = [pad(0.39, 2.9, -0.42, 0.7175, -0.63), pad(0.39, 2.9, 0.42, 0.7175, -0.63), pad(5, 0.53, 0, 0.7175, 1.12), pad(0.29, 0.29, 0, UP + 0.0005, -0.16), pad(0.25, 0.13, 0, UP + 0.0058, 0.61)];
    // barcode readers and their light
    this.beams = CFG.readers.map(p => {
      const o = new T.Group(), to = V(CFG.scan).setZ(CFG.scan[2] - 0.035).sub(V(p)), b = rd.clone(); o.position.set(...p); o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), to.clone().normalize()); b.rotation.x = PI / 2; o.add(b); this.w.add(o);
      const L = to.length() * 1.05, f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute([0.013, 0, 0, L, -0.055, 0, L, 0.055, 0], 3)); const c = new T.Mesh(f, new T.MeshBasicMaterial({ color: '#ff3b2e', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); o.add(c); return c;
    });
    // lamps beside the cameras and the signal light
    const lamp = () => this.m('#ffffff', 0.4, 0, { emissive: '#e8f4ff', emissiveIntensity: 1.6 }); this.lamps = []; for (const x of [-0.42, 0.42]) { const m = lamp(); if (x < 0) this.lamps.push(m); for (const o of [-0.17, 0.17]) this.add(new T.BoxGeometry(0.032, 0.004, 0.48), m, [x + o, 1.879, 0.07], S, false); }
    this.add(new T.CylinderGeometry(0.011, 0.011, 0.1, 20), K.material('steel'), [0.86, 2.03, 0.62], S).geometry.setAttribute('ao', new T.BufferAttribute(new Float32Array(200).fill(1), 1)); this.stack = [['#ff3a28', 2], [AMBER, 1], ['#22d679', 0]].map(([c, i]) => { const m = this.m(c, 0.25, 0, { emissive: c, emissiveIntensity: 0.05 }); this.add(new T.CylinderGeometry(0.026, 0.026, 0.048, 32), m, [0.86, 2.105 + i * 0.051, 0.62], S); return m; }); this.add(new T.CylinderGeometry(0.027, 0.027, 0.01, 32), this.m('#22262a', 0.5), [0.86, 2.236, 0.62], S);
    // signs and screens
    const put = (o, x, y, z, ry = 0, p = S) => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }, plate = (a, bg, ink) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.textBaseline = 'middle'; x.textAlign = 'center'; font(x, h * 0.6); x.fillText(a, w / 2, h * 0.54, w * 0.9); };
    const danger = (x, w, h) => { x.fillStyle = '#f2bd1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#17191c'; x.fillRect(0, h * 0.62, w, h * 0.38); x.beginPath(); x.moveTo(w / 2, h * 0.07); x.lineTo(w * 0.78, h * 0.55); x.lineTo(w * 0.22, h * 0.55); x.closePath(); x.fill(); x.fillStyle = '#f2bd1d'; font(x, h * 0.34, 800); x.textAlign = 'center'; x.fillText('!', w / 2, h * 0.515); x.fillStyle = '#fff'; font(x, h * 0.115); x.fillText('ROBOT AREA', w / 2, h * 0.79, w * 0.9); font(x, h * 0.08, 500); x.fillText('Starts without warning', w / 2, h * 0.91, w * 0.92); };
    put(K.sticker(0.40, 0.055, plate('FULL TOTES', '#1557d6', '#fff'), { px: 1600 }), -0.42, 1.165, -2.036); put(K.sticker(0.40, 0.055, plate('ORDER TOTES', '#5b686e', '#fff'), { px: 1600 }), 0.42, 1.165, -2.036);
    put(K.sticker(0.9, 0.13, plate('TO PACKING', '#1c2527', '#fff')), 4.392, 1.36, 1.12, -PI / 2); put(K.sticker(0.9, 0.13, plate('EMPTY TOTES', '#1c2527', '#fff')), -4.392, 1.36, 1.12, PI / 2);
    for (const s of [-1, 1]) put(K.sticker(0.22, 0.29, danger), s * 1.09, 1.4, -1.36, -s * PI / 2);
    put(K.sticker(0.15, 0.034, (x, w, h) => { x.fillStyle = '#23272c'; font(x, h * 0.86, 800); x.textAlign = 'center'; x.fillText('PICK 1', w / 2, h * 0.82, w); }, { px: 3000 }), 0.215, 0, 0.0665, 0, rob.parts[1]);
    this.scr = document.createElement('canvas'); this.scr.width = 800; this.scr.height = 440; this.scrTex = new T.CanvasTexture(this.scr); this.scrTex.colorSpace = T.SRGBColorSpace; this.scrTex.anisotropy = 8; const sm2 = new T.MeshBasicMaterial({ map: this.scrTex, color: new T.Color(1.15, 1.15, 1.15) }), scr = () => new T.Mesh(new T.PlaneGeometry(0.4, 0.22), sm2);
    const stand = new T.Group(), tilt = new T.Group(); stand.position.set(-1.66, 0, -0.04); stand.rotation.y = -PI / 2 + 0.30; tilt.position.set(0.02, 1.17, 0); tilt.rotation.z = 0.25; stand.add(tilt); S.add(stand); put(scr(), 0.0505, 0.035, 0, PI / 2, tilt); const c = scr(); c.scale.set(0.9, 1.09, 1); put(c, 1.68 + 0.064, 1.4725, -1.12 + 0.285); this.sides = [[stand, -1], [c, 1]];
    // robots on the tote store, mobile robots in the aisles, the operator
    this.shut = [[-5, 1], [-1, 5], [2, 2], [5, 6]].map(([k, j], i) => { const g = sh.clone(); S.add(g); return { g, k, j, to: [k, j], wait: 0.6 + i * 0.7 }; });
    this.cars = [[-4.4, -4, 1], [4.4, -9, 1]].map(([x, z, d]) => { const g = amr.clone(); g.position.set(x, 0, z); S.add(g); return { g, d, turn: 0 }; });
    this.op = op; op.root.position.set(-1.50, 0, 0.56); S.add(op.root); this.loaded = true; if (this.size) this.resize(...this.size); if (this.name) this.setView(this.name, true);
  }
  traffic(dt) {
    const X = k => k * 0.42, Z = j => -2.40 - j * 0.56, step1 = (a, b, s) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), s);
    for (const s of this.shut) {
      if ((s.wait -= dt) <= 0) { const v = dt * 2.4, busy = this.shut.some(o => o !== s && Math.abs(o.k - s.k - Math.sign(s.to[0] - s.k) * 1.1) < 1.05 && Math.abs(o.j - s.j) < 1.02 && s.k !== s.to[0]); if (busy) s.to = [Math.round(s.k), Math.round(s.j)]; if (s.k !== s.to[0]) s.k = step1(s.k, s.to[0], v); else if (s.j !== s.to[1]) s.j = step1(s.j, s.to[1], v * 0.75); else { s.wait = 0.8 + Math.random() * 2.2; for (let n = 0; n < 20; n++) { const t = [Math.floor(Math.random() * 13) - 6, Math.floor(Math.random() * 9)]; if (this.shut.every(o => o === s || (Math.abs(o.to[0] - t[0]) > 1 && Math.abs(o.to[1] - t[1]) > 0 && Math.abs(o.j - s.j) > 1.02))) { s.to = t; break; } } } }
      s.g.position.set(X(s.k), 1.847, Z(s.j));
    }
    for (const c of this.cars) { const p = c.g.position; if (c.turn > 0) { c.turn = Math.max(0, c.turn - dt / 2.2); c.g.rotation.y = (c.d > 0 ? 0 : PI) + PI * step(0, 1, c.turn); } else { const e = Math.min(c.d > 0 ? -1.75 - p.z : p.z + 12, 1.2); p.z += c.d * dt * (0.12 + 0.75 * clamp(e)); if (c.d > 0 ? p.z > -1.76 : p.z < -11.99) { c.d *= -1; c.turn = 1; } } }
  }

  // the picture on the operator screen beside the cell
  screen(eye, cell) {
    if (!this.loaded) return; const g = this.scr.getContext('2d'), s = cell.stats; g.fillStyle = '#0f1a1c'; g.fillRect(0, 0, 800, 440); g.drawImage(eye, 14, 14, 304, 412);
    g.fillStyle = '#fff'; font(g, 30); g.fillText('Item picker 1', 344, 46); g.fillStyle = '#1f8f5c'; g.beginPath(); g.roundRect(668, 18, 116, 40, 8); g.fill(); g.fillStyle = '#fff'; font(g, 22); g.fillText('AUTO', 696, 46); g.fillStyle = '#8fb0ad'; font(g, 22, 500);
    g.fillText('Items per hour', 344, 104); g.fillText('Grips held', 590, 104); g.fillText('Barcode', 344, 218); g.fillStyle = '#fff'; font(g, 46); g.fillText(s.cycle ? Math.round(3600 / s.cycle / 10) * 10 : '–', 344, 154); g.fillText(s.held + ' / ' + s.tries, 590, 154);
    g.font = '600 38px Menlo,Consolas,monospace'; const r = cell.read; g.fillStyle = r ? (r.ok ? '#35d98a' : '#ffb53a') : '#8fb0ad'; g.fillText(r ? (r.ok ? r.number : 'not readable') : 'waiting', 344, 264);
    ['See', 'Choose', 'Pick', 'Scan', 'Sort'].forEach((t, i) => { g.fillStyle = i === cell.stage ? '#2f8bff' : '#1d3033'; g.beginPath(); g.roundRect(344 + i * 89, 306, 82, 46, 8); g.fill(); g.fillStyle = '#fff'; font(g, 20, 600); g.fillText(t, 354 + i * 89, 336, 64); }); g.fillStyle = cell.held && cell.eyeStage >= 0 ? '#2f8bff' : '#1d3033'; g.beginPath(); g.roundRect(344, 368, 438, 50, 8); g.fill(); g.fillStyle = '#fff'; font(g, 22, 600); g.fillText('Camera plans ahead', 364, 401); this.scrTex.needsUpdate = true;
  }
  makeTote(t) {
    const g = new T.Group(), z = t.kind === 'in' ? CFG.source : CFG.dest, b = this.kind[t.kind].clone(); b.rotation.x = PI / 2; b.position.set((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, 0); g.add(b);
    this.toteLabel ??= new T.MeshStandardMaterial({ map: barcode('88120457', false), roughness: 0.6 }); this.add(this.geo.tl ??= new T.PlaneGeometry(0.075, 0.046), this.toteLabel, [0, -0.078, 0.2375], b, false); this.w.add(g); return g;
  }

  marks() {
    const f = (c, r) => new T.Mesh(new T.CircleGeometry(r, 28), new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    this.dots = Array.from({ length: 24 }, () => { const d = f(GREEN, 0.0052); d.renderOrder = 5; d.visible = false; this.w.add(d); return d; });
    this.blue = new T.Group(); const a = f(BLUE, 0.0085), b = new T.Mesh(new T.RingGeometry(0.012, 0.0148, 36), a.material); a.renderOrder = b.renderOrder = 6; this.blue.add(a, b); this.w.add(this.blue);
  }

  /* ----- items ----- */
  tubeGeometry() {
    const pos = [], idx = [], N = 20, K = 28, Z = TUBE;
    for (let i = 0; i <= N; i++) for (let k = 0; k < K; k++) {
      const t = i / N, h = Z.h0 + (Z.h1 - Z.h0) * t, w = Z.w0 + (Z.w1 - Z.w0) * t, a = k / K * 2 * Math.PI, c = Math.cos(a), f = Math.tanh(c * 3) * (w - h);
      pos.push(-Z.L + 2 * Z.L * t, f + c * h, Math.sin(a) * h);
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K; idx.push(a, b, a + K, b, b + K, a + K); }
    for (const [r, flip] of [[0, 1], [N, 0]]) { const c = pos.length / 3; pos.push(-Z.L + 2 * Z.L * r / N, 0, 0); for (let k = 0; k < K; k++) { const a = r * K + k, b = r * K + (k + 1) % K; flip ? idx.push(c, b, a) : idx.push(c, a, b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  makeItem(it) {
    const g = new T.Group(), D = it.def, C = this.kinds ??= {}, col = a => new T.Color().setRGB(...a, T.SRGBColorSpace), parts = C[D.key] ??= (() => {
      if (ART[D.key]) return [[...pack(D), [0, 0, 0]]];
      if (D.key === 'tube') {
        const t = this.tubeGeometry(), p = t.attributes.position, uv = new Float32Array(p.count * 2), L = TUBE.L, W = TUBE.w1; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / L * 0.5 + 0.5, v = clamp(p.getY(i) / W * 0.5 + 0.5, 0.01, 0.99); uv.set(p.getZ(i) >= -0.0001 ? [u, 0.5 + v * 0.5] : [u, 0.5 - v * 0.5], i * 2); } t.setAttribute('uv', new T.BufferAttribute(uv, 2));
        const map = canvasTexture(1024, 1024, x => { x.fillStyle = '#739e94'; x.fillRect(0, 0, 1024, 1024); for (const y of [0, 512]) { x.save(); x.fillStyle = '#edeee6'; x.fillRect(300, y, 18, 512); x.fillRect(940, y, 84, 512); x.fillStyle = '#f7f8f2'; font(x, 104, 800); x.fillText('Hand cream', 350, y + 200, 560); font(x, 46, 500); x.fillText('olive oil, 75 ml', 352, y + 268); x.beginPath(); x.ellipse(190, y + 256, 46, 84, 0.5, 0, 7); x.fill(); x.fillStyle = '#739e94'; x.fillRect(150, y + 252, 80, 7); x.restore(); } });
        const cap = new T.CylinderGeometry(0.0125, 0.0118, 0.016, 80).rotateZ(PI / 2), q = cap.attributes.position; for (let i = 0; i < q.count; i++) if (i % 2) { q.setY(i, q.getY(i) * 0.955); q.setZ(i, q.getZ(i) * 0.955); } cap.computeVertexNormals(); return [[t, new T.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.25 }), [0, 0, 0]], [cap, this.m('#f1f2ec', 0.4), [-0.06, 0, 0]]];
      }
      if (D.key === 'bottle') {
        const v = (x, y) => new T.Vector2(x, y), body = new T.LatheGeometry([v(0, -0.032), v(0.0185, -0.032), v(0.0205, -0.0312), v(0.021, -0.029), v(0.021, 0.0245), v(0.0204, 0.0275), v(0.0182, 0.0302), v(0.0148, 0.0318), v(0.0140, 0.034), v(0, 0.034)], 56).rotateZ(-PI / 2), cap = new T.CylinderGeometry(0.0155, 0.0155, 0.016, 96).rotateZ(-PI / 2), q = cap.attributes.position; for (let i = 0; i < q.count; i++) if (i % 2) { q.setY(i, q.getY(i) * 0.96); q.setZ(i, q.getZ(i) * 0.96); } cap.computeVertexNormals();
        const map = canvasTexture(1320, 420, (x, w, h) => { x.fillStyle = '#295cb8'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4b53c'; x.fillRect(0, h - 60, w, 34); for (const o of [0, w / 2]) { x.fillStyle = '#fff'; font(x, 124, 800); x.fillText('Vitamins', o + 60, 170); font(x, 54, 500); x.fillText('60 tablets, orange', o + 62, 250); } }), lab = new T.CylinderGeometry(0.0212, 0.0212, 0.042, 56, 1, true).rotateZ(-PI / 2);
        return [[body, new T.MeshPhysicalMaterial({ color: '#f3f5f6', roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 }), [0, 0, 0]], [lab, this.m('#ffffff', 0.45, 0, { map }), [-0.003, 0, 0]], [cap, this.m('#f3f5f6', 0.42), [0.042, 0, 0]]];
      }
      const body = new T.MeshPhysicalMaterial({ color: col(D.color), roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 }), acc = this.m(col(D.accent), 0.45);
      return D.prims.map((s, i) => [s.k === 'box' ? new RoundedBoxGeometry(...s.h.map(x => 2 * x), 3, s.r * 0.8) : s.k === 'cyl' ? (c => s.ax === 0 ? c.rotateZ(PI / 2) : c.rotateX(PI / 2))(new T.CylinderGeometry(s.r, s.r, 2 * s.h, 56)) : s.k === 'ball' ? new T.SphereGeometry(s.r, 40, 28) : new T.TorusGeometry(s.R, s.r, 28, 72), i && D.key === 'duck' ? (i === 2 ? acc : body) : body, s.p]);
    })();
    for (const [a, b, p] of parts) this.add(a, b, p, g);
    const c = D.code, s = c.s || 1, p = new T.PlaneGeometry(0.026 * s, 0.016 * s, 1, D.key === 'bottle' ? 10 : 1);
    if (D.key === 'bottle') { const a = p.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = y / 0.0215; a.setY(i, Math.sin(t) * 0.0215); a.setZ(i, (Math.cos(t) - 1) * 0.0215); } p.computeVertexNormals(); }
    const q = this.add(p, new T.MeshStandardMaterial({ map: barcode(it.number, it.damaged), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), c.p.map((x, i) => x + c.n[i] * 0.0003), g, false);
    q.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(c.u), V(cross(c.n, c.u)), V(c.n))); g.code = q; g.damaged = it.damaged; this.w.add(g); return g;
  }
  syncItems(cell) {
    const seen = new Set(), lanes = [...cell.infeed, ...cell.outfeed, ...cell.gone];
    for (const t of lanes) { let g = this.totes.get(t.id); if (!g) this.totes.set(t.id, g = this.makeTote(t)); g.position.set(...t.place, 0); g.keep = cell.time; }
    for (const [id, g] of this.totes) if (g.keep !== cell.time) { this.w.remove(g); this.totes.delete(id); }
    for (const [it, t] of cell.all()) {
      seen.add(it.id); const filling = t && t.kind === 'in' && t !== cell.src && !t.leaving;
      let g = this.meshes.get(it.id); if (!g) { if (filling && !it.asleep) continue; this.meshes.set(it.id, g = this.makeItem(it)); }
      if (it.damaged !== g.damaged) { g.damaged = it.damaged; g.code.material.map.dispose(); g.code.material.map = barcode(it.number, it.damaged); }
      const o = t ? t.place : [0, 0]; g.position.set(it.p[0] + o[0], it.p[1] + o[1], it.p[2]); g.quaternion.set(...it.q); g.scale.setScalar(Math.max(0.001, it.fade ?? 1));
    }
    for (const [id, g] of this.meshes) if (!seen.has(id)) { g.code.material.map.dispose(); g.code.material.dispose(); g.code.geometry.dispose(); this.w.remove(g); this.meshes.delete(id); }
  }

  /* ----- camera ----- */
  setView(name, now) {
    const P = { cell: [[0.62, 2.12, 3.3], [0.02, 1.08, -0.3]], hall: [[-2.9, 3.0, 6.0], [0.25, 1.05, -1.7]], bin: [[-0.42, 1.52, 0.60], [-0.42, 0.79, 0.07]], readers: [[0.44, 1.38, 1.10], [0, 1.0, 0.24]], sorted: [[0.48, 1.56, 0.70], [0.42, 0.80, 0.06]] };
    this.follow = name === 'tool'; this.name = name; this.hand.reset(); if (this.follow) { this.goal = null; return; }
    const k = name === 'cell' || name === 'hall' ? Math.max(1, 1.35 / (this.free || 1.4)) : Math.max(1, 0.95 / (this.free || 1)), t = V(P[name][1]), p = V(P[name][0]).sub(t).multiplyScalar(k).add(t); p.z = Math.min(p.z, 8.6);
    this.goal = { p, t }; if (now) { this.cam.position.copy(p); this.ctl.target.copy(t); this.goal = null; this.ctl.update(); }
  }
  // right, bottom: how many pixels are covered by panels
  resize(w, h, right = 0, bottom = 0, top = 0) {
    this.size = [w, h, right, bottom, top]; const pr = Math.min(devicePixelRatio, 2) * this.q; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.fin.size(w, h, pr); this.cam.aspect = w / h;
    const fw = w - right, fh = h - bottom - top; this.free = fw / fh; this.cam.fov = 2 * Math.atan(Math.tan(33 * PI / 360) * h / fh) * 180 / PI;
    this.cam.setViewOffset(w, h, right / 2, (bottom - top) / 2, w, h); this.cam.updateProjectionMatrix();
  }
  draw(cell, dt) {
    if (!this.loaded) return; this.traffic(dt);
    const F = fk(solveArm(cell.pose.p, cell.pose.up, cell.pose.spin).q), o = this.rob.root.position, at = (m, x, y, z) => new T.Vector3(x, y, z).applyMatrix4(m).add(o), dir = (m, x, y, z, k) => new T.Vector3(x, y, z).transformDirection(m).multiplyScalar(k); this.rob.set(F); this.F = F;
    this.cup.position.x = CFG.tool - 0.018 * (cell.held ? 0.7 : 1); this.cup.scale.x = cell.held ? 0.7 : 1;
    this.hoses[0].set(at(F[3], -0.15, 0.052, 0.006), dir(F[3], 0.8, 0.6, 0, 0.13), at(F[5], 0.018, 0.030, 0.004), dir(F[5], -0.7, 1, 0, 0.10)); this.hoses[1].set(at(F[3], -0.15, 0.050, -0.010), dir(F[3], 0.8, 0.45, 0, 0.13), at(F[5], 0.022, 0.026, -0.008), dir(F[5], -0.6, 1, 0, 0.08));
    this.syncItems(cell);
    const v = cell.view, choosing = v && cell.src.here && (cell.eyeStage === 1 || cell.plan || (cell.stage === 2 && !cell.held && cell.vacuum === 0));
    this.dots.forEach((d, i) => { const g = choosing && v.picks[i]; d.visible = !!g && g !== v.chosen; if (d.visible) { d.position.set(...g.pos).addScaledVector(V(g.n), 0.001); d.quaternion.set(...qfromZ(g.n)); } });
    this.blue.visible = !!(choosing && v.chosen); if (this.blue.visible) { const g = v.chosen; this.blue.position.set(...g.pos).addScaledVector(V(g.n), 0.0015); this.blue.quaternion.set(...qfromZ(g.n)); this.blue.children[1].scale.setScalar(1 + 0.18 * Math.sin(cell.time * 9)); }
    const snap = v && cell.time - v.stamp < 0.25 ? 1 - (cell.time - v.stamp) / 0.25 : 0; this.flash.intensity = snap * 2; this.hall.arc(this.flash.position, snap * 0.35); for (const l of this.lamps) l.emissiveIntensity = 1.6 + 3 * snap;
    const scan = cell.stage === 3 && cell.held && Math.hypot(cell.pose.p[0], cell.pose.p[1] - CFG.scan[1]) < 0.08;
    this.beams.forEach((b, i) => { const hit = cell.read && cell.read.reader === i; b.material.opacity = scan ? 0.2 + 0.14 * Math.sin(cell.time * 40 + i) : hit && cell.stage === 4 && cell.pose.p[0] < 0.1 ? 0.55 : 0; b.material.color.set(hit ? GREEN : '#ff3b2e'); });
    const care = cell.read && !cell.read.ok; this.stack[2].emissiveIntensity = care ? 0.05 : 1.6; this.stack[1].emissiveIntensity = care ? 2 : 0.05;
    // operator: reads the screen, taps, looks at the robot
    { const c = cell.time % 14, tap = step(2, 2.8, c) - step(5.4, 6.2, c), up = step(8, 9, c) - step(12, 13, c), b = Math.sin(cell.time * 1.5) * 0.004, k = tap * (0.5 + 0.5 * Math.sin(cell.time * 7)) * 0.025; this.op.set({ l: V([0.20 + 0.05 * tap, 1.02 + b, -0.16]), r: V([0.12 + 0.36 * tap - k, 0.96 + 0.23 * tap + b, 0.20 - 0.10 * tap]), lean: 0.04 + 0.05 * tap, yaw: PI / 2 + 0.10, twist: 0, nod: 0.30 - 0.32 * up, look: -0.75 * up, grip: 0 }); }
    if (this.follow) { const p = cell.pose.p, t = new T.Vector3(p[0], p[2] + UP + 0.05, -p[1]), k = 1 - Math.exp(-dt * 4); this.ctl.target.lerp(t, k); this.cam.position.lerp(t.clone().add(new T.Vector3(0.30, 0.34, 0.80)), k); }
    else if (this.goal) { const k = 1 - Math.exp(-dt * 4.5); this.cam.position.lerp(this.goal.p, k); this.ctl.target.lerp(this.goal.t, k); if (this.cam.position.distanceTo(this.goal.p) < 0.003) this.goal = null; }
    this.ctl.update(); this.fin.lens.focus = Math.max(0.55, this.cam.position.distanceTo(this.ctl.target)) * (this.name === 'cell' || this.name === 'hall' ? 1.25 : 1);
    if (this.name === 'bin' || this.name === 'sorted') this.hand.low(.95);
    K.clear(this.cam, this.ctl.target, { cell: 1.1, hall: 3.6, bin: 0.74, readers: 0.7, sorted: 0.74, tool: 0.5 }[this.name], this.name === 'cell' || this.name === 'hall' ? 0.25 : 0.05, this.name === 'hall' ? 0 : 0.74);   // what stands in front of the cell fades out
    { const d = this.cam.position.x - this.ctl.target.x, far = Math.hypot(d, this.cam.position.z - this.ctl.target.z); for (const [o, s] of this.sides) o.visible = this.name === 'hall' || s * d < 0.55 * far; }   // the screen goes with the post it hangs on
    this.hall.mirror(this.scene, this.cam, [...this.pads, ...this.meshes.values()], 0.45); this.fin.render();
    // a slower computer gets fewer picture points
    if (this.locked || dt <= 0) return; this.avg = (this.avg || 0.016) * 0.95 + dt * 0.05; this.cnt = (this.cnt || 0) + 1; if (this.cnt > 70 && this.avg > 0.030 && this.q > 0.45) { this.q = Math.max(0.45, this.q * 0.82); this.cnt = 0; this.avg = 0.016; this.resize(...this.size); }
  }
}
