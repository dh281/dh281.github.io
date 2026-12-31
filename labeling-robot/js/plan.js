// The last three moving pictures: the plan, a day at the cell, and the role over time.
// Plan, routine and board are samples written for this page. Only the roles, the team size and the 40 units are real.
import { CFG, CODES, makeParcel, freeSpots, moveTime, toolAt, rng } from 'app/engine';
import { INK, RED, GREEN, FLOOR, TAU, calm, $, clamp, mix, soft, join, look, cam, P, flat, plane, rect, path, grad, solid, tube, shade, text, tag, codeLabel, TONES, parcel, belt, person, column, hall, robotBase, printer, robotArm, idle, outline, say, press, show } from 'app/kit';

let g, W, H, ratio; join((...now) => { [g, W, H, ratio] = now; });      // the picture being drawn now
const pics = {}, BLUE = '#1d6fa3', AMBER = '#e2a012', DOWN = { x: 0, y: 0, z: -1 }, VEST = ['#e8622a', '#c9d32c'], SKIN = ['#8a5a3c', '#d2a07a', '#b57f58', '#c68d63'];
const F = { x0: -1.3, x1: 1.5, y: -1.72, gx: -0.75, gw: 0.8 }, HOME = { pos: { x: 0.05, y: -0.58, z: 0.86 }, dir: DOWN }, HAND = 2.5;      // fence, parked arm, place where a person labels
const at = (dx, dy, fn) => { const o = [cam.cx, cam.cy]; [cam.cx, cam.cy] = P(dx, dy, 0); fn(); [cam.cx, cam.cy] = o; };
const appear = (k, fn) => { if (k <= 0) return; const a = g.globalAlpha, y = cam.cy; g.globalAlpha = a * clamp(k * 2); cam.cy -= (1 - soft(k)) * 46; fn(); cam.cy = y; g.globalAlpha = a; };

/* ---------- parts of the cell ---------- */
function wire(a, b, top = 1.15) {                     // one piece of fence between two posts
  g.strokeStyle = 'rgba(60,74,74,.5)'; g.lineWidth = Math.max(0.7, cam.S * 0.006); const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.13)); g.beginPath();
  for (let i = 0; i <= n; i++) { const x = mix(a[0], b[0], i / n), y = mix(a[1], b[1], i / n), p = P(x, y, FLOOR + 0.12), q = P(x, y, top); g.moveTo(...p); g.lineTo(...q); } for (let i = 0; i <= 6; i++) { const z = mix(FLOOR + 0.12, top, i / 6), p = P(...a, z), q = P(...b, z); g.moveTo(...p); g.lineTo(...q); } g.stroke();
  g.strokeStyle = '#e2a91c'; g.lineWidth = Math.max(1.4, cam.S * 0.022); for (const z of [FLOOR + 0.12, top]) { path([P(...a, z), P(...b, z)]); g.stroke(); }
}
const post = (x, y) => solid(x, y, FLOOR, 0.07, 0.07, 1.98, '#f0b81e');
function fence(open = 0) {
  const { x0, x1, y, gx, gw } = F, a = gx - gw / 2, b = gx + gw / 2, k = open * 1.5; wire([x0, y], [a, y]); wire([a, y], [a + gw * Math.cos(k), y - gw * Math.sin(k)], 1.05); wire([b, y], [x1, y]); wire([x0, y], [x0, -0.62]); for (const x of [x0, a, b, x1]) post(x, y); wire([x1, y], [x1, -0.62]); post(x0, -0.62); post(x1, -0.62);
  solid(b, y + 0.05, 0.28, 0.12, 0.06, 0.2, '#2a3335', 0, (n, w, h) => { if (n === 'front') { g.fillStyle = open > 0.02 ? AMBER : '#58cf8a'; g.beginPath(); g.arc(w / 2, h / 2, 26, 0, TAU); g.fill(); } });
}
function cabinet(x, y, { lamp, blink = 1, open } = {}) {
  shade(x, y, FLOOR, 0.6, 0.45); solid(x, y, FLOOR, 0.5, 0.36, 1.7, '#d3d8d3', 0, (n, w, h) => {
    if (n !== 'front') return; if (open) { rect(30, 60, w - 60, h - 140, '#3b4749'); for (let i = 0; i < 5; i++) { rect(56, 130 + i * 260, w - 112, 120, ['#aeb8b5', '#dfe4e1', '#8fa0a0'][i % 3]); for (let k = 0; k < 7; k++) rect(66 + k * 48, 150 + i * 260, 26, 60, k % 3 ? '#5d6c6a' : '#58cf8a'); g.lineWidth = 9; ['#c8432f', '#2b6fa8', '#d9a21b'].forEach((c, k) => { g.strokeStyle = c; g.beginPath(); g.moveTo(90 + k * 90, 250 + i * 260); g.quadraticCurveTo(140 + k * 60, 330 + i * 260, 120 + k * 100, 390 + i * 260); g.stroke(); }); } }
    else { rect(28, 28, w - 56, h - 90, 'rgba(255,255,255,.35)'); rect(90, 220, w - 180, 210, '#0f2b33'); rect(112, 250, 180, 20, '#7fd6ff'); rect(112, 296, 120, 20, '#58cf8a'); rect(112, 342, 220, 20, '#7fd6ff'); rect(w - 74, 760, 22, 170, '#59655f'); }
  });
  if (lamp !== undefined) { tube(x, y, FLOOR + 1.7, FLOOR + 1.84, 0.022, '#6d7a78'); [['blue', '#2f8fd0', '#33485a'], ['green', '#35c46e', '#35513f'], ['amber', '#ffb52e', '#5d5136'], ['red', '#ff4a35', '#5c3833']].forEach(([n, on, off], i) => { const z = FLOOR + 1.84 + i * 0.105, lit = n === lamp && blink > 0.5; if (lit) { const [a, b] = P(x, y, z + 0.05), r = cam.S * 0.34, q = g.createRadialGradient(a, b, 1, a, b, r); q.addColorStop(0, on + 'aa'); q.addColorStop(1, on + '00'); rect(a - r, b - r, 2 * r, 2 * r, q); } tube(x, y, z, z + 0.095, 0.05, lit ? on : off); }); }
}
const camPost = x => { shade(x, -0.66, FLOOR, 0.3, 0.3); solid(x, -0.66, FLOOR, 0.09, 0.09, 1.26 - FLOOR, '#5f6c6a'); };
function camHead(x, z, on = 1) {                      // the 3D camera and its light on the belt
  if (on > 0) { const eye = P(x, 0, 1.12), l = P(x, -0.44, z), r = P(x, 0.44, z); g.fillStyle = grad(0, eye[1], 0, r[1], `rgba(29,143,196,${0.38 * on})`, `rgba(29,143,196,${0.08 * on})`); path([eye, l, r], true); g.fill(); g.strokeStyle = `rgba(13,127,181,${0.9 * on})`; g.lineWidth = 2; path([l, r]); g.stroke(); }
  solid(x, -0.32, 1.2, 0.07, 0.76, 0.06, '#5f6c6a'); solid(x, 0, 1.08, 0.2, 0.13, 0.13, '#2a3335', 0, (n, w, h) => { if (n === 'front') { rect(14, h - 34, w - 28, 14, '#1d8fc4'); rect(14, 14, 40, 8, '#58cf8a'); } });
}
function crate(x, y, L = 0.9, T = 0.7) { shade(x, y, FLOOR, L, 0.7); solid(x, y, FLOOR + 0.1, L, 0.7, T, '#c8a06a', 0, (n, w, h) => { g.fillStyle = 'rgba(90,58,24,.35)'; for (let i = 1; i < 6; i++) n === 'top' ? rect(i * w / 6, 0, 8, h) : rect(0, i * h / 6, w, 8); if (n !== 'top') { rect(0, 0, 60, h, 'rgba(120,82,40,.5)'); rect(w - 60, 0, 60, h); } }); solid(x, y, FLOOR, L, 0.6, 0.1, '#8d6a3e'); }

