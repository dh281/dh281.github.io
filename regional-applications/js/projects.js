// Four invented sample projects: the customer request, two concepts each, and the robot program that is timed and animated.
import * as T from 'three';
import { frame, compile, clearance, shifts, ROBOTS } from './engine.js';
const V = (x, y, z) => new T.Vector3(x, y, z), DOWN = V(0, -1, 0), D = Math.PI / 180;
// flange to tool point: along the flange, to the side, tilt, then the tool length
export const tcp = (ax, side, deg, len) => new T.Matrix4().makeTranslation(ax, side, 0).multiply(new T.Matrix4().makeRotationZ(deg * D)).multiply(new T.Matrix4().makeTranslation(len, 0, 0));
const dn = (x, y, z, u = V(1, 0, 0)) => frame(V(x, y, z), DOWN, u);
const up = (m, h, dir = V(0, 1, 0)) => m.clone().premultiply(new T.Matrix4().makeTranslation(dir.x * h, dir.y * h, dir.z * h));
const GRIP = .3;
// go above, straight down, close or open, straight up
const visit = (g, name, m, tool, o, grab, h = .12, v = .5, dir) => [
  { g, name: 'Move to ' + name, go: up(m, h, dir), tool },
  { g, name: 'Approach', go: m, tool, lin: 1, v, k: 'handle' },
  { g, name: grab ? 'Close gripper' : 'Open gripper', wait: GRIP, k: 'handle', ev: [{ o, [grab ? 'grab' : 'drop']: 1 }] },
  { g, name: 'Retract', go: up(m, h, dir), tool, lin: 1, v: .7, k: 'handle' }];

