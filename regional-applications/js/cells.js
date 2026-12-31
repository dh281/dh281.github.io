// Assembly, electronic assembly and lathe loading, built with the shared 3D kit after the pattern of the welding cell.
import * as T from 'three';
import * as K from '../kit/kit.js';
import { tcp, H } from './projects.js';
import { F_, plate, warnSign } from './weldcell.js';
const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = u => u * u * (3 - 2 * u), UP = V(0, 1, 0);
const YL = '#d9a21c', WH = '#d5d8d6', AISLE = [[-4.95, -3, .05, 11, WH], [-2.75, -3, .05, 11, WH], [3.2, -4.6, 5.9, .05, WH], [3.2, 3.9, 5.9, .05, WH]];

/* ---------- what the screens show ---------- */
/** title, three values, four chips and a curve */
const view = (title, vals, chips, on, c, curve) => (x, w, h) => { x.fillStyle = '#10202b'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b3442'; x.fillRect(0, 0, w, h * .15); x.fillStyle = '#e8f2f6'; F_(x, h * .08); x.fillText(title, w * .04, h * .105); x.fillStyle = '#39c06a'; x.fillRect(w * .76, h * .035, w * .2, h * .085); x.fillStyle = '#07210f'; F_(x, h * .055); x.fillText('AUTO', w * .81, h * .095);
  vals.forEach(([a, b], i) => { const y = h * (.2 + i * .165); x.fillStyle = '#18303d'; x.fillRect(w * .04, y, w * .36, h * .14); x.fillStyle = '#8fb0be'; F_(x, h * .042, 500); x.fillText(a, w * .06, y + h * .05); x.fillStyle = '#fff'; F_(x, h * .066); x.fillText(b, w * .06, y + h * .118, w * .32); });
  x.fillStyle = '#18303d'; x.fillRect(w * .44, h * .2, w * .52, h * .47); x.strokeStyle = c; x.lineWidth = h * .012; x.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60; x[i ? 'lineTo' : 'moveTo'](w * (.46 + u * .48), h * (.64 - .40 * curve(u))); } x.stroke();
  chips.forEach((t, i) => { const g = i < on; x.fillStyle = g ? '#39c06a' : '#2a4655'; x.fillRect(w * (.04 + i * .232), h * .74, w * .215, h * .18); x.fillStyle = g ? '#07210f' : '#a9c3ce'; F_(x, h * .055); x.fillText(t, w * (.055 + i * .232), h * .85, w * .19); }); };
const torque = u => u < .7 ? .10 + .03 * Math.sin(u * 40) : Math.min(.95, .1 + (u - .7) * 3.6), force = u => u < .3 ? .06 : u < .75 ? .25 + .3 * (u - .3) + .03 * Math.sin(u * 60) : u < .85 ? .92 : .45, load = u => .45 + .18 * Math.sin(u * 9) * Math.sin(u * 31) + (u > .4 && u < .7 ? .2 : 0);