/* ---------- parcels riding through a working cell ---------- */
const SIZES = [[0.46, 0.34, 0.24, 'box'], [0.32, 0.26, 0.1, 'soft'], [0.36, 0.32, 0.36, 'box'], [0.28, 0.22, 0.12, 'box'], [0.5, 0.36, 0.18, 'box'], [0.4, 0.3, 0.11, 'soft'], [0.3, 0.28, 0.28, 'box']];
function line(seed, v = 0.42, gap = 2.45) {           // the same meeting rule as in the engine, with room between the parcels
  const R = rng(seed), L = { v, t: 0, list: [], arm: true, feed: true, cam: true, now: null, ready: 0, code: null, turn: 0, robot: 0, hand: 0, camX: -1.9, want: null }; let id = 0, next = 0;
  L.add = x => { const s = SIZES[id % SIZES.length], p = makeParcel(R, id, L.want || (s[3] === 'soft' ? 'soft' : 'box')); if (!L.want) Object.assign(p, { L: s[0], W: s[1], H: s[2] }); L.want = null; p.yaw = R.r(-0.16, 0.16); p.y = R.r(-0.05, 0.05); p.code = CODES[id % 4]; p.old = { u: -p.L * 0.2, w: p.W * 0.14, l: Math.min(0.15, p.L * 0.45), b: Math.min(0.1, p.W * 0.4) }; p.x = x; id++; L.list.push(p); return p; };
  L.fill = x1 => { for (let x = x1; x > -3.4; x -= v * gap) { const p = L.add(x); p.seen = x > L.camX; if (x > 0.1) p.new = spotOf(p), p.by = 'robot'; } next = L.t + gap; };
  const spotOf = p => { const s = freeSpots(p).find(q => q.face === 'top') || { u: p.L * 0.22, w: -p.W * 0.18 }; return { u: s.u, w: s.w }; }, where = (p, s) => ({ x: s.u * Math.cos(p.yaw) - s.w * Math.sin(p.yaw), y: p.y + s.u * Math.sin(p.yaw) + s.w * Math.cos(p.yaw) });
  L.busy = () => !!L.now;
  L.step = dt => {
    L.t += dt; L.turn += dt * 30; for (const p of L.list) p.x += v * dt; L.list = L.list.filter(p => p.x < 3.7);
    if (L.t >= next) { next = Math.max(next + gap, L.t); if (L.feed) L.add(-3.4); }
    for (const p of L.list) {
      if (!p.seen && !p.lost && p.x > L.camX) { if (L.cam) p.seen = true; else p.lost = true; }
      if (p.seen && !p.job && p.kind !== 'mesh' && !p.new && !p.lost) { const s = spotOf(p), w = where(p, s), X = -0.38, T = moveTime({ x: X, y: w.y, z: p.H }, DOWN), tc = L.t + (X - p.x - w.x) / v; p.job = { s, tGo: tc - T, T, X, Y: w.y, Z: p.H, dir: DOWN, v, hop: 0.05, Tback: T * 0.92 }; p.job.tEnd = tc + CFG.press + p.job.Tback; }
      if (p.job && !L.now && !p.new && !p.lost && L.t >= p.job.tGo) { if (L.arm && L.t < p.job.tGo + 0.1) L.now = p; else p.lost = true; }
      if (L.now === p && !p.new && L.t >= p.job.tGo + p.job.T) { p.new = p.job.s; p.by = 'robot'; L.robot++; }
      if (!p.new && p.x > HAND) { p.new = spotOf(p); p.by = 'hand'; L.hand++; }
    }
    if (L.now && L.t >= L.now.job.tEnd) L.now = null;
    const wait = L.list.find(p => p.job && !p.new && !p.lost); L.code = L.now ? (L.now.new ? null : L.now.code) : L.arm && wait ? wait.code : null; L.ready = clamp(L.ready + (L.arm || L.now ? -dt : dt) * 1.4);      // 1 = parked beside the belt
  };
  L.pose = () => { if (L.now) return toolAt(L.now.job, L.t); const a = idle().pos, b = HOME.pos, k = soft(L.ready); return { pos: { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k) }, dir: DOWN }; };
  L.draw = (alpha = 1) => { g.globalAlpha = alpha; for (const p of [...L.list].sort((a, b) => b.x * cam.s - a.x * cam.s)) parcel(p, p.x, p.y, 0); g.globalAlpha = 1; };
  L.seenTop = () => { const p = L.list.find(q => Math.abs(q.x - L.camX) < q.L / 2); return p ? p.H : 0; };
  return L;
}