/* ---------- 1 assembly ---------- */
const A = { hx: .86, top: 1.0, r: .078 };
function assembly(c) {
  const twin = c.concept === 'B', gr = tcp(.10, 0, 45, .16), sp = tcp(.10, 0, -45, .22);
  const lean = V(-1, 0, 0), tray = dn(.56, .935, -.60, lean), seat = dn(A.hx, A.top + .025, 0, lean), s = [];
  s.push(...visit('Fetch cover', 'cover feeder', tray, gr, 'cover', 1));
  s.push({ g: 'Place cover', name: 'Move to housing', go: up(seat, .1), tool: gr },
    { g: 'Place cover', name: 'Wait for the next housing', until: (_, t) => Math.max(t, 2.6) },
    { g: 'Place cover', name: 'Set cover on the pins', go: seat, tool: gr, lin: 1, v: .15, k: 'process' },
    { g: 'Place cover', name: 'Open gripper', wait: GRIP, k: 'handle', ev: [{ o: 'cover', drop: 1 }] },
    { g: 'Place cover', name: 'Retract', go: up(seat, .12), tool: gr, lin: 1, v: .7, k: 'handle' });
  const n = twin ? 3 : 6, order = twin ? [0, 1, 5] : [0, 3, 1, 4, 2, 5];
  for (const i of order.slice(0, n)) {
    const an = i * 60 * D, u = V(Math.cos(an), 0, Math.sin(an));
    const p = twin ? V(A.hx, A.top + .035, 0) : V(A.hx + u.x * A.r, A.top + .035, u.z * A.r), m = frame(p, DOWN, twin ? u : V(1, 0, 0));
    const g = twin ? `Screws ${Math.min(i, (i + 3) % 6) + 1} and ${Math.max(i, (i + 3) % 6) + 1}` : `Screw ${i + 1}`;
    s.push({ g, name: 'Move above', go: up(m, .05), tool: sp }, { g, name: 'Engage', go: m, tool: sp, lin: 1, v: .2, k: 'process' },
      { g, name: 'Drive to torque', wait: 2.4, k: 'process', fx: 'screw', ev: (twin ? [i, (i + 3) % 6] : [i]).map(j => ({ o: 'b' + j, vis: 1 })) },
      { g, name: 'Retract', go: up(m, .05), tool: sp, lin: 1, v: .5, k: 'handle' });
  }
  return { steps: s, home: { g: 'Return', go: up(tray, .22), tool: gr, q: [.8, 1.7, -1.7, 0, -1, 0] },
    init: { hOld: V(A.hx, 0, 0), hNew: V(A.hx, 0, -1.5), cover: tray.clone().premultiply(new T.Matrix4().makeTranslation(-.0, 0, -.3)) },
    start: [{ o: 'hOld', by: V(0, 0, 1.5), dur: 2.4 }, { o: 'hNew', by: V(0, 0, 1.5), dur: 2.4 }, { o: 'cover', by: V(0, 0, .3), dur: .5 }],
    hidden: ['b0', 'b1', 'b2', 'b3', 'b4', 'b5'], per: 1,
    boxes: [[A.hx - .14, 0, -1.6, A.hx + .14, .80, 1.6], [A.hx - .1, .8, -.1, A.hx + .1, A.top, .1], [.4, 0, -1.0, .72, .90, -.48]] };
}
/* ---------- 2 electronics ---------- */
export const PCB = { x: .50, y: .845, sites: [[-.055, -.075], [.05, -.075], [-.055, .06], [.05, .06]] };
function electronics(c) {
  const dual = c.concept === 'B', a = tcp(.07, dual ? .036 : 0, 0, .12), b = tcp(.07, -.036, 0, .12);
  const s = [], init = {}, start = [{ o: 'pOld', by: V(0, 0, .9), dur: 1.6 }, { o: 'pNew', by: V(0, 0, .9), dur: 1.6 }];
  init.pOld = V(PCB.x, PCB.y, 0); init.pNew = V(PCB.x, PCB.y, -.9);
  const H = [.03, .02, .03, .02], tray = i => dn(.17 + i * .075, .875 + H[i], -.40), site = i => dn(PCB.x + PCB.sites[i][0], PCB.y + .006 + H[i], PCB.sites[i][1]);
  for (let i = 0; i < 4; i++) { init['e' + i] = up(tray(i), .16, V(0, 0, -1)); start.push({ o: 'e' + i, by: V(0, 0, .16), dur: .5 }); }
  const cam = dn(.36, .985, -.22);
  const pick = (i, t, g) => visit(g, 'tray', tray(i), t, 'e' + i, 1, .07, .35);
  const look = (t, g) => [{ g, name: 'Move over camera', go: cam, tool: t }, { g, name: 'Check position from below', wait: .35, k: 'process', fx: 'flash' }];
  const put = (i, t, g) => [{ g, name: 'Move to board', go: up(site(i), .06), tool: t }, { g, name: 'Wait for the next board', until: (_, x) => Math.max(x, 1.7) },
    { g, name: 'Align', go: up(site(i), .012), tool: t, lin: 1, v: .25, k: 'handle' }, { g, name: 'Insert with force control', go: site(i), tool: t, lin: 1, v: .02, k: 'process' },
    { g, name: 'Confirm seating force', wait: .5, k: 'process', ev: [{ o: 'e' + i, drop: 1 }] }, { g, name: 'Retract', go: up(site(i), .06), tool: t, lin: 1, v: .4, k: 'handle' }];
  if (dual) for (const [i, j] of [[0, 1], [2, 3]]) s.push(...pick(i, a, `Pick ${i + 1} and ${j + 1}`), ...pick(j, b, `Pick ${i + 1} and ${j + 1}`),
    ...look(a, `Check ${i + 1} and ${j + 1}`), ...look(b, `Check ${i + 1} and ${j + 1}`), ...put(i, a, `Insert ${i + 1} and ${j + 1}`), ...put(j, b, `Insert ${i + 1} and ${j + 1}`));
  else for (let i = 0; i < 4; i++) s.push(...pick(i, a, `Pick part ${i + 1}`), ...look(a, `Check part ${i + 1}`), ...put(i, a, `Insert part ${i + 1}`));
  return { steps: s, home: { g: 'Return', go: up(tray(0), .12), tool: a, q: [1, 1.8, -1.8, 0, -1, 0] }, init, start, hidden: [], per: 1,
    boxes: [[PCB.x - .13, .8, -.9, PCB.x + .13, .84, .9], [.12, .8, -.56, .46, .865, -.34], [.31, .8, -.27, .41, .88, -.17]] };
}
/* ---------- 3 welding ---------- */
export const W = { x: .92, cx: 1.42, y: .82, ux: .10, seam: .12, gap: .025 };
function welding(c) {
  const turn = c.concept === 'B', t = tcp(.24, 0, -35, .17), s = [], y = W.y + .012;
  if (turn) s.push({ g: 'Swap part', name: 'Table turns', wait: 3.6, k: 'wait' });
  else s.push({ g: 'Swap part', name: 'Operator unloads and loads', wait: 32, k: 'wait' });
  const at = (side, z) => frame(V(W.x + side * (W.ux + .007), y, z), V(-side * .72, -.69, 0), DOWN);
  const seams = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
  seams.forEach(([sd, h], i) => {
    const z0 = sd < 0 ? (h < 0 ? -W.gap / 2 - W.seam : W.gap / 2) : (h > 0 ? W.gap / 2 + W.seam : -W.gap / 2), z1 = z0 + (sd < 0 ? W.seam : -W.seam), g = `Seam ${i + 1}`, off = V(sd * .05, .09, 0);
    const P = at(sd, z0), Q = at(sd, z1), lift = m => m.clone().premultiply(new T.Matrix4().makeTranslation(off.x, off.y, 0));
    s.push({ g, name: 'Move to seam', go: lift(P), tool: t }, { g, name: 'Approach', go: P, tool: t, lin: 1, v: .3, k: 'handle' }, { g, name: 'Strike arc', wait: .5, k: 'process', fx: 'arc' },
      { g, id: 'w' + i, name: 'Weld', go: Q, tool: t, lin: 1, v: .012, k: 'process', fx: 'arc' }, { g, name: 'Fill crater', wait: .4, k: 'process', fx: 'arc' }, { g, name: 'Retract', go: lift(Q), tool: t, lin: 1, v: .5, k: 'handle' });
  });
  const hx = .52, hz = -.62, clean = frame(V(hx, 1.02, hz), DOWN, V(1, 0, 0));
  s.push({ g: 'Clean torch', name: 'Move to cleaning station', go: up(clean, .1), tool: t }, { g: 'Clean torch', name: 'Approach', go: clean, tool: t, lin: 1, v: .3, k: 'handle' }, { g: 'Clean torch', name: 'Clean nozzle', wait: 1.5, k: 'handle' }, { g: 'Clean torch', name: 'Retract', go: up(clean, .1), tool: t, lin: 1, v: .5, k: 'handle' });
  return { steps: s, home: { g: 'Return', go: dn(.66, 1.25, -.2), tool: t, q: [0, 1.9, -1.8, 0, -.6, 0] }, turn, init: {}, start: [], hidden: [], per: 1,
    boxes: [[W.x - .22, 0, -.26, W.x + .22, .80, .26], [W.x - .1, .8, -.14, W.x - .09, .95, .14], [W.x + .09, .8, -.14, W.x + .1, .95, .14], [hx - .06, 0, hz - .06, hx + .06, .92, hz + .06]] };
}
/* ---------- 4 material handling ---------- */
export const H = { cx: .52, cy: 1.08, z: 1.12, wall: .86, mach: 40, ox: [.24, .80], oy: [.78, 1.42] };
function handling(c) {
  const dual = c.concept === 'B', a = dual ? tcp(.09, 0, 45, .15) : tcp(.09, 0, 0, .16), b = tcp(.09, 0, -45, .15), s = [];
  const chuck = k => frame(V(H.cx, H.cy, k * H.z), V(0, 0, k), V(0, 1, 0)), out = k => V(0, 0, -k);
  const inP = dn(.98, .955, -.24), outP = dn(.98, .955, .24, V(-1, 0, 0)), ENTER = .42;
  const enter = (k, t, o, grab, g) => [{ g, name: 'Move to door', go: up(chuck(k), ENTER, out(k)), tool: t }, { g, name: 'Enter machine', go: chuck(k), tool: t, lin: 1, v: .8, k: 'handle' },
    { g, name: grab ? 'Grip part, open chuck' : 'Close chuck, release', wait: .8, k: 'handle', ev: [{ o, [grab ? 'grab' : 'drop']: 1 }] }, { g, name: 'Leave machine', go: up(chuck(k), ENTER, out(k)), tool: t, lin: 1, v: .9, k: 'handle', id: grab ? 'out' + k : 'load' + k }];
  const STEP = .35, after = (l, names, dx) => { l.at(-1).ev = names.map(o => ({ o, by: V(dx, 0, 0), dur: .9 })); return l; }, inn = ['r1', 'r2', 'q1', 'q2', 'q3'], outq = ['o1', 'o2'];
  const drop = (o, t, g) => { outq.push(o); return after(visit(g, 'outfeed', outP, t, o, 0, .16, .5), [...outq], STEP); };
  const pick = (o, t, g) => { inn.splice(inn.indexOf(o), 1); return after(visit(g, 'infeed', inP, t, o, 1, .16, .5), [...inn], -STEP); };
  const end = (segs, id) => segs.find(x => x.id === id).t1;
  const door = (k, g) => ({ g, name: 'Door opens', wait: 1, k: 'wait' });
  const serve = (k, fin, raw, next, tag) => {
    const g = `Lathe ${tag}: change part`, h = `Lathe ${tag}: conveyors`;
    if (dual) { s.push(door(k, g), ...enter(k, a, fin, 1, g), ...enter(k, b, raw, 0, g)); s.push(...drop(fin, a, h), ...pick(next, b, h)); }
    else s.push(door(k, g), ...enter(k, a, fin, 1, g), ...drop(fin, a, h), ...pick(raw, a, h), ...enter(k, a, raw, 0, g));
  };
  const doorPose = k => ({ g: `Wait for lathe ${k < 0 ? 1 : 2}`, name: 'Wait at the door', go: up(chuck(k), ENTER, out(k)), tool: a });
  if (dual) serve(-1, 'f1', 'r0', 'r1', 1); else serve(-1, 'f1', 'r1', 0, 1);
  s.push(doorPose(1), { g: 'Wait for lathe 2', name: 'Lathe 2 still cutting', until: (sg, t) => Math.max(t, (H.mach + end(sg, 'load-1')) / 2) });
  if (dual) serve(1, 'f2', 'r1', 'r2', 2); else serve(1, 'f2', 'r2', 0, 2);
  s.push({ ...doorPose(-1), start: true }, { g: 'Wait for lathe 1', name: 'Lathe 1 still cutting', until: (sg, t) => Math.max(t, H.mach + end(sg, 'load-1')) });
  const init = { f1: chuck(-1), f2: chuck(1), r1: inP.clone() };
  ['r2', 'q1', 'q2', 'q3'].forEach((n, i) => init[n] = up(inP, STEP * (i + 1), V(1, 0, 0))); ['o1', 'o2'].forEach((n, i) => init[n] = up(outP, STEP * (i + 1), V(1, 0, 0)));
  if (dual) init.r0 = { tool: b };
  const w = (k) => [[k * H.wall, k * 1.95]].map(([p, q]) => [Math.min(p, q), Math.max(p, q)])[0], boxes = [];
  for (const k of [-1, 1]) { const [z0, z1] = [Math.min(k * H.wall, k * (H.wall + .06)), Math.max(k * H.wall, k * (H.wall + .06))];
    boxes.push([-.1, 0, z0, H.ox[0], 1.8, z1], [H.ox[1], 0, z0, 1.25, 1.8, z1], [H.ox[0], 0, z0, H.ox[1], H.oy[0], z1], [H.ox[0], H.oy[1], z0, H.ox[1], 1.8, z1]); }
  boxes.push([.85, 0, -.36, 2.1, .85, .36]);
  return { steps: s, home: doorPose(-1), homeQ: [1.2, 1.9, -1.9, 0, 0, 0], init, start: [], hidden: [], per: 2, boxes, dual };
}