/* ---------- shared by the three cells ---------- */
const halls = {};
async function start(stage, cfg, color, key, scene, lines, eye, hat, names) {
  const tint = { accent: color }, m = n => K.model(key, n, tint); halls[key] ||= K.hall(stage.r, scene, { lines: [...lines, ...AISLE], eye });
  const [hall, rob, op, ...L] = await Promise.all([halls[key], K.robot(cfg.size, tint), K.worker(tint, hat), ...names.map(m)]), root = new T.Group(); root.add(hall.root, rob.root);
  const put = (o, x, y, z, ry = 0, rx = 0, p = root) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); p.add(o); return o; };
  const screen = (x, y, z, ry, w, h, d) => { const n = V(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(.0275); put(K.sticker(w - .04, h - .07, d, { lit: false, px: 1400, glow: 1.15 }), x + n.x, y + .02, z + n.z, ry + PI / 2); };
  const shade = (w, d, x, y, z) => { const s = new T.Mesh(new T.PlaneGeometry(w, d), new T.ShadowMaterial({ opacity: .4, color: '#0b1014' })); s.receiveShadow = true; s.renderOrder = 1; put(s, x, y, z, 0, -PI / 2); };
  const label = (part, text) => { const { L1, r } = stage.st0.R; put(K.sticker(L1 * .30, r * .62, (x, w, h) => { x.fillStyle = '#23272c'; F_(x, h * .74, 800); x.textAlign = 'center'; x.fillText(text, w / 2, h * .76, w); }, { px: 2400 }), L1 * .52, 0, r * 1.285, 0, 0, rob.parts[1]); };
  const arm = (o, ax, side, deg) => { const g = new T.Group(); g.matrixAutoUpdate = false; g.matrix.copy(tcp(ax, side, deg, 0)); g.add(o); rob.parts[5].add(g); };
  // cables and air lines from the forearm to the tool
  const c1 = K.hose(.012), c2 = K.hose(.006, 'blue'), a = V(), b = V(), da = V(), db = V(); root.add(c1, c2);
  const lines2 = (F, bx = .05, by = .055) => { const { L2, r } = stage.st.R, f = F[3], s = r / .08; a.set(-L2 * .30, r * 1.35, 0).applyMatrix4(f); da.set(L2 * .26, r * .9, 0).transformDirection(f).multiplyScalar(L2 * .28); b.set(bx, by, 0).applyMatrix4(F[5]); db.set(-.8, .8, 0).transformDirection(F[5]).multiplyScalar(.14 * s); c1.set(a, da, b, db); a.y += .016 * s; b.y += .008; c2.set(a, da.multiplyScalar(1.15), b, db.multiplyScalar(1.12)); };
  return { tint, root, hall, rob, op, L, put, screen, shade, label, arm, lines2 };
}
/** loose parts follow the robot program */
function loose(stage, root, objs) { const k = stage.track(objs); for (const n in objs) { objs[n].matrixAutoUpdate = false; root.add(objs[n]); } return (t, F) => { for (const n in objs) { const p = k.at(n, t, F[5]); objs[n].visible = p.vis; objs[n].matrix.copy(p.m); objs[n].matrixWorldNeedsUpdate = true; } }; }
/** a worker who follows a list of poses. x forward, y height, c sideways, z half the distance between the hands. off = where the carried part sits below the hands */
function worker(op, O, keys, off) {
  const Q = keys.map(([t, x, y, z, o = {}]) => ({ t, x, y, z, c: 0, dl: 0, dr: 0, lean: 0, yaw: 0, nod: 0, grip: 0, ...o })), l = V(), r = V(); O.add(op.root);
  const at = t => { let i = Q.findIndex(k => k.t > t); if (i < 0) return Q.at(-1); if (!i) return Q[0]; const a = Q[i - 1], b = Q[i], u = soft((t - a.t) / (b.t - a.t)), o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * u; return o; };
  const carry = (o, t) => { const p = at(t); o.position.set(p.x + off[0], p.y + off[1], p.c).applyAxisAngle(UP, p.yaw); o.rotation.y = p.yaw; };
  return { carry, set(t) { const p = at(t), b = Math.sin(t * 1.5), w = Math.sin(t * .55); l.set(p.x + .003 * b, p.y + p.dl + .003 * b, p.c - p.z); r.set(p.x + .003 * b, p.y + p.dr + .004 * b, p.c + p.z); op.set({ l, r, lean: p.lean + .006 * b, yaw: p.yaw, twist: .02 * w, nod: p.nod + .02 * w, look: .05 * w, grip: p.grip }); } };
}
const wrap = (o, ry = 0) => { const g = new T.Group(); o.rotation.y = ry; g.add(o); return g; };