/* ================= The plan ================= */
const STEPS = [
  ['What must the cell do?', 'Stand at a real belt and measure it: speed, parcels per hour, sizes, gaps, and where the old labels are. These numbers decide everything that follows.', 'the numbers come from the belt and not from a wish, and the people who sort agree with them.'],
  ['Does it fit, and is there enough time?', 'Draw the cell on the floor: what the arm can reach, where the printer stands, where the fence goes, and how far ahead the camera has to look.', 'there is time to think and move, every label spot can be reached, and people have a safe way in.'],
  ['Does the idea work?', 'Build one unit that is easy to change. The engineers stay beside it and send it the worst parcels on purpose.', 'labels land where they should, nothing gets touched, and the reason for every miss is known.'],
  ['Does it work without us?', 'Build the next unit close to the final design and hand it to the people of the site. The engineers watch the numbers and stay away from the buttons.', 'a normal crew runs it through normal shifts, with the roll changes, stops and restarts that come with them.'],
  ['Can someone else build it?', 'Fix one version of everything: drawings, parts list, software, settings, tests, spare parts and training.', 'a team that was not there can build a unit from these papers, and it passes the same test.'],
  ['Does it work everywhere?', 'Install in waves. One wave runs, the next is being installed, and the sites after that are measured. What the first wave shows goes into the next one.', 'each unit has passed its handover test and the site runs it alone.']];