export const PROJECTS = [
  { id: 'assembly', build: assembly, tab: 'Assembly', title: 'Pump cover assembly', customer: 'Harbor Pump Works', part: 'Cast housing, cover, six M6 screws', ped: .35, mass: { A: 6.5, B: 9 }, size: 'M', dx: 0, need: 150, speed: 1, eff: .9,
    ask: 'We set the cover and drive six screws by hand. Torque records are missing for some units, and we cannot keep a third person on this station.',
    questions: ['Is the housing located on pins or only against a stop?', 'What torque and angle records must be kept, and for how long?', 'Are the covers delivered in trays or loose?'],
    concepts: { A: ['One screwdriver', 'Gripper and one spindle on one tool'], B: ['Two screwdrivers', 'Gripper and two spindles, opposite screws together'] },
    point: 'Two spindles pull the cover down evenly, because opposite screws tighten together.',
    trial: 'set 50 covers from their real trays and record the torque of every screw', risks: [['Cover trays bend and parts sit unevenly', 'Test 50 covers from real trays'], ['Screw feed for M6 with washer', 'Trial with the screw feeder supplier'], ['Mixed housing variants on one line', 'Customer confirms the variant list']] },
  { id: 'electronics', build: electronics, tab: 'Electronic assembly', title: 'Control board assembly', customer: 'Brightline Controls', part: 'Circuit board, two heat sinks, two connectors', ped: .80, mass: { A: 1.1, B: 1.9 }, size: 'S', dx: 0, need: 215, speed: 1, eff: .9,
    ask: 'Tall parts are still pressed in by hand after the placement line. We see bent pins, and the line waits for this station.',
    questions: ['What insertion force can the board and the pins take?', 'How much does the position of a part in the tray vary?', 'Which static protection rules apply to tool and trays?'],
    concepts: { A: ['One gripper', 'Pick, check and insert one part at a time'], B: ['Two grippers', 'Pick two parts, check both, insert both'] },
    point: 'A camera looks at the pins from below before each insertion, and force control stops the press before a pin bends.',
    trial: 'insert 100 of their connectors and check every pin', risks: [['Pin position varies between suppliers', 'Measure 100 connectors per supplier'], ['Board bends under the insertion force', 'Support pins under the board, press trial'], ['Static discharge', 'Conductive gripper fingers, checked by the customer']] },
  { id: 'welding', build: welding, tab: 'Welding', title: 'Bracket welding', customer: 'Palmetto Frame Co.', part: 'Base plate and two uprights, four 120 mm seams', ped: .30, mass: { A: 4.5, B: 4.5 }, size: 'M', dx: 0, need: 52, speed: 3, eff: .88,
    ask: 'We are short of welders. The seams are simple, but quality changes from shift to shift. One operator should be able to run the cell.',
    questions: ['How large is the gap between the parts, worst case?', 'Are the plates clean, oiled or coated?', 'Who checks the seams, and against which standard?'],
    concepts: { A: ['Fixed table', 'The robot waits while the operator changes the part'], B: ['Turntable, two stations', 'The operator loads one side while the robot welds the other'] },
    point: 'The turntable moves loading behind a screen, so the arc keeps burning while the operator works safely.',
    trial: 'weld 20 of their brackets, cut them and check the seams', risks: [['Gaps between plates are larger than drawn', 'Weld 20 customer parts, cut and check the seams'], ['Fixture access for the torch', 'Review the clamp positions in 3D'], ['Welding smoke', 'Customer provides the extraction data']] },
  { id: 'handling', build: handling, tab: 'Material handling', title: 'Loading two lathes', customer: 'Tidewater Machining', part: 'Steel shaft blank, 4 kg', ped: .45, mass: { A: 9, B: 15 }, size: 'M', dx: 0, need: 136, speed: 3, eff: .92,
    ask: 'Two lathes stand still whenever the operator is busy elsewhere. We want both running through breaks and into the evening.',
    questions: ['How long is the real cutting time, and does it vary?', 'Can the doors and chucks be controlled from outside?', 'How do chips and coolant leave the chuck?'],
    concepts: { A: ['One gripper', 'Take the finished part away, then fetch a new blank'], B: ['Two grippers', 'Arrive with a blank, swap at the machine'] },
    point: 'The lathe sets the pace. The gripper decides how long the lathe stands still between two parts.',
    trial: 'load their blanks into a chuck with chips and coolant', risks: [['Chips stay in the chuck', 'Air blast and a seat check in the program'], ['No signals from the older lathe', 'Controls check on site before the quotation'], ['Blanks are cut to different lengths', 'Measure 30 blanks from two deliveries']] },
];