/* ---------- pump cover assembly ---------- */
export async function assemblyCell(stage, cfg, color) {
  const twin = cfg.concept === 'B', S = await start(stage, cfg, color, 'assembly', 'scene-assembly', [[.45, 1.75, 2.2, .05, YL], [-1.72, .1, .05, 1.65, YL], [2.62, .1, .05, 1.65, YL]], [.35, 1.6, .5], 'cap', ['housing', 'cover', 'bolt', 'mountA', 'gripA', twin ? 'spin2' : 'spin1', 'pedestal']), { root, hall, rob, op, L, put, screen, shade, label, arm, lines2 } = S, [hou, cov, bolt, mount, grip, spin, ped] = L, HX = .86;
  put(ped, cfg.dx, 0, 0); rob.root.position.set(cfg.dx, .35, 0); rob.parts[5].add(mount); arm(grip, .10, 0, 45); arm(spin, .10, 0, -45); label(1, 'ASSEMBLY 02');
  const scr = i => { const b = bolt.clone(); b.position.set(Math.cos(i * PI / 3) * .078, 1.025, Math.sin(i * PI / 3) * .078); return b; }, done = () => { const g = new T.Group(), c = cov.clone(); c.position.y = 1.025; c.rotation.z = -PI / 2; g.add(hou.clone(), c, ...[0, 1, 2, 3, 4, 5].map(scr)); return g; };
  const objs = { hOld: done(), hNew: hou.clone(), cover: cov }; for (let i = 0; i < 6; i++) { const b = objs['b' + i] = bolt.clone(); b.home = new T.Matrix4().makeTranslation(HX + Math.cos(i * PI / 3) * .078, 1.025, Math.sin(i * PI / 3) * .078); }
  const move = loose(stage, root, objs), qIn = hou.clone(), qOut = done(); root.add(qIn, qOut); shade(.26, 2.6, HX, .802, 0); shade(.36, .7, .56, .893, -.84);
  // the worker puts pallets with castings on the belt
  const O = new T.Group(), D = .60; put(O, HX + D, 0, -3.0, PI); const cart = await K.model('weld', 'weldcart', S.tint); put(cart, -.02, 0, .84, PI / 2, 0, O); const held = wrap(hou.clone(), PI), next = wrap(hou.clone(), PI), set = wrap(hou.clone(), PI); O.add(held, next, set);
  const y = -PI / 2 - .12, G = { grip: 1 }, W = worker(op, O, [[0, .10, .95, .24], [2.4, .10, .95, .24], [3.4, .50, .95, .19, { yaw: y, lean: .12, nod: .3 }], [4.2, .64, .847, .15, { yaw: y, lean: .26, nod: .34, ...G }], [4.6, .64, .847, .15, { yaw: y, lean: .26, nod: .34, ...G }], [5.6, .40, 1.07, .15, { yaw: y, lean: .02, nod: .2, ...G }], [7.4, .40, 1.07, .15, { nod: .25, ...G }], [8.7, D, .86, .15, { lean: .22, nod: .34, ...G }], [9.2, D, .86, .15, { lean: .22, nod: .34, ...G }], [10.2, D - .06, 1.0, .20, { lean: .14, nod: .3 }], [11.8, .10, .95, .24, { nod: .1 }], [40, .10, .95, .24]], [0, -.86]);
  W.carry(next, 4.3); W.carry(set, 8.9);
  // screens, signs, screw tubes
  const main = view('ASSEMBLY 02', [['Torque', '9.8 Nm'], ['Angle', '64 deg'], ['Cover seat', '0.02 mm']], ['Cover', 'Screws', 'Record', 'Next'], 2, color, torque); screen(1.22, 1.32, -1.20, -.35, .40, .27, main); for (const z of [-.55, .30]) put(K.sticker(.36, .24, main, { lit: false, px: 1000, glow: 1.1 }), -1.664, 1.4725, z - .064, PI / 2);
  for (const [z, n] of [[-1.66, 'CASTING CHECK'], [1.66, 'LEAK TEST']]) put(K.sticker(.52, .07, plate('#23272c', '#f2f4f3', [n])), 1.1825, 1.66, z, PI / 2);
  const tubes = (twin ? [-1, 1] : [0]).map(k => { const h = K.hose(.0065, 'glass'); root.add(h); h.k = k; return h; }), pa = V(), da = V(), pb = V(), db = V();
  const tick = (t, s, tip, prog, F) => { move(t, F); const u = soft(clamp(t / 2.4)); qIn.position.set(HX, 0, -3 + 1.5 * u); qOut.position.set(HX, 0, 1.5 + 1.5 * u); lines2(F, .06, .06);
    for (const h of tubes) { pa.set(-.12, 1.92, -.1 + h.k * .012); da.set(.34, .12, .02); pb.set(.10 - .05 * .707, .05 * .707 + h.k * .055, -.06).applyMatrix4(F[5]); db.set(-1, .5, -.3).transformDirection(F[5]).multiplyScalar(.30); h.set(pa, da, pb, db); }
    W.set(t); held.visible = t > 4.4 && t < 9; if (held.visible) W.carry(held, t); next.visible = t <= 4.4; set.visible = t >= 9; };
  const VIEWS = [['Whole cell', [3.1, 1.9, 2.7], [.55, 1.0, -.25], 1.75], ['Cover and screws', [1.72, 1.52, .82], [.84, 1.03, 0], .30], ['Screw feeder', [1.25, 1.95, .55], [.26, 1.08, -.90], .56], ['Robot', [2.1, 1.5, 1.5], [.36, 1.08, -.05], .80], ['Worker', [2.75, 1.65, -1.35], [1.15, 1.0, -2.95], .95]];
  return { root, hall, rob, tick, views: VIEWS, cam: VIEWS[0][1], look: VIEWS[0][2], fit: VIEWS[0][3], sun: [2.4, 5.0, 2.6], keep: true, hide: () => [] };
}