pics.plan = (() => {
  const L = line(3, 0.38, 2.7), wave = line(8), cells = [];
  let s = 0, u = 0, own = false, far = 1.35, t = 0, fresh = true, high0 = 0; L.fill(3); wave.fill(3);
  for (let r = 0; r < 3; r++) for (let c = 2; c >= 0; c--) cells.push({ x: (c - 1) * 6.3, y: (r - 1.12) * 4.3, wave: 2 - r, no: c });
  function words() {
    say('#planQ', STEPS[s][0]); say('#planDo', STEPS[s][1]); say('#planGo', STEPS[s][2][0].toUpperCase() + STEPS[s][2].slice(1)); document.querySelectorAll('[data-step]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.step === s));
    const v = 0.38, time = far / v, X = -0.55, one = 0.35 + 0.06 + moveTime({ x: X, y: 0, z: 0.3 }, DOWN), T = one - 0.41, two = one + T * 0.92 + CFG.press + CFG.pick; say('#oCam', `${far.toFixed(2)} m, ${time.toFixed(1)} s`);
    say('#camOut', time < one ? 'Too close. The parcel is past the robot before the label arrives.' : time < two ? 'Enough for one parcel, but too late when the arm is still busy with the one before.' : `Enough time, even right after another parcel. If the belt speed is 1 percent wrong, the label lands ${(far * 10).toFixed(0)} mm off.`);
  }
  const go = (n, done) => { s = n; u = done ? 5 : 0; words(); };
  function dim(x0, x1, y, z, label, color) {           // a measured line, as on a drawing
    const a = P(x0, y, z), b = P(x1, y, z); g.strokeStyle = color; g.lineWidth = 2; path([a, b]); g.stroke(); for (const [p, q] of [[a, 1], [b, -1]]) { const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (q < 0 ? Math.PI : 0); g.fillStyle = color; path([p, [p[0] + 11 * Math.cos(an - 0.35), p[1] + 11 * Math.sin(an - 0.35)], [p[0] + 11 * Math.cos(an + 0.35), p[1] + 11 * Math.sin(an + 0.35)]], true); g.fill(); path([[p[0], p[1] - 9], [p[0], p[1] + 9]]); g.stroke(); }
    const sz = W < 600 ? 13 : 15; g.font = `600 ${sz}px sans-serif`; const w = g.measureText(label).width + 20, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 22]; m[0] = clamp(m[0], w / 2 + 6, W - w / 2 - 6); g.fillStyle = color; g.beginPath(); g.roundRect(m[0] - w / 2, m[1] - 13, w, 26, 5); g.fill(); text(label, m[0], m[1] + 0.5, { size: sz, color: '#fff', align: 'center' });
  }
  function floorPlan(k) {                              // the layout, drawn on the floor in blue
    const pen = (a, b) => clamp((k - a) / (b - a)); g.globalAlpha = pen(0, 0.3); outline((F.x0 + F.x1) / 2, (F.y - 0.62) / 2, FLOOR + 0.004, F.x1 - F.x0, -0.62 - F.y, 0, BLUE, { fill: 'rgba(29,111,163,.10)', width: 14 }); g.globalAlpha = pen(0.2, 0.5);
    outline(CFG.base.x, CFG.base.y, FLOOR + 0.006, 0.52, 0.5, 0, BLUE, { fill: 'rgba(29,111,163,.25)', width: 10 }); outline(CFG.printer.x, CFG.printer.y, FLOOR + 0.006, 0.42, 0.36, 0, BLUE, { fill: 'rgba(29,111,163,.25)', width: 10 }); outline(1.15, -1.45, FLOOR + 0.006, 0.5, 0.36, 0, BLUE, { fill: 'rgba(29,111,163,.25)', width: 10 }); outline(F.gx, F.y, FLOOR + 0.006, F.gw, 0.12, 0, AMBER, { fill: AMBER, width: 6 }); g.globalAlpha = 1;
  }
  function site(c) {                                   // one place in the rollout picture
    const on = c.wave === 0, half = c.wave === 1, prog = on ? 3 : half ? c.no + 0.4 : 0; shade(0.1, 0.1, FLOOR, 5.4, 1.1, 0, 0.6);
    if (half || on) outline(0.1, -1.17, FLOOR + 0.004, 2.8, 1.1, 0, on ? '#e2a91c' : BLUE, { dash: !on, width: 30 }); else floorPlan(1);
    if (on) { fence(); cabinet(1.15, -1.45, { lamp: 'green' }); robotBase(); printer(); camPost(-1.9); } else if (half) { if (prog > 1) robotBase(); if (prog > 2) { cabinet(1.15, -1.45, { open: true }); printer(); } crate(-0.85, -1.3); if (prog < 2) crate(1.0, -1.3); person(prog > 1 ? 0.55 : -0.05, -0.85, t + c.no, VEST[0], SKIN[c.no], -1); } else person(-1.75 + c.no * 0.5, -1.0, t + c.no, VEST[1], SKIN[c.no], 1);
    belt(-2.6, 2.7, wave.v * t, { legs: false }); for (const p of wave.list) if (p.x > -2.4 && p.x < 2.5) solid(p.x, p.y, 0, p.L, p.W, p.H, TONES[p.id % 6], p.yaw, (n, w, h) => { if (n === 'top' && on && p.new) { rect(w * 0.3, h * 0.3, w * 0.45, h * 0.45, p.code.color); } });
    if (on) { robotArm(wave.pose(), wave.code, wave.turn); camHead(-1.9, 0, 0.6); }
  }
  words();
  return {
    height: () => W < 600 ? 400 : 620, still: 0.1, go(n) { own = true; go(n, !this.it.play); },
    set(k, val) { far = val; own = true; if (s !== 1) go(1); u = 5; words(); },
    draw(dt) {
      t += dt; u += dt; if (!own && u > 8.5 && !calm) go((s + 1) % 6); const b = document.querySelector(`[data-step="${s}"]`); if (b) b.style.setProperty('--p', own || calm ? '100%' : `${clamp(u / 8.5) * 100}%`);
      L.arm = s >= 2; L.cam = s !== 1; L.step(dt); wave.step(dt); if (fresh || s < 2) for (const p of L.list) if (s < 2) p.new = null; fresh = false;
      const phone = W < 600;
      if (s === 5) {
        flat(); g.clearRect(0, 0, W, H); const S = phone ? 34 : Math.min(W / 24, 54), pan = phone && !calm ? Math.sin(t * 0.25) * 90 : 0; look(0.42, 0.62, S, W * (phone ? 0.5 : 0.44) + pan, H * 0.5);
        if (plane([-24, -19.8, FLOOR], [1, 0, 0], [0, 1, 0])) { rect(0, 0, 48000, 39000, grad(0, 0, 0, 39000, '#e9e5da', '#dcd8cc', '#e9e5da')); g.strokeStyle = 'rgba(80,88,84,.16)'; g.lineWidth = 36; for (let i = 0; i <= 48; i += 4) { path([[i * 1000, 0], [i * 1000, 39000]]); g.stroke(); } for (let i = 1; i < 39; i += 4.3) { path([[0, i * 1000], [48000, i * 1000]]); g.stroke(); } flat(); }
        const k = phone ? 13 : 16; cells.forEach(c => { const e = soft((u - (c.wave === 0 ? 0 : c.wave === 1 ? 0.9 : 1.8) - (2 - c.no) * 0.12) * 1.6); if (e > 0) at(c.x, c.y, () => { g.globalAlpha = 1; site(c); }); });
        ['Running', 'Being installed', 'Being measured'].forEach((n, i) => { if (u < 0.6 + i * 0.9) return; const [px, y] = P(phone ? -2.9 : 9.2, (0.88 - i) * 4.3 + (phone ? 0.75 : 0.4), phone ? FLOOR : -0.1), col = [GREEN, AMBER, BLUE][i], tx = phone ? `Wave ${i + 1}` : `Wave ${i + 1}: ${n.toLowerCase()}`; g.font = `600 ${k}px sans-serif`; const w = g.measureText(tx).width + 26, x = clamp(px, 8, W - w - 8); g.fillStyle = col; g.beginPath(); g.roundRect(x, y - 15, w, 30, 5); g.fill(); text(tx, x + 11, y + 0.5, { size: k, color: i === 1 ? INK : '#fff' }); });
        return;
      }
      const high = soft(high0 = clamp(high0 + (s === 1 ? 1 : -1) * (u > 4.9 ? 1 : dt * 1.1))), S = phone ? W / 3.9 : clamp(W / 6.2, 140, 200); look(0.36 - 0.24 * high, 0.5 + 0.76 * high, S, W * (phone ? (s === 3 ? 0.3 : 0.56) : 0.51), H * ((phone ? 0.7 : 0.74) - 0.17 * high)); hall(t, { back: -4.2, people: 0, cages: false, dx: -0.6 });
      const cx = s === 1 ? -0.55 - far : -1.9, k = s === 1 ? clamp(u / 2.4) : s > 1 ? 1 : 0, b0 = s === 2 ? u : 9; if (k > 0) floorPlan(k); L.camX = cx;
      if (s >= 2) appear(b0 * 1.2 - 1.6, () => fence()); if (s >= 2) { appear(b0 * 1.2 - 1, () => cabinet(1.15, -1.45, { open: s === 2, lamp: s === 2 ? undefined : 'green' })); appear(b0 * 1.2, robotBase); appear(b0 * 1.2 - 0.5, printer); }
      if (s === 2) { person(-2.35, -1.25, t, VEST[1], SKIN[1], 1); person(1.95, -1.15, t + 2, VEST[1], SKIN[0], -1); } if (s === 3 || s === 4) person(2.35, -0.95, t, VEST[0], SKIN[2], -1); if (s === 0) person(-0.55, -0.95, t, VEST[1], SKIN[3], 1);
      if (s >= 1) appear(s === 1 ? 1 : b0 * 1.2 - 0.8, () => camPost(cx)); belt(-4.2, 4.2, L.v * t); L.draw(s === 1 ? 0.5 : 1);
      if (s >= 2) appear(b0 * 1.2, () => robotArm(L.pose(), L.code, L.turn)); if (s >= 1) camHead(cx, L.seenTop(), s === 1 ? 0.7 : 1);
      if (s === 0) {
        const a = [...L.list].filter(p => p.x > -1.6 && p.x < (phone ? 1.2 : 2.2)).sort((p, q) => p.x - q.x); for (const p of a) { const [x, y] = P(p.x, p.y, p.H); tag(`${Math.round(p.H / 0.0254)} in tall`, x, y, INK, 20); }
        if (u > 1.2) dim(phone ? -1.2 : -1.6, phone ? 1.0 : 1.6, 0.62, -0.2, phone ? 'How fast? How many an hour?' : 'How fast? How many an hour? How close together?', BLUE);
      }
      if (s === 1) {
        if (u > 1) { g.save(); g.strokeStyle = 'rgba(29,111,163,.75)'; g.fillStyle = 'rgba(29,111,163,.10)'; g.lineWidth = 2; const e = clamp((u - 1) / 1), z = 0.3, r = Math.sqrt((CFG.L1 + CFG.L2 - 0.02) ** 2 - (z + CFG.tool - CFG.shoulderZ) ** 2), pts = [[CFG.base.x, CFG.base.y]]; for (let i = 0; i <= 40 * e; i++) { const a = Math.PI * (0.13 + 0.74 * i / 40); pts.push([CFG.base.x + r * Math.cos(a), CFG.base.y + r * Math.sin(a)]); } path(pts.map(p => P(...p, 0.02)), true); g.fill(); g.setLineDash([8, 6]); g.stroke(); g.restore(); const p = P(0.62, 0.34, 0.02); if (e === 1) tag('What the arm can reach', ...p, BLUE, phone ? 74 : 60); }
        if (u > 2.2) dim(cx, -0.55, 0.62, -0.2, `${far.toFixed(2)} m of belt = ${(far / 0.38).toFixed(1)} s`, BLUE); if (u > 1.6 && !phone) tag('Way in', ...P(F.gx, F.y, FLOOR), AMBER, 40, INK);
      }
      if (s === 2 && u > 2.6 && !phone) tag('Engineers beside it, outside the fence', ...P(1.95, -1.15, FLOOR + 1.78), INK, 16);
      if (s === 3 && u > 0.8) tag(phone ? 'The site runs it' : 'The people of the site run it', ...P(2.35, -0.95, FLOOR + 1.78), GREEN, 16);
      if (s === 4) [['Software and settings', [1.15, -1.27, 0.45], 96], ['Drawings and parts list', [0, -0.98, 0.45], 150], ['Spare parts', [0.74, -1.2, 0.42], 20], ['Test sheet', [-1.9, 0, 1.2], 34], ['Training', [2.35, -0.95, FLOOR + 1.78], 16]].forEach(([n, p, up], i) => { if (u > 0.5 + i * 0.55 && !(phone && (i === 2 || i === 4))) tag(n, ...P(...p), BLUE, phone ? (i ? up * 0.7 : 26) : up); });
    },
  };
})();