const cache = new Map();
export function study(P, cfg) {
  const key = P.id + cfg.size + cfg.concept + cfg.dx.toFixed(2); if (cache.has(key)) return cache.get(key);
  const R = ROBOTS[cfg.size], base = new T.Matrix4().makeTranslation(-.0 + cfg.dx, P.ped, 0), b = P.build(cfg);
  b.home.q = b.home.q || b.homeQ || [0, 1.6, -1.6, 0, 0, 0];
  const prog = compile(R, base, b.steps, b.home), C = clearance(R, base, prog, b.boxes), cyc = prog.T / b.per;
  const design = 3600 / P.need * P.eff, use = Math.max(...prog.pts.map(p => p.use)), margin = Math.min(...prog.pts.map(p => p.margin)), load = P.mass[cfg.concept] / R.pay, sh = shifts(prog.T, b.per);
  const grade = (v, good, okay) => v ? (good ? 2 : okay ? 1 : 0) : 0;
  const checks = [
    { id: 'time', name: 'Cycle time', val: `${cyc.toFixed(1)} s, limit ${design.toFixed(1)} s`, s: cyc <= design * .95 ? 2 : cyc <= design ? 1 : 0, no: 'The cycle is too slow for the requested rate.', mid: 'The cycle fits, with less than 5% spare time.' },
    { id: 'reach', name: 'Reach', val: `${Math.round(Math.min(use, 9.99) * 100)}% of the arm length used`, s: prog.bad ? 0 : use <= .93 ? 2 : 1, no: `${prog.bad} position${prog.bad > 1 ? 's' : ''} cannot be reached in the needed tool angle.`, mid: 'The arm is almost stretched at the farthest point.' },
    { id: 'joints', name: 'Joint range left', val: margin < 0 ? 'A joint passes its limit' : `${Math.round(margin)}° at the tightest joint`, s: margin >= 10 ? 2 : margin >= 0 ? 1 : 0, no: 'A joint passes its limit.', mid: 'One joint ends close to its limit.' },
    { id: 'clear', name: 'Clearance', val: C.min < 0 ? 'The arm touches equipment' : `${Math.round(C.min * 1000)} mm at the closest point`, s: C.min >= .05 ? 2 : C.min >= .015 ? 1 : 0, no: 'The arm hits equipment on its way.', mid: 'The arm passes equipment closer than 50 mm.' },
    { id: 'load', name: 'Load', val: `${P.mass[cfg.concept]} kg of ${R.pay} kg`, s: load <= .85 ? 2 : load <= 1 ? 1 : 0, no: 'Tool and part are too heavy for this robot.', mid: 'Tool and part use more than 85% of the rated load.' },
  ];
  const worst = Math.min(...checks.map(c => c.s)), kinds = { move: 0, handle: 0, process: 0, wait: 0 }; for (const s of prog.segs) kinds[s.k] += s.t1 - s.t0;
  const groups = []; for (const s of prog.segs) { const l = groups.at(-1); if (l && l.g === s.g) { l.t1 = s.t1; l.segs.push(s); } else groups.push({ g: s.g, t0: s.t0, t1: s.t1, segs: [s] }); }
  const out = { R, base, b, prog, C, cyc, design, use, margin, load, checks, worst, kinds, groups, sh, need8: P.need * 8, rate: 3600 / cyc };
  cache.set(key, out); return out;
}