/* ---------- control board assembly ---------- */
export async function electronicsCell(stage, cfg, color) {
  const dual = cfg.concept === 'B', S = await start(stage, cfg, color, 'electronics', 'scene-electronics', [[2.35, -.9, .05, 3.2, YL]], [.45, 1.30, .25], 'clean', ['board', 'boardDone', 'sink', 'plug1', 'plug2', dual ? 'mountE2' : 'mountE1', 'gripE', 'cartE']), { root, hall, rob, op, L, put, screen, shade, label, arm, lines2 } = S, [bd, bdd, sink, p1, p2, mount, grip, cart] = L;
  rob.root.position.set(cfg.dx, .80, 0); rob.parts[5].add(mount); (dual ? [.036, -.036] : [0]).forEach((s, i) => arm(i ? grip.clone() : grip, .07, s, 0)); label(1, 'BOARD 03');
  const move = loose(stage, root, { pOld: bdd, pNew: bd, e0: sink, e1: p1, e2: sink.clone(), e3: p2 }); shade(1.28, 1.40, .285, .8012, 0);
  const ring = put(new T.Mesh(new T.RingGeometry(.025, .036, 48), new T.MeshBasicMaterial({ color: '#fff' })), .36, .8626, -.22, 0, -PI / 2), glow = put(new T.Sprite(new T.SpriteMaterial({ map: stage.glowMap, color: new T.Color(1.4, 1.5, 1.6), blending: T.AdditiveBlending, depthWrite: false, transparent: true })), .36, .875, -.22); glow.scale.setScalar(.16);
  // the worker checks a finished board and touches the screen
  const O = new T.Group(); put(O, 1.61, 0, -.62, PI); put(cart, -.05, 0, .80, PI / 2, 0, O); const held = wrap(bdd.clone()); O.add(held); const rest = wrap(bdd.clone()); O.add(rest);
  const y = -PI / 2, G = { grip: .8 }, W = worker(op, O, [[0, .32, 1.10, .13, { yaw: 0, nod: .42, ...G }], [3.4, .34, 1.16, .13, { nod: .36, dl: .05, dr: -.05, ...G }], [5, .32, 1.10, .13, { nod: .42, dl: -.04, dr: .04, ...G }], [6.4, .36, 1.27, .13, { yaw: y, nod: .3, ...G }], [7.4, .60, 1.2, .13, { yaw: y, lean: .14, nod: .34, ...G }], [7.9, .60, 1.2, .13, { yaw: y, lean: .14, nod: .34, ...G }], [8.8, .36, 1.27, .16, { yaw: y, nod: .2 }], [9.8, .36, 1.2, .16, { nod: .1 }], [10.5, .60, 1.35, .10, { c: -.02, dl: -.42, nod: .05, lean: .05 }], [10.9, .635, 1.35, .10, { c: -.02, dl: -.42, nod: .05, lean: .05 }], [11.3, .60, 1.33, .06, { c: -.02, dl: -.42, nod: .05, lean: .05 }], [11.7, .635, 1.33, .06, { c: -.02, dl: -.42, nod: .05, lean: .05 }], [12.8, .36, 1.2, .16, { yaw: y / 2, nod: .2 }], [13.5, .60, 1.2, .13, { yaw: y, lean: .14, nod: .34, ...G }], [13.8, .60, 1.2, .13, { yaw: y, lean: .14, nod: .34, ...G }], [40, .32, 1.10, .13, { nod: .42, ...G }]], [.02, .0]); W.carry(rest, 7.6);
  const main = view('BOARD 03', [['Force', '38 N'], ['Pin offset', '0.04 mm'], ['Boards', '1 284']], ['Check', 'Insert', 'Force', 'Next'], 3, color, force); screen(1.02, 1.55, -.62, .25, .30, .21, main); for (const [z, n] of [[1.08, 'PLACEMENT 2'], [-1.08, 'PLACEMENT 1'], [-2.998, 'PRINTER']]) screen(1.11, 1.22, z, 0, .30, .22, view(n, [['Speed', '98 %'], ['Boards', '1 291'], ['Feeders', 'OK']], ['Load', 'Place', 'Check', 'Out'], 4, '#4fb4e6', load));
  put(K.sticker(.30, .05, plate('#23272c', '#f2f4f3', ['PART TRAYS'])), .28, 1.03, -.5865); put(K.sticker(.5, .07, plate(color, '#fff', ['BOARD ASSEMBLY 03'])), .9965, 2.06, 0, PI / 2);
  const tick = (t, s, tip, prog, F) => { move(t, F); lines2(F, .02, .045); const on = s.fx === 'flash'; ring.material.color.setScalar(on ? 5 : 1.1); glow.visible = on; W.set(t); held.visible = t < 7.7 || t > 13.65; rest.visible = !held.visible; if (held.visible) W.carry(held, t); };
  const VIEWS = [['Whole cell', [3.2, 2.05, 1.2], [.46, 1.13, -.04], 1.5], ['Insert parts', [1.12, 1.22, .55], [.48, .87, .0], .19], ['Trays and camera', [.98, 1.35, .35], [.32, .87, -.34], .22], ['Robot', [1.75, 1.5, 1.05], [.24, 1.08, -.05], .50], ['Worker', [2.9, 1.7, .9], [1.45, 1.1, -.80], .92]];
  return { root, hall, rob, tick, views: VIEWS, cam: VIEWS[0][1], look: VIEWS[0][2], fit: VIEWS[0][3], sun: [2.0, 5.0, 2.2], keep: true, hide: () => [glow] };
}