/* ================= A day at the cell ================= */
const DAY = [
  { len: 14, cell: 'Knows nothing at first. It drives the arm home, checks fence and light curtain, and takes its first picture. Only then may the arm move over the belt.', man: 'Looks into the cell, closes the gate and presses reset from outside, where the whole cell can be seen.' },
  { len: 12, cell: 'Measures, prints, labels and counts. A slow change in the counters shows a dirty lens or a worn part before it becomes a stop.', man: 'Sorts by color and glances at the lamp now and then.' },
  { len: 19, cell: 'Warns while there is still paper left. The infeed leaves a gap, and the arm waits at the side as long as the hatch is open.', man: 'Changes the roll through a hatch in the fence, without going in.' },
  { len: 19, cell: 'Sees a mesh sack, which gives a label no good surface. It lets the sack pass and says so.', man: 'Gets the sack at the end of the belt and labels it by hand.' },
  { len: 20, cell: 'Finishes the label it has started, parks the arm beside the belt and only then unlocks the gate. The belt keeps moving.', man: 'Asks at the gate, waits for the lock, goes in, clears the fault and closes the gate again. Meanwhile the parcels are labeled by hand.' },
  { len: 16, cell: 'Forgets every parcel it measured before the stop, because it can no longer be sure where they are. It starts with a new picture.', man: 'Checks that nobody is inside and presses reset from outside. The first few parcels still come by unlabeled.' }];