/* ---------- loading two lathes ---------- */
export async function tendingCell(stage, cfg, color) {
  const dual = cfg.concept === 'B', S = await start(stage, cfg, color, 'tending', 'scene-tending', [[1.5, 2.45, 3.0, .05, YL], [1.5, -2.45, 3.0, .05, YL], [4.5, 0, .05, 2.5, YL]], [1.5, 1.5, 0], 'cap', ['blank', 'shaft', 'chuck', 'door', dual ? 'mountH' : 'mountH1', 'gripH', 'pedestal']), { root, hall, rob, op, L, put, screen, shade, label, arm, lines2 } = S, [bl, sh, ch, dr, mount, grip, ped] = L;
  put(ped, cfg.dx, 0, 0); rob.root.position.set(cfg.dx, .45, 0); rob.parts[5].add(mount); if (dual) { arm(grip, .09, 0, 45); arm(grip.clone(), .09, 0, -45); } else arm(grip, .09, 0, 0); label(1, 'LATHES 05');
  const objs = {}; for (const n of ['r0', 'r1', 'r2', 'q1', 'q2', 'q3']) if (dual || n !== 'r0') objs[n] = bl.clone(); for (const n of ['f1', 'f2', 'o1', 'o2']) objs[n] = sh.clone(); const move = loose(stage, root, objs); for (const z of [-.24, .24]) shade(1.2, .13, 1.45, .857, z);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if (i < 4 || i === 4 && j) { const o = sh.clone(); o.position.set(2.77 + i * .096, .963, .14 + j * .10); o.rotation.z = -PI / 2; root.add(o); } shade(.62, .74, 3.01, .8645, 0);
  const sides = [-1, 1].map(k => { const c = put(k < 0 ? ch : ch.clone(), H.cx, H.cy, k * 1.205), d = put(k < 0 ? dr : dr.clone(), H.cx, 1.1, k * (H.wall - .022)); c.scale.z = d.scale.z = k; for (const g of [c, d]) g.traverse(o => { o.castShadow = false; }); return { k, c, d }; });
  // the worker fills the infeed and looks at a finished shaft
  const O = new T.Group(); put(O, 2.98, 0, -1.0, -PI / 2); const held = wrap(bl.clone()), one = wrap(bl.clone()); for (const o of [held, one]) { o.children[0].rotation.set(0, 0, -PI / 2); O.add(o); }
  const G = { grip: 1 }, pick = { c: .02, lean: .24, nod: .4, ...G }, lay = { c: -.30, lean: .22, nod: .3, ...G }, W = worker(op, O, [[0, .12, .95, .24], [4, .12, .95, .24], [5.2, .52, 1.12, .09, { ...pick, grip: 0 }], [6, .56, .985, .045, pick], [6.5, .56, .985, .045, pick], [7.3, .48, 1.16, .045, { ...pick, lean: .1 }], [9, .55, 1.04, .045, lay], [9.6, .60, .99, .045, lay], [10.6, .42, 1.12, .12, { c: -.1, lean: .08, nod: .3 }], [12, .12, .95, .24], [24, .12, .95, .24], [40, .16, 1.0, .2, { nod: .1 }], [60, .12, .95, .24]], [.0, -.02]); W.carry(one, 6.2);
  const main = view('LATHE CELL', [['Lathe 1', '40 s'], ['Lathe 2', '40 s'], ['Parts', '612']], ['Infeed', 'Lathe 1', 'Lathe 2', 'Outfeed'], 3, color, load); for (const k of [-1, 1]) { screen(1.05, 1.24, k * .805, k * PI / 2, .30, .26, view(k < 0 ? 'LATHE 1' : 'LATHE 2', [['Spindle', '1 850 rpm'], ['Feed', '0.25 mm'], ['Load', '46 %']], ['Face', 'Turn', 'Groove', 'Thread'], k < 0 ? 2 : 3, '#4fb4e6', load)); put(K.sticker(.62, .16, plate('#e2e3e1', '#23272c', [k < 0 ? 'LATHE 1' : 'LATHE 2'])), 1.2535, 1.66, k * 1.455, PI / 2); put(K.sticker(.16, .21, warnSign2), 1.2645, 1.33, k * 1.20, PI / 2); }
  for (const z of [-.35, .5]) put(K.sticker(.36, .24, main, { lit: false, px: 1000, glow: 1.1 }), -1.414, 1.4725, z - .064, PI / 2);
  for (const [z, n] of [[-.24, 'IN'], [.24, 'OUT']]) put(K.sticker(.20, .06, plate('#23272c', '#f2f4f3', [n])), 2.6345, 1.178, z, PI / 2);
  const tick = (t, s, tip, prog, F) => { move(t, F); lines2(F, .06, .06); for (const { k, c, d } of sides) { const g = prog.groups[k], T0 = prog.T; let open = 0; for (const o of [-T0, 0, T0]) open = Math.max(open, clamp((t - g[0] - o) / .9) * clamp((g[1] + .9 + o - t) / .9)); d.position.x = H.cx - soft(open) * .6; c.rotation.z = open > 0 ? 0 : t * 9; }
    W.set(t); held.visible = t > 6.3 && t < 9.4; if (held.visible) W.carry(held, t); one.visible = t <= 6.3; };
  const VIEWS = [['Whole cell', [5.0, 2.75, 1.35], [.80, 1.05, -.05], 2.05], ['Lathe door', [1.75, 1.62, .15], [.56, 1.12, -.95], .52], ['Gripper', [2.0, 1.55, .85], [.80, 1.05, -.1], .55], ['Robot', [2.6, 1.7, .9], [.35, 1.15, 0], .95], ['Worker', [4.6, 1.75, .35], [2.85, 1.0, -.6], 1.0]];
  return { root, hall, rob, tick, views: VIEWS, cam: VIEWS[0][1], look: VIEWS[0][2], fit: VIEWS[0][3], sun: [2.6, 5.2, 1.4], keep: true, hide: () => [] };
}
const warnSign2 = (x, w, h) => { x.fillStyle = '#f2bd1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#17191c'; x.fillRect(0, h * .62, w, h * .38); x.beginPath(); x.moveTo(w / 2, h * .07); x.lineTo(w * .76, h * .55); x.lineTo(w * .24, h * .55); x.closePath(); x.fill(); x.fillStyle = '#f2bd1d'; F_(x, h * .34, 800); x.textAlign = 'center'; x.fillText('!', w / 2, h * .515); x.fillStyle = '#fff'; F_(x, h * .125); x.fillText('CLOSE DOOR', w / 2, h * .79); F_(x, h * .085, 500); x.fillText('before turning starts', w / 2, h * .92, w * .92); };