pics.day = (() => {
  let L, ch = 0, c = 0, own = false, t = 0, roll = 0.85, gate = 0, parked = 0, man, lamp, state, side = 0;
  const A = { x: 1.95, y: -2.1 }, G = { x: F.gx, y: -2.2 }, I = { x: F.gx + 0.05, y: -1.15 }, HATCH = { x: 0.62, y: -2.0 };
  const walk = (list, q) => {                          // [time, place] pairs, standing or walking between them
    let i = 0; while (i < list.length - 2 && q > list[i + 1][0]) i++; const [a, p] = list[i], [b, r] = list[i + 1], k = clamp((q - a) / (b - a)), moving = k > 0 && k < 1 && Math.hypot(r.x - p.x, r.y - p.y) > 0.05; return { x: mix(p.x, r.x, k), y: mix(p.y, r.y, k), way: moving ? 'walk' : 'stand', yaw: r.x < p.x - 0.01 ? -1 : 1 };
  };
  function go(n, first) {
    ch = n; c = 0; parked = 0; gate = 0; say('#dayCell', DAY[n].cell); say('#dayMan', DAY[n].man); document.querySelectorAll('[data-day]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.day === n));
    if (n === 0) { const old = L; L = line(6); L.robot = 0; L.hand = 0; L.feed = false; L.arm = false; L.ready = 1; if (old && first) L.robot = 0; }
    else if (L.list.length < 3) { const r = L.robot, h = L.hand; L = line(6); L.fill(3); L.robot = r; L.hand = h; for (let i = 0; i < 160; i++) L.step(0.05); L.robot = r; L.hand = h; }
    L.cam = n !== 0; L.feed = n !== 0; L.arm = n !== 0 && n !== 5; if (n === 5) { for (const p of L.list) if (!p.new) { p.lost = p.x > L.camX; p.job = null; p.seen = false; } if (L.now) L.now = null; L.ready = 1; } if (n === 3) L.want = 'mesh'; if (n !== 2) roll = Math.max(roll, 0.6);
  }
  function rules(dt) {
    c += dt; man = null; lamp = 'green'; state = 'Running';
    if (ch === 0) { L.cam = c > 3.4; L.feed = c > 3.2; L.arm = c > 3.4; if (c < 3.4) { lamp = 'blue'; state = c < 1.8 ? 'Waiting for reset' : 'Reset. Checking the cell'; } else if (!L.robot) state = 'Ready. First parcel on its way'; man = { ...A, way: c < 3.4 ? 'work' : 'stand', yaw: -1 }; }
    if (ch === 1) man = null;
    if (ch === 2) {
      if (c < 10) { roll = Math.min(roll, mix(0.4, 0.12, clamp(c / 9))); lamp = 'amber'; state = 'Label roll low. Change it in the next gap'; } L.feed = c < 0.4 || c > 9; const open = c > 10 && c < 15; L.arm = !(c > 9.3 && c < 15.2); if (open) { lamp = 'amber'; state = 'Hatch open. Arm waits at the side'; roll = c < 12 ? 0 : mix(0, 1, clamp((c - 12) / 0.7)); } else if (c >= 15) roll = Math.max(roll, 1);
      man = walk([[2, A], [6, HATCH], [15.5, HATCH], [18.6, A]], c); if (open) man.way = 'work';
    }
    if (ch === 3) { const m = L.list.find(p => p.kind === 'mesh'); if (m && m.x > L.camX && !m.new) state = 'Mesh sack. Left for a person'; }
    if (ch === 4) {
      L.arm = c < 1.6; if (!L.arm && L.ready >= 1 && !parked) parked = c; const q = parked ? c - parked : -1; gate = q < 0 ? 0 : q < 8.6 ? soft((q - 0.6) / 0.7) : 1 - soft((q - 8.6) / 0.7); lamp = c < 1.2 ? 'green' : 'blue'; state = c < 1.2 ? 'Running' : !parked ? 'Entry asked. Finishing this label' : gate > 0.02 ? 'Stopped. Gate open, someone is inside' : q < 5 ? 'Arm parked. Gate unlocked' : 'Gate closed. Waiting for reset';
      man = q < 0 ? { ...G, way: c < 1.2 ? 'work' : 'stand', yaw: 1 } : walk([[1.4, G], [2.8, I], [6.6, I], [8.2, G], [9.6, G], [13, A]], q); if (q > 2.9 && q < 6.5) man.way = 'work';
    }
    if (ch === 5) { const on = c > 3; L.arm = on; L.cam = on; if (!on) { lamp = 'blue'; state = c < 1.6 ? 'Waiting for reset' : 'Reset. Checking the cell'; } else if (L.list.some(p => p.lost && !p.new && p.x > -1.9)) state = 'Running. Old parcels pass, new ones are measured'; man = { ...A, way: c < 3 ? 'work' : 'stand', yaw: -1 }; }
    if (ch === 1 || ch === 3) roll = Math.max(0.35, roll - dt * 0.004);
  }
  go(0);
  return {
    get line() { return L; },                         // for tests
    height: () => W < 600 ? 430 : 640, still: 6, go(n) { own = true; go(n); if (!this.it.play) for (let i = 0; i < [120, 60, 230, 210, 130, 90][n]; i++) { rules(0.05); L.step(0.05); } },
    draw(dt) {
      t += dt; rules(dt); L.step(dt); if (c > DAY[ch].len) own ? (ch === 1 || go(ch === 4 ? 5 : 1)) : go(ch === 5 ? 1 : ch + 1);
      const b = document.querySelector(`[data-day="${ch}"]`); if (b) b.style.setProperty('--p', own && ch === 1 ? '100%' : `${clamp(c / DAY[ch].len) * 100}%`);
      say('#dayState', state); say('#nRobot', String(L.robot)); say('#nHand', String(L.hand)); const l = $('#lamp'); if (l) l.style.setProperty('--c', { green: '#35c46e', amber: '#ffb52e', blue: '#2f8fd0', red: '#ff4a35' }[lamp]);
      const phone = W < 600, S = phone ? W / 3.9 : clamp(W / 6.2, 140, 200), aim = phone ? [-0.3, 0, 0, c < 8 ? 0.4 : -1.1, 0.15, -0.6][ch] : 0; side = dt ? side + (aim - side) * (1 - Math.exp(-dt * 2)) : aim; look(0.36, 0.5, S, W * (phone ? 0.52 : 0.49) + side * S * 0.8, H * (phone ? 0.7 : 0.74)); hall(t, { back: -4.2, people: 0, cages: false, dx: -0.6 });
      const draw = () => man && person(man.x, man.y, t, VEST[1], SKIN[1], man.yaw, man.way), inside = man && man.y > F.y + 0.05; if (!inside) draw(); fence(gate); cabinet(1.15, -1.45, { lamp, blink: lamp === 'green' ? 1 : Math.sin(t * 5) > -0.4 ? 1 : 0 }); if (inside) draw(); robotBase(); printer(); if (roll > 0.03) tube(CFG.printer.x + 0.14, CFG.printer.y - 0.1, 0.32, 0.42, 0.04 + 0.075 * roll, '#fdfcf6');
      const busy = L.list.some(p => !p.new && p.x > 1.5); person(2.75, -0.86, busy ? t * 2 : t, VEST[0], SKIN[2], -1, busy ? 'work' : 'stand'); camPost(-1.9); belt(-4.2, 4.2, L.v * t); L.draw(); robotArm(L.pose(), L.code, L.arm || L.now ? L.turn : 0); camHead(-1.9, L.seenTop(), L.cam ? 1 : 0);
      const top = p => P(p.x, p.y, p.H); if (ch === 3) { const m = L.list.find(p => p.kind === 'mesh'); if (m && m.x > -1.8 && m.x < 3.1) tag(m.new ? 'Labeled by hand' : 'Not for the robot', ...top(m), m.new ? GREEN : RED); }
      if (ch >= 4) { const p = L.list.filter(q => (q.lost || q.by === 'hand') && q.x > -0.4 && q.x < 2.95).sort((a, b) => b.x - a.x)[0]; if (p) tag(p.new ? 'Labeled by hand' : 'Passes to a person', ...top(p), p.new ? GREEN : INK); } if (ch === 5 && c > 3) { const p = L.list.find(q => q.seen && !q.new && !q.lost && q.x < -0.5); if (p) tag('New picture', ...top(p), BLUE); }
      if (ch === 2 && c > 1 && c < 9.5) tag('Roll low', ...P(CFG.printer.x + 0.14, CFG.printer.y - 0.1, 0.44), AMBER, 30, INK); if (ch === 2 && c > 12.7 && c < 16) tag('New roll', ...P(CFG.printer.x + 0.14, CFG.printer.y - 0.1, 0.44), GREEN, 30); if (ch === 4 && parked && gate > 0.5) tag('Arm parked', ...P(0.05, -0.58, 1.15), BLUE, 40);
    },
  };
})();

/* ================= From one person to 40 units ================= */
const ROLE = [
  ['First member and lead engineer', 'Vision, robot, electrical and mechanical work were all mine to lead.', 'Knowing enough of all four fields to see how a choice in one changes the others. A heavier tool slows the arm, and a slower arm needs an earlier picture.'],
  ['Lead for vision and robot', 'In a core team of six engineers I led vision and robot. The group later grew to 12.', 'Handing work over properly: clear borders between the fields, one place for open points, and trust in the people who take over.'],
  ['Assistant project manager', 'The rollout: 40 units, with an estimated capital of about $28 million.', 'Knowing the state of every unit, seeing early what will be late, and making the next one easier than the last.']];
pics.team = (() => {
  let s = 0, u = 0, t = 0, own = false, tiles = []; const X = [-2.7, -0.9, 0.95, 2.7], NAME = ['Vision', 'Robot', 'Electrical', 'Mechanical'], COL = [BLUE, '#b9471f', '#b98a0b', '#2f7d5b'], L = line(4);
  L.fill(3); const words = () => { say('#teamRole', ROLE[s][0]); say('#teamDid', ROLE[s][1]); say('#teamAsk', ROLE[s][2]); document.querySelectorAll('[data-team]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.team === s)); };
  const go = (n, done) => { s = n; u = done ? 12 : 0; if (n === 2) tiles = Array.from({ length: 40 }, () => ({ k: -1, x: 0, y: 0 })); words(); };
  function station(i) {
    const x = X[i]; outline(x, -0.75, FLOOR + 0.004, 1.5, 1.35, 0, COL[i], { fill: 'rgba(255,255,255,.35)', width: 22 });
    if (i === 0) { solid(x, -1.2, FLOOR, 0.08, 0.08, 1.7, '#5f6c6a'); shade(x, -0.8, FLOOR, 1, 0.6); solid(x, -0.8, FLOOR, 1.0, 0.55, 0.7, '#8e9a97'); parcel({ L: 0.42, W: 0.32, H: 0.22, tone: 0.3, yaw: 0.2, id: 5, old: { u: -0.08, w: 0.04, l: 0.14, b: 0.1 } }, x, -0.8, FLOOR + 0.7); const e = P(x, -0.8, FLOOR + 1.6), y = Math.sin(t * 1.4) * 0.2, a = P(x + y, -1.02, FLOOR + 0.93), b = P(x + y, -0.6, FLOOR + 0.93); g.fillStyle = 'rgba(29,143,196,.25)'; path([e, a, b], true); g.fill(); g.strokeStyle = '#0d7fb5'; g.lineWidth = 2; path([a, b]); g.stroke(); solid(x, -1.0, FLOOR + 1.62, 0.07, 0.5, 0.06, '#5f6c6a'); solid(x, -0.8, FLOOR + 1.55, 0.2, 0.13, 0.12, '#2a3335'); }
    if (i === 1) at(x, 0.05, () => { robotBase(); const q = t * 0.8; robotArm({ pos: { x: 0.28 * Math.sin(q), y: -0.42 + 0.1 * Math.cos(q * 1.3), z: 0.12 + 0.18 * Math.sin(q * 1.7) }, dir: DOWN }, CODES[Math.floor(q / TAU) % 4], t * 30); });
    if (i === 2) cabinet(x, -1.05, { open: true });
    if (i === 3) { shade(x, -0.85, FLOOR, 1.1, 0.6); solid(x, -0.85, FLOOR + 0.66, 1.1, 0.6, 0.06, '#b98d58'); for (const [a, b] of [[-0.48, -0.25], [0.48, -0.25], [-0.48, 0.25], [0.48, 0.25]]) solid(x + a, -0.85 + b, FLOOR, 0.06, 0.06, 0.66, '#5f6c6a'); solid(x - 0.1, -0.85, FLOOR + 0.72, 0.42, 0.3, 0.03, '#aab4b1', 0, (n, w, h) => { if (n === 'top') { g.fillStyle = '#2b3336'; for (let a = 0; a < 7; a++) for (let b = 0; b < 4; b++) { g.beginPath(); g.arc(45 + a * 55, 45 + b * 70, 11, 0, TAU); g.fill(); } } }); solid(x + 0.32, -0.8, FLOOR + 0.72, 0.24, 0.24, 0.08, '#2f3a3c', 0, (n, w, h) => { if (n !== 'top') return; g.fillStyle = '#9aa7a6'; g.beginPath(); g.arc(w / 2, h / 2, 104, 0, TAU); g.fill(); g.fillStyle = '#1b2223'; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + t * 4; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, 94, a, a + 0.5); g.fill(); } }); }
  }
  function threads(x, list) {                           // who looks after what: a line on the floor to each station
    const a = [x, 0.72]; for (const i of list) { const m = [mix(x, X[i], 0.5), 0.42], p = []; for (let k = 0; k <= 16; k++) { const q = k / 16, w = 1 - q; p.push(P(w * w * a[0] + 2 * w * q * m[0] + q * q * X[i], w * w * a[1] + 2 * w * q * m[1] + q * q * -0.02, FLOOR + 0.01)); } g.lineCap = 'round'; g.strokeStyle = COL[i]; g.lineWidth = Math.max(3, cam.S * 0.04); path(p); g.stroke(); const f = p[Math.floor((t * 0.6 + i * 0.2) % 1 * 16)]; g.fillStyle = '#fff'; g.beginPath(); g.arc(...f, Math.max(2, cam.S * 0.014), 0, TAU); g.fill(); }
  }
  function board(dt) {
    const w = 5.0, h = 2.55, z0 = FLOOR + 0.95, cw = w * 1000 / 4, hd = 300, tw = cw / 4 - 26, th = (h * 1000 - hd - 60) / 10 - 20, big = W >= 600, col = ['#8a9592', BLUE, AMBER, GREEN], cnt = [0, 0, 0, 0];
    shade(0, -0.9, FLOOR, w, 0.4); for (const x of [-2.2, 2.2]) solid(x, -0.95, FLOOR, 0.1, 0.1, 1, '#5f6c6a');
    solid(0, -0.9, z0, w, 0.08, h, '#fbfaf5', 0, (n, bw, bh) => {
      if (n !== 'front') return; rect(0, 0, bw, bh, '#f7f5ee'); rect(0, 0, bw, hd - 40, INK); g.textAlign = 'center'; g.textBaseline = 'middle';
      ['Site check', 'Install', 'Test', `Handed over ${tiles.filter(q => q.k === 3).length}`].forEach((q, i) => { g.fillStyle = '#fff'; g.font = `700 ${big ? 128 : 165}px "Arial Narrow",Arial,sans-serif`; g.fillText(q, cw * (i + 0.5), (hd - 40) / 2 + 6, cw - 60); if (i) rect(cw * i - 4, hd - 40, 8, bh - hd + 40, '#d8d2c1'); });
      tiles.forEach((q, i) => {                          // every unit moves through the same four steps
        const e = u - 0.4 - i * 0.24, k = e < 0 ? -1 : Math.min(3, Math.floor(e / 1.9)); if (k < 0) return; cnt[k]++; const n = k === 3 ? i : i % 8, tx = cw * k + 26 + (n % 4) * (tw + 20), ty = hd + 10 + Math.floor(n / 4) * (th + 20); if (q.k < 0 || dt > 1) { q.x = tx; q.y = ty; } q.k = k; const f = 1 - Math.exp(-dt * 7); q.x += (tx - q.x) * f; q.y += (ty - q.y) * f;
        g.fillStyle = col[k]; g.beginPath(); g.roundRect(q.x, q.y, tw, th, 18); g.fill(); if (big) { g.fillStyle = k === 2 ? INK : '#fff'; g.font = `700 ${th * 0.62}px "Arial Narrow",Arial,sans-serif`; g.fillText(i + 1, q.x + tw / 2, q.y + th / 2 + 6); }
      });
    });
  }
  words();
  return {
    height: () => W < 600 ? 370 : 620, still: 0.1, go(n) { own = true; go(n, !this.it.play); if (!this.it.play && n === 2) this.draw(2); },
    draw(dt) {
      const len = [11, 11, 24][s]; t += dt; u += dt; if (!own && !calm && u > len) go((s + 1) % 3); if (own && s === 2 && u > 40) go(2); const b = document.querySelector(`[data-team="${s}"]`); if (b) b.style.setProperty('--p', own || calm ? '100%' : `${clamp(u / len) * 100}%`); const phone = W < 600;
      if (s === 2) { look(0.1, 0.2, Math.min(W / 5.5, 158), W / 2, H * (phone ? 0.72 : 0.79)); hall(t, { back: -5.2, people: 0, cages: false }); board(dt); person(-2.75, 0.1, t, VEST[1], SKIN[1], 1, 'stand'); person(2.75, 0.1, t + 1, VEST[0], SKIN[2], -1, 'stand'); tag('Me', ...P(-2.75, 0.1, FLOOR + 1.8), INK, 12); return; }
      const S = phone ? W / 4.3 : clamp(W / 7.6, 120, 172), me = s ? mix(-1.8, -1.8, 1) + Math.sin(t * 0.5) * 0.45 : 0; let x = me, way = 'work', yaw = 1;
      if (s === 0) { const q = (t * 0.32) % 6, a = [0, 1, 2, 3, 2, 1], i = Math.floor(q), f = soft((q - i - 0.45) / 0.55); x = mix(X[a[i]], X[a[(i + 1) % 6]], f); way = f > 0.02 && f < 0.98 ? 'walk' : 'work'; yaw = X[a[(i + 1) % 6]] > X[a[i]] ? 1 : -1; } else { way = Math.abs(Math.cos(t * 0.5)) > 0.35 ? 'walk' : 'work'; yaw = Math.cos(t * 0.5) > 0 ? 1 : -1; }
      const pan = phone ? clamp(-x * 0.86, -1.35, 1.35) * S : 0; look(0.2, 0.42, S, W / 2 + pan, H * (phone ? 0.6 : 0.6)); hall(t, { back: -4.6, people: 0, cages: false }); const crew = back => { if (s) [[0.4, -0.2], [0, -1.7], [2.0, -1.5], [3.0, -1.6], [3.55, -0.3]].forEach(([px, py], i) => { const e = clamp((u - 0.4 - i * 0.35) * 2); if (e <= 0 || (py < -1) !== back) return; g.globalAlpha = e; person(px, py, t + i * 1.7, VEST[0], SKIN[i % 4], [1, 1, -1, -1, -1][i]); g.globalAlpha = 1; }); };
      crew(true); for (let i = 0; i < 4; i++) station(i);
      threads(x, s ? [0, 1] : [0, 1, 2, 3]); crew(false);
      person(x, 0.72, t, VEST[1], SKIN[1], yaw, way); tag('Me', ...P(x, 0.72, FLOOR + 1.8), INK, 12); NAME.forEach((n, i) => { const [px, py] = P(X[i], -0.75, [1.08, 1.32, 1.02, 0.42][i]); if (px > 20 && px < W - 20) tag(n, px, py, COL[i], 14); });
    },
  };
})();

/* ================= The buttons ================= */
show(pics);
const wire2 = (name, sel, key) => press(sel, b => { pics[name].go(+b.dataset[key]); pics[name].it.touch(); });
wire2('plan', '[data-step]', 'step'); wire2('day', '[data-day]', 'day'); wire2('team', '[data-team]', 'team');
$('#iCam').addEventListener('input', e => { pics.plan.set('far', +e.target.value); pics.plan.it.touch(); });
