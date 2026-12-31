// The story below the simulation: drawn, moving pictures. The drawing kit is in kit.js.
// The math comes from engine.js, so the pictures follow the same rules as the 3D cell.
import { CFG, CODES, makeParcel, freeSpots, solveMeeting, moveTime, toolAt, arm, hits, rng } from 'app/engine';
import { NARROW, BODY, INK, PAPER, RED, GREEN, FLOOR, TAU, calm, $, clamp, mix, soft, tint, join, use, look, cam, P, flat, plane, rect, path, grad, solid, tube, shade, text, tag, codeLabel, TONES, parcel, belt, person, hall, robotBase, printer, robotArm, idle, outline, say, press, show } from 'app/kit';

let g, W, H, ratio; join((...now) => { [g, W, H, ratio] = now; });      // the picture being drawn now

/* ================= The pictures ================= */
const pics = {};

/* ---------- Sort it yourself ---------- */
pics.sort = (() => {
  const R = rng(21), SL = { l: 0.2, w: 0.13 }, times = { color: [], zip: [] }; let t = 0, cur, mode = 'color', gone = [], right = 0, seen = 0, played = false, shownFor = 0, last = '';
  const ZIP = [['1', '2'], ['3', '4'], ['5', '6'], ['7', '8', '9']];
  function next() {
    const k = R() < 0.1 ? 4 : Math.floor(R() * 4); if (cur && cur.k === k && R() < 0.7) return next();
    const L = R.r(0.5, 0.6), B = R.r(0.36, 0.44), zip = k === 4 ? '' : R.pick(ZIP[k]) + String(1000 + Math.floor(R() * 8999));
    cur = { id: seen + 2, k, L, W: B, H: R.r(0.12, 0.3), yaw: R.r(-0.16, 0.16), tone: R(), code: CODES[k], zip, x: null, y: 0, z: 0, old: { u: -L / 2 + 0.13, w: -B / 2 + 0.1, l: 0.2, b: 0.14 }, spot: { u: L / 2 - 0.125, w: B / 2 - 0.09, l: SL.l, b: SL.w } }; seen++; shownFor = 0;
  }
  next();
  const slot = i => ((i + 0.5) / 5 - 0.5) * W / cam.S, avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) + ' s';
  function report() { say('#sortOut', !played ? 'Press the button that matches the parcel.' : `${last} ${right} right so far.` + (times.color.length ? ` Your time with the color label: ${avg(times.color)}.` : '') + (times.zip.length ? ` With the shipping label only: ${avg(times.zip)}.` : '')); }
  function send(i, byHand) {
    if (!cur || cur.x === null) return; const ok = i === cur.k;
    if (byHand) { if (!played) { played = true; right = 0; } if (ok) { right++; times[mode].push(shownFor); } last = ok ? 'Right.' : `That one was ${cur.code.text}.`; report(); }
    gone.push({ ...cur, to: i, from: { x: cur.x }, a: 0, ok, byHand }); next();
  }
  return {
    height: () => W < 600 ? 400 : 540, still: 2.2,
    reset() { report(); },
    act(i) { send(i, true); if (calm) this.kick = true; },
    mode(m) { mode = m; document.querySelectorAll('.bins small').forEach(e => { e.hidden = m !== 'zip'; }); },
    draw(dt) {
      t += dt; const S = W < 600 ? W / 1.5 : Math.max(W / 3.3, 300); look(0, 0.62, S, W / 2, H * (W < 600 ? 0.44 : 0.46)); const half = W / 2 / S, v = W < 600 ? 0.4 : 0.62;
      hall(t, { back: -1.62, people: 0, cages: false });
      if (cur.x === null) cur.x = -half - 0.12; cur.x += v * dt; if (cur.x > -half + 0.2) shownFor += dt;
      if (!played && cur.x > slot(cur.k) && cur.x > -half + 0.55) send(cur.k); else if (cur.x > half + 0.3) { if (played) { last = `Missed ${cur.code.text}.`; report(); } next(); cur.x = -half - 0.12; }
      belt(-half - 0.4, half + 0.4, v * t, { legs: false });
      const cw = W / S / 5, y0 = 0.52, d = [0, 0.84, -0.54];                       // the five slides down to the buttons
      rect(0, P(0, y0, 0.03)[1], W, H, '#5b6765');
      for (let i = 0; i < 5; i++) if (plane([slot(i) - cw / 2, y0, 0.03], [1, 0, 0], d)) {
        const w = cw * 1000, h = 2600; rect(0, 0, w, h, grad(0, 0, w, 0, '#8b9794', '#d5dad6', '#e3e7e3', '#c2c9c5', '#838f8c')); rect(0, 0, w, h, grad(0, 0, 0, 900, 'rgba(20,30,30,.4)', 'rgba(20,30,30,0)', 'rgba(20,30,30,.12)'));
        g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; const r = rng(i + 60); for (let k = 0; k < 9; k++) { const u = r.r(0.15, 0.85) * w, q = r.r(100, 700); path([[u, q], [u + r.r(-8, 8), q + r.r(200, 600)]]); g.stroke(); }
        rect(0, 0, w * 0.045, h, '#6f7c79'); rect(w * 0.955, 0, w * 0.045, h, '#4f5b59'); rect(w * 0.045, 0, w * 0.91, 120, CODES[i].color); g.fillStyle = i === 1 ? INK : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.min(88, w * 0.24)}px ${NARROW}`; g.fillText(CODES[i].text, w / 2, 64); flat();
      }
      const show = (p, x, y, z, k) => { const f = W < 600 ? 0.86 : 1; parcel({ ...p, L: p.L * f, W: p.W * f, old: { ...p.old, u: p.old.u * f, w: p.old.w * f, l: p.old.l * f, b: p.old.b * f }, new: mode === 'color' && { ...p.spot, u: p.spot.u * f, w: p.spot.w * f, l: p.spot.l * f, b: p.spot.b * f } }, x, y, z, { shadow: k }); };
      for (const p of gone) {
        p.a += dt * 1.25; const q = soft(p.a / 0.45), down = Math.max(0, p.a - 0.3), s = 2.2 * down * down + 0.5 * down; const x = mix(p.from.x, slot(p.to), q), y = 0.5 * q + d[1] * s, z = 0.03 * q + d[2] * s; show(p, x, y, z, 1);
        if (p.byHand && p.a < 1) { const [a, b] = P(x, y, z + p.H); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#fff'; for (const c of ['#fff', p.ok ? GREEN : RED]) { g.strokeStyle = c; g.lineWidth = c === '#fff' ? 12 : 6; path(p.ok ? [[a - 15, b], [a - 4, b + 11], [a + 17, b - 13]] : [[a - 13, b - 13], [a + 13, b + 13]]); g.stroke(); if (!p.ok) { path([[a + 13, b - 13], [a - 13, b + 13]]); g.stroke(); } } }
      }
      gone = gone.filter(p => p.a < 1.5); show(cur, cur.x, 0, 0, 1);
    },
  };
})();

/* ---------- Every parcel is different ---------- */
pics.mix = (() => {
  const R = rng(12), v = 0.42; let t = 0, list = [], id = 0;
  const plan = ['big', 'soft', 'box', 'small', 'mesh', 'box', 'soft', 'big', 'small', 'box'];
  function add(x) { const p = makeParcel(R, id, plan[id % plan.length]); id++; p.yaw *= 1.25; if (p.kind === 'box' && p.old.full) p.old = { u: 0, w: 0, l: 0.15, b: 0.1 }; p.x = x - p.hx; list.push(p); }
  let first = true;
  return {
    height: () => W < 600 ? 420 : 620, still: 0.1,
    draw(dt) {
      t += dt; const S = W < 600 ? W / 2.5 : clamp(W / 5.4, 200, 240); look(0.42, 0.5, S, W * 0.5, H * 0.68);
      if (first) { first = false; let x = 2.4; while (x > -3) { add(x); x = list[list.length - 1].x - list[list.length - 1].hx - 0.22; } }
      for (const p of list) p.x += v * dt; const e = list[list.length - 1]; if (e.x - e.hx > -3.4) add(e.x - e.hx - R.r(0.2, 0.36)); list = list.filter(p => p.x < 3.6);
      const cx = 0, gate = 1.18;                                     // the 3D camera on its frame
      hall(t, { back: -2.1, dx: -2.7 }); solid(cx, -0.62, FLOOR, 0.09, 0.09, gate - FLOOR + 0.06, '#5f6c6a'); belt(-4.2, 4.2, v * t);
      const top = (p, x, y) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.x, dy = y - p.y; const r = Math.max(Math.abs(dx * c + dy * s) / p.L, Math.abs(dy * c - dx * s) / p.W) * 2; return r > 1 ? 0 : p.kind === 'box' || r < 0.707 ? p.H : p.H * (0.3 + 0.7 * Math.sqrt(2 * (1 - r * r))); };
      const sorted = [...list].sort((a, b) => (a.y * cam.c - a.x * cam.s) - (b.y * cam.c - b.x * cam.s));
      for (const p of sorted) {
        parcel(p, p.x, p.y, 0); if (p.x < cx + p.hx * 0.9 || p.kind === 'mesh') continue; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (u, w, z) => P(p.x + u * c - w * s, p.y + u * s + w * c, z), a = p.L / 2, b = p.W / 2, q = [[-a, -b], [a, -b], [a, b], [-a, b]];
        g.globalAlpha = clamp((p.x - cx - p.hx * 0.9) * 6); g.strokeStyle = '#1d8fc4'; g.lineWidth = 2; path(q.map(k => at(...k, p.H + 0.004)), true); g.stroke(); for (const k of q.slice(2).concat([q[0]])) { path([at(...k, 0), at(...k, p.H)]); g.stroke(); } path([at(...q[0], 0), at(...q[3], 0), at(...q[2], 0)]); g.stroke(); g.globalAlpha = 1;
      }
      const prof = []; for (let i = 0; i <= 70; i++) { const y = -0.46 + 0.92 * i / 70; prof.push([y, Math.max(0, ...list.map(p => top(p, cx, y)))]); }
      const eye = P(cx, 0, gate - 0.06), line = prof.map(([y, z]) => P(cx, y, z + 0.003)); g.fillStyle = grad(0, eye[1], 0, eye[1] + S * 1.3, 'rgba(29,143,196,.42)', 'rgba(29,143,196,.10)'); path([eye, ...line], true); g.fill(); for (const [w, c] of [[7, 'rgba(60,180,240,.35)'], [2.5, '#0d7fb5']]) { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; path(line); g.stroke(); }
      solid(cx, -0.3, gate + 0.02, 0.07, 0.72, 0.06, '#5f6c6a'); solid(cx, 0, gate - 0.1, 0.2, 0.12, 0.13, '#2a3335', 0, (n, w, h) => { if (n === 'front') { rect(14, h - 34, w - 28, 14, '#1d8fc4'); rect(14, 14, 40, 8, '#58cf8a'); } });
      const lo = W < 600 ? 0.3 : 0.35, hi = W < 600 ? 0.95 : 2.3; for (const p of list) { if (p.x < lo + p.hx * 0.5 || p.x > hi) continue; const [x, y] = P(p.x, p.y, p.H); if (p.kind === 'mesh') tag('Mesh sack, for a person', x, y, RED); else tag(`${Math.round(p.H / 0.0254)} in tall, turned ${Math.round(Math.abs(p.yaw) * 57.3)}°`, x, y); }
    },
  };
})();

/* ---------- Find a free spot ---------- */
pics.spot = (() => {
  const R = rng(3), { l, w } = CFG.label; let t = 0, n = 0, p, grid, best;
  const make = [{ L: 0.52, W: 0.4, H: 0.26, yaw: -0.12, old: { u: -0.1, w: -0.06, l: 0.17, b: 0.115 } }, { L: 0.42, W: 0.34, H: 0.34, yaw: 0.16, old: { u: 0, w: 0, l: 0.37, b: 0.3, full: true } }, { L: 0.6, W: 0.44, H: 0.14, yaw: 0.1, old: { u: 0.16, w: 0.08, l: 0.17, b: 0.115 } }, { L: 0.4, W: 0.3, H: 0.11, yaw: -0.2, kind: 'soft', old: { u: 0.05, w: 0.03, l: 0.15, b: 0.1 } }, { L: 0.36, W: 0.32, H: 0.3, yaw: 0.05, old: { u: -0.07, w: 0.06, l: 0.16, b: 0.11 } }];
  function next() {
    p = { kind: 'box', id: n + 4, tone: (n * 0.37 + 0.1) % 1, code: CODES[n % 4], y: 0, ...make[n % make.length] }; n++; t = 0; grid = []; const mu = p.L / 2 - l / 2 - 0.015, mw = p.W / 2 - w / 2 - 0.015;
    for (let k = -3; k <= 3; k++) for (let i = -3; i <= 3; i++) { const u = mu * i / 3, q = mw * k / 3; grid.push({ u, w: q, bad: Math.abs(u - p.old.u) < (l + p.old.l) / 2 + 0.01 && Math.abs(q - p.old.w) < (w + p.old.b) / 2 + 0.01 }); }
    best = freeSpots(p)[0]; say('#spotOut', best.face === 'side' ? 'The old label covers the whole top. The robot goes to the side.' : `${grid.filter(s => !s.bad).length} of ${grid.length} places on top are free. The robot takes the one closest to the middle.`);
  }
  next();
  return {
    height: () => W < 600 ? 380 : 540, still: 4.3, act() { next(); if (calm) t = 4.3; },
    draw(dt) {
      t += dt; if (t > 6.6) next(); const S = W < 600 ? W / 1.05 : clamp(W / 2.1, 420, 600); look(-0.42, 0.72, S, W / 2, H * 0.62);
      const inn = soft(t / 0.8), out = soft((t - 5.8) / 0.8), x = mix(-1.9, 0, inn) + out * 2.2; hall(n * 3 + t, { back: -1.75, people: 0, cages: false }); belt(-3, 3, x);
      const down = soft((t - 3.0) / 0.7); p.new = down >= 1 ? { ...best } : null; parcel(p, x, 0, 0);
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), side = best.face === 'side', shown = clamp((t - 0.9) / 1.6) * grid.length;
      if (t > 0.9 && t < 3.7) { g.globalAlpha = 1 - soft((t - 2.8) / 0.4) * 0.75; grid.forEach((q, i) => { if (i > shown) return; const a = i > shown - 1; if (plane([x + q.u * c - q.w * s, q.u * s + q.w * c, p.H + 0.002], [c, s, 0], [-s, c, 0])) { const e = a ? 1 : 0.2; if (a) { rect(-l * 500, -w * 500, l * 1000, w * 1000, q.bad ? 'rgba(200,53,36,.35)' : 'rgba(35,128,74,.35)'); g.strokeStyle = q.bad ? RED : GREEN; g.lineWidth = 4; g.strokeRect(-l * 500, -w * 500, l * 1000, w * 1000); } g.fillStyle = q.bad ? RED : GREEN; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 7.5 + e * 2, 0, TAU); g.fill(); g.stroke(); flat(); } }); g.globalAlpha = 1; }
      if (t > 2.6 && down < 1) {
        const h = (1 - down) * 0.42;
        if (side) { const o = [x - (p.W / 2 + h) * s - l / 2 * c, (p.W / 2 + h) * c - l / 2 * s, best.z + w / 2]; g.globalAlpha = soft((t - 2.6) / 0.4); if (plane(o, [c, s, 0], [0, 0, -1])) codeLabel(l * 1000, w * 1000, p.code); g.globalAlpha = 1; flat(); }
        else { const bx = x + best.u * c - best.w * s, by = best.u * s + best.w * c; outline(bx, by, p.H + 0.002, l + 0.012, w + 0.012, p.yaw, GREEN, { width: 5 }); g.globalAlpha = soft((t - 2.6) / 0.4); shade(bx, by, p.H + 0.002, l, w, p.yaw, 1 - h); if (plane([bx - l / 2 * c + w / 2 * s, by - l / 2 * s - w / 2 * c, p.H + h], [c, s, 0], [-s, c, 0])) codeLabel(l * 1000, w * 1000, p.code); g.globalAlpha = 1; flat(); }
      }
      if (t > 1.2 && t < 5.6) { const o = p.old, [a, b] = P(x + o.u * c - o.w * s, o.u * s + o.w * c, p.H); tag('Old label', a, b, RED, W < 600 ? 44 : 70); }
      if (t > 3.8 && t < 5.7) { const [a, b] = side ? P(x - p.W / 2 * s, p.W / 2 * c, best.z + w / 2) : P(x + best.u * c - best.w * s, best.u * s + best.w * c, p.H); if (side || Math.hypot(best.u - p.old.u, best.w - p.old.w) > 0.17) tag(side ? 'On the side' : 'Free spot', a, b, GREEN); }
    },
  };
})();

/* ---------- Meet it on the move ---------- */
pics.meet = (() => {
  const box = { L: 0.44, W: 0.34, H: 0.24, yaw: 0, tone: 0.2, id: 9, kind: 'box', code: CODES[0], old: { u: -0.12, w: -0.07, l: 0.15, b: 0.1 } }, sx = -1, u0 = 0.09, set = { v: 0.38, wait: 0.35, how: 0, rounds: 3 }; let t = 0, k, turn = 0, touched = false;
  const spot = { x: sx + u0, y: 0.05, z: box.H, dir: { x: 0, y: 0, z: -1 } };
  function work() {
    const { v, how, rounds } = set, think = how === 2 ? rounds * CFG.loop.cost : 0, wait = set.wait + think; let X, T;
    if (how === 2) { T = 0.5; for (let i = 0; i < rounds; i++) { X = spot.x + v * (wait + T); T = moveTime({ ...spot, x: X }, spot.dir); } } else { X = spot.x + (how ? v * wait : 0); T = moveTime({ ...spot, x: X }, spot.dir); }
    const tc = wait + T, real = spot.x + v * tc, late = X > CFG.reach[1]; k = { X, T, tc, wait, think, miss: Math.abs(real - X), late, end: tc + 2.2 }; k.plan = { tGo: wait, T, X, Y: spot.y, Z: spot.z, dir: spot.dir, v: how === 2 ? v : 0, hop: 0, Tback: T * 0.92 }; k.plan.tEnd = tc + CFG.press + k.plan.Tback;
    const mm = k.miss * 1000, off = mm >= 10 ? `${Math.round(mm / 10)} cm` : mm >= 1 ? `${Math.round(mm)} mm` : 'less than 1 mm';
    say('#meetOut', late ? 'Too late. The parcel has left the reach of the arm.' : how === 2 ? `${rounds} ${rounds > 1 ? 'loops' : 'loop'} of estimating: ${off} off, for ${Math.round(think * 1000)} ms of processing time.` : `The label lands ${off} behind the free spot.`);
    say('#oMeetV', `${v.toFixed(2)} m/s, ${Math.round(v * 236.22) * 10} in/min`); say('#oMeetD', `${Math.round(set.wait * 1000)} ms`); say('#oMeetR', String(rounds)); const e = $('#iMeetR'); if (e) e.disabled = how !== 2;
  }
  work();
  return {
    height: () => W < 600 ? 430 : 580, still: 1.3,
    set(key, val) { set[key] = val; touched = true; work(); t = calm ? k.tc + 0.3 : 0; },
    draw(dt) {
      t += dt * 0.6; turn += dt * 30; if (t > k.end) { t = 0; if (!touched) { set.how = (set.how + 1) % 3; document.querySelectorAll('[data-how]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.how === set.how)); work(); } }
      const S = W < 600 ? W / 2.55 : clamp(W / 4.4, 210, 280); look(0.16, 0.62, S, W * (W < 600 ? 0.55 : 0.5), H * 0.63); const { v } = set, px = sx + v * t, done = t >= k.tc && !k.late;
      hall(t * 0.6 + 4, { back: -3.3, people: 0, cages: false }); robotBase(); printer(); belt(-4, 4, v * t);
      g.globalAlpha = 0.3; parcel(box, sx, 0, 0, { shadow: 0 }); g.globalAlpha = 1; outline(sx, 0, box.H, box.L, box.W, 0, '#1d8fc4', { dash: 1 });
      const onBox = done && Math.abs(-k.miss + u0) < box.L / 2 - 0.02, lab = { ...box, new: onBox ? { u: u0 - k.miss, w: spot.y } : null };
      if (done && !onBox) { const f = soft((t - k.tc) / 0.3), z = mix(box.H, 0.004, f), x = k.X + v * (t - k.tc); shade(x, spot.y, 0.002, 0.12, 0.078, 0, f); if (plane([x - 0.06, spot.y - 0.039, z], [1, 0, 0], [0, 1, 0])) codeLabel(120, 78, box.code); flat(); }
      parcel(lab, px, 0, 0); outline(px + u0, spot.y, box.H + 0.002, 0.132, 0.09, 0, GREEN, { fill: done && k.miss <= 0.02 ? null : 'rgba(35,128,74,.25)' });
      if (!k.late && t < k.tc) outline(k.X, spot.y, box.H, 0.12, 0.078, 0, RED, { dash: 1 });
      const pose = k.late || t < k.wait || t > k.plan.tEnd ? idle() : toolAt(k.plan, t); robotArm(pose, !done && pose.pos ? box.code : null, turn);
      const [ax, ay] = P(sx, 0, box.H); if (t < k.tc + 0.2 || W >= 600) tag('Seen here', ax, ay - 4, '#0d6d9c');
      if (done && k.miss > 0.03) { const x = k.X + v * (t - k.tc), z = box.H, a = P(x, 0.22, z), b = P(x + k.miss, 0.22, z); g.strokeStyle = RED; g.lineWidth = 2.5; path([a, b]); g.stroke(); for (const q of [a, b]) { path([[q[0], q[1] - 8], [q[0], q[1] + 8]]); g.stroke(); } const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 20], s = `${Math.round(k.miss * 100)} cm`; g.font = `800 19px ${NARROW}`; const w = g.measureText(s).width + 14; g.fillStyle = RED; g.beginPath(); g.roundRect(m[0] - w / 2, m[1] - 13, w, 26, 4); g.fill(); text(s, m[0], m[1] + 1, { size: 19, color: '#fff', align: 'center', font: NARROW, weight: 800 }); }
      if (done && k.miss <= 0.03) { const [a, b] = P(px + u0, spot.y, box.H); if (t > k.tc + 0.55) tag('On the spot', a, b, GREEN); }
      rect(0, H - 130, W, 130, grad(0, H - 130, 0, H, 'rgba(242,239,231,0)', 'rgba(242,239,231,.92)', PAPER)); const x0 = W < 600 ? 16 : W * 0.16, x1 = W - x0, y = H - 40, q = (x1 - x0) / 2.6, a = set.wait * q, c = k.think * q, b = k.T * q; g.fillStyle = '#d5d0c3'; g.beginPath(); g.roundRect(x0, y, x1 - x0, 14, 7); g.fill(); g.save(); g.clip(); rect(x0, y, a, 14, '#1d8fc4'); rect(x0 + a, y, c, 14, '#7a4fb0'); rect(x0 + a + c, y, b, 14, '#f0b81e'); g.restore();
      const sm = W < 600 ? 13 : 15; text(`Camera ${set.wait.toFixed(2)} s`, x0, y - 14, { size: sm }); g.font = `600 ${sm}px ${BODY}`; text(`Robot ${k.T.toFixed(2)} s`, Math.max(x0 + a + c, x0 + g.measureText('Camera 0.00 s').width + 16), y - 14, { size: sm }); if (c) text(`Estimating ${k.think.toFixed(2)} s`, x0 + a, y + 27, { size: sm, color: '#5f3a91' }); const h = x0 + Math.min(t, 2.6) * q; g.fillStyle = INK; g.fillRect(h - 1.5, y - 5, 3, 24);
    },
  };
})();

/* ---------- The neighbour in the way ---------- */
pics.near = (() => {
  const v = 0.38, big = { L: 0.5, W: 0.44, H: 0.7, yaw: 0, tone: 0.55, id: 0, kind: 'box', code: CODES[2], y: 0, old: { u: -0.13, w: 0.1, l: 0.16, b: 0.11 } }, tiny = { L: 0.28, W: 0.24, H: 0.09, yaw: 0, tone: 0.1, id: 1, kind: 'box', code: CODES[1], y: 0, old: { u: -0.08, w: -0.06, l: 0.1, b: 0.065 } };
  const DOWN = { x: 0, y: 0, z: -1 }, Xb = -0.5, sb = { u: 0.06, w: -0.08 }, ss = { u: 0.05, w: 0.06 }, set = { at: -0.3, gap: 500 }; let t, strip = [], k, turn = 0, auto = 0, free = 0;
  const planTo = (id, X, y, z, tc) => { const T = moveTime({ x: X, y, z }, DOWN); const p = { id, tGo: tc - T, T, X, Y: y, Z: z, dir: DOWN, v, hop: 0, Tback: T * 0.92 }; p.tEnd = tc + CFG.press + p.Tback; return p; };
  const pb = planTo(0, Xb, sb.w, big.H, 0);
  function build(X) {
    const D = (big.L + tiny.L) / 2 + set.gap / 1000 * v, bx = tt => Xb - sb.u + v * tt, sx = tt => bx(tt) - D, tc = (X - ss.u + D - (Xb - sb.u)) / v, ps = planTo(1, X, ss.w, tiny.H, tc);
    const boxes = [{ ...big, xAt: bx }, { ...tiny, xAt: sx }], busy = ps.tGo < pb.tEnd + CFG.pick, hit = busy ? null : hits(ps, boxes, 1, v, 0.03);
    return { X, bx, sx, tc, ps, boxes, busy, hit, ok: !busy && !hit };
  }
  function work() {
    strip = []; for (let X = -0.55; X <= 0.551; X += 0.05) strip.push(build(X)); free = strip.find(s => s.ok)?.X ?? 0.55; k = build(set.at); k.stop = null;
    if (k.hit) for (let q = k.ps.tGo; q < k.ps.tEnd; q += 0.02) if (hits({ ...k.ps, tEnd: q }, k.boxes, 1, v, 0.03)) { k.stop = q; break; }
    t = pb.tGo - 0.5; say('#oNearX', set.at < -0.2 ? 'early' : set.at < 0.2 ? 'middle' : 'late'); say('#oNearG', `${set.gap} ms`);
    say('#nearOut', k.busy ? 'Too early. The arm is still busy with the tall box.' : k.hit ? 'Blocked. The arm would touch the tall box in front.' : 'Free. The tall box has moved on, so both get a label.'); const e = $('#iNearX'); if (e) e.value = set.at;
  }
  work();
  return {
    height: () => W < 600 ? 440 : 580, still: 1.5, reset() { work(); },
    set(key, val) { set[key] = val; auto = 9; work(); if (calm) t = k.stop ?? k.tc; },
    best() { auto = 9; set.at = +free.toFixed(2); work(); if (calm) t = k.tc; },
    draw(dt) {
      const slow = k.stop && t > k.stop - 0.25 ? 0.35 : 0.8; t += dt * slow; const now = k.stop ? Math.min(t, k.stop) : t; if (now === t) turn += dt * 30;
      if (t > (k.stop ? k.stop + 0.8 : Math.max(k.ps.tEnd, k.tc) + 0.7)) { if (auto < 9) { auto++; set.at = auto % 2 ? +free.toFixed(2) : -0.3; work(); } else t = pb.tGo - 0.5; return this.draw(0); }
      const S = W < 600 ? W / 2.35 : clamp(W / 4.3, 210, 270); look(-0.3, 0.42, S, W * 0.5, H * 0.75); hall(now + 9, { back: -3.4, people: 0, cages: false }); robotBase(); printer(); belt(-4, 4, v * now);
      const dx = 0.05; for (const q of strip) if (plane([q.X - dx / 2, 0.525, 0.012], [1, 0, 0], [0, 0, -1])) { rect(0, 0, dx * 1000 + 1, 62, q.ok ? '#2f9e5b' : '#d8402f'); if (!q.ok) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; path([[8, 62], [42, 0]]); g.stroke(); } flat(); }
      if (plane([set.at - 0.012, 0.53, 0.03], [1, 0, 0], [0, 0, -1])) { rect(0, 0, 24, 100, INK); flat(); }
      const xb = k.bx(now), xs = k.sx(now), B = { ...big, new: now >= 0 ? sb : null }, L = { ...tiny, new: now >= k.tc && !k.stop && !k.busy ? ss : null }, first = now < pb.tEnd + 0.02, pl = first ? pb : k.ps, pose = now < pl.tGo || now > pl.tEnd || (!first && k.busy) ? idle() : toolAt(pl, now), code = first ? (now < 0 ? big.code : tiny.code) : now < k.tc ? tiny.code : null, behind = !first && pose.pos.z < big.H + 0.02 && pose.pos.x < 0.55;
      parcel(L, xs, 0, 0); if (behind) { robotArm(pose, code, turn); parcel(B, xb, 0, 0); } else { parcel(B, xb, 0, 0); robotArm(pose, code, turn); }
      if (k.stop && t >= k.stop) { const [a, b] = P((pose.pos.x + xb - big.L / 2) / 2, 0.05, Math.max(pose.pos.z + 0.12, big.H * 0.75)), q = 1 + 0.15 * Math.sin(t * 30); g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.arc(a, b, 30 * q, 0, TAU); g.stroke(); g.fillStyle = 'rgba(200,53,36,.22)'; g.fill(); tag('The arm would touch', a, b - 32 * q, RED); }
      else if (now > k.tc + 0.35) { const [a, b] = P(xs + ss.u, ss.w, tiny.H); k.busy ? tag('No time for this one', a, b, RED) : tag('Both labeled', a, b, GREEN); }
    },
  };
})();

/* ---------- A fan holds the label ---------- */
pics.fan = (() => {
  let t = 1.4, on = true, turn = 0, speed = 1, fall = 0, drop = null; const R = rng(9), air = Array.from({ length: 90 }, () => ({ a: R(), h: Math.floor(R() * 13), o: R.r(-1, 1) }));
  const steelG = (x0, x1) => grad(x0, 0, x1, 0, '#7d8a87', '#e6eae6', '#b7c0bc', '#6d7976'), hatch = (x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); rect(x, y, w, h, '#45535a'); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; for (let i = -h; i < w + h; i += 7) { path([[x + i, y + h], [x + i + h, y]]); g.stroke(); } g.restore(); g.strokeStyle = '#1d2628'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); };
  const label = (x, y, c, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); rect(-150, 0, 300, 4, c.color); rect(-150, 4, 300, 4, '#fffef9'); rect(-146, 8, 292, 2.5, '#d9b44a'); g.strokeStyle = 'rgba(20,30,30,.5)'; g.lineWidth = 1; g.strokeRect(-150, 0, 300, 9); g.restore(); };
  return {
    height: () => W < 600 ? 430 : 580, still: 0,
    act() { on = !on; drop = on ? null : { y: 0, a: 0, v: 0 }; if (on) t = 0; if (calm) { speed = on ? 1 : 0; if (drop) drop.y = 400; if (on) t = 1.6; } say('#fanOut', on ? 'The fan runs. Low pressure above the label holds it to the plate.' : 'The fan is off. Nothing holds the label, so it falls.'); $('#fanBtn').textContent = on ? 'Turn the fan off' : 'Turn the fan on'; },
    draw(dt) {
      speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 3); turn += dt * 13 * speed; if (on) t = (t + dt) % 8; const u = Math.min(H / 690, W / 660), tc = Math.floor(t / 8), code = CODES[0];
      flat(); g.clearRect(0, 0, W, H); const bg = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(260, W * 0.42)); bg.addColorStop(0, '#dfdbcf'); bg.addColorStop(1, 'rgba(242,239,231,0)'); rect(0, 0, W, H, bg);
      const down = on ? soft((t - 2.6) / 0.8) * (1 - soft((t - 4.0) / 0.8)) : 0, stuck = on && t >= 3.4, ty = 118 * down, away = soft((t - 5.6) / 1.2), come = 1 - soft((t - 6.8) / 1.1), here = soft(t / 1.1);
      g.save(); g.translate(W / 2 - (W < 600 ? 26 : 0), H / 2 + 34 * u); g.scale(u, u);
      const bx = on && t > 5.6 ? (t < 6.8 ? -900 * away : 900 * come) : 0;                    // parcel, cut open
      g.save(); g.translate(bx, 0); const cy = 129; rect(-250, cy, 500, 150, grad(0, cy, 0, cy + 150, '#d6b080', '#c2935c')); rect(-236, cy + 16, 472, 134, grad(0, cy, 0, cy + 150, '#6b4b2b', '#8d683f')); g.strokeStyle = '#8a5f30'; g.lineWidth = 2; rect(-250, cy, 500, 16, '#dcb98a'); g.beginPath(); for (let x = -250; x <= 250; x += 4) g.lineTo(x, cy + 8 + 5 * Math.sin(x * 0.32)); g.stroke(); g.strokeRect(-250, cy, 500, 16); if (stuck && t < 6.8) label(0, cy - 10.5, code); g.restore();
      rect(-420, 279, 840, 18, '#31383a'); rect(-420, 297, 840, 7, '#171c1d');
      g.translate(0, ty); rect(-36, -420, 72, 160, grad(-36, 0, 36, 0, '#a9b2af', '#ffffff', '#dfe3df', '#8b9693')); rect(-54, -266, 108, 26, steelG(-54, 54)); for (const x of [-40, 40]) rect(x - 6, -272, 12, 38, '#59655f'); rect(-70, -240, 140, 14, steelG(-70, 70));
      rect(-104, -226, 208, 150, '#eef1ee'); path([[-92, -76], [92, -76], [170, -2], [-170, -2]], true); g.fillStyle = `rgba(29,143,196,${0.06 + 0.26 * speed})`; g.fill(); rect(-92, -120, 184, 44, `rgba(29,143,196,${0.05 + 0.2 * speed})`);
      hatch(-108, -226, 216, 12); for (const s of [-1, 1]) { const x = s < 0 ? -108 : 96; hatch(x, -214, 12, 10); hatch(x, -152, 12, 76); g.fillStyle = '#45535a'; for (let i = 0; i < 3; i++) rect(x, -198 + i * 15, 12, 4); path([[s * 96, -76], [s * 108, -76], [s * 184, -2], [s * 170, -2]], true); g.fillStyle = '#45535a'; g.fill(); g.strokeStyle = '#1d2628'; g.stroke(); }
      rect(-94, -146, 188, 10, '#22292b'); rect(-94, -110, 188, 8, '#22292b'); const bl = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + turn; return [Math.cos(a), Math.sin(a), Math.cos(a + 0.5)]; }).sort((a, b) => a[1] - b[1]);     // the fan from the side
      const blade = q => { path([[q[0] * 26, -136], [q[0] * 86, -136], [q[2] * 86, -110], [q[2] * 26, -110]], true); g.fillStyle = tint('#62777f', mix(0.65, 1.45, (q[1] + 1) / 2)); g.fill(); g.strokeStyle = 'rgba(15,20,22,.6)'; g.lineWidth = 1; g.stroke(); }; bl.filter(q => q[1] < 0).forEach(blade); rect(-28, -142, 56, 36, grad(-28, 0, 28, 0, '#1c2325', '#5d6c70', '#1c2325')); bl.filter(q => q[1] >= 0).forEach(blade);
      g.strokeStyle = '#1c2325'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(90, -206); g.bezierCurveTo(150, -214, 120, -300, 62, -330); g.stroke(); g.strokeStyle = RED; g.lineWidth = 2; g.stroke();
      const held = on && !stuck && here > 0.98, open = i => !held || Math.abs(-162 + i * 27) > 150;            // air goes in where no label covers a hole
      if (speed > 0.05) for (const p of air) { p.a = (p.a + dt * 0.55 * speed) % 1; if (!open(p.h)) { p.h = held ? (p.h % 2 ? 0 : 12) : Math.floor(R() * 13); } const hx = -162 + p.h * 27, a = p.a, side = Math.sign(p.o) || 1; let x, y;
        if (a < 0.3) { const q = a / 0.3; x = hx + (held ? Math.sign(hx) * 60 * (1 - q) ** 2 : p.o * 26 * (1 - q)); y = mix(20 + 58 * (1 - down), 20, q); } else if (a < 0.45) { x = hx; y = mix(20, -4, (a - 0.3) / 0.15); } else if (a < 0.7) { const q = (a - 0.45) / 0.25; x = mix(hx, p.o * 80, soft(q)); y = mix(-4, -105, q); } else if (a < 0.8) { x = p.o * 80; y = mix(-105, -178, (a - 0.7) / 0.1); } else { x = mix(p.o * 80, side * 215, (a - 0.8) / 0.2); y = -178 - 14 * (a - 0.8) / 0.2; }
        if (a >= 0.45) { const lim = y > -76 ? mix(164, 88, (-2 - y) / 74) : a < 0.8 ? 86 : 999; x = clamp(x, -lim, lim); }
        g.globalAlpha = Math.min(1, a * 8, (1 - a) * 8) * speed; g.fillStyle = a < 0.7 ? '#0d7fb5' : '#d98324'; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
      rect(-186, -2, 372, 8, steelG(-186, 186)); for (let i = 0; i <= 13; i++) { const a = Math.max(-186, -162 + (i - 1) * 27 + 5), b = Math.min(186, -162 + i * 27 - 5); rect(a, 6, b - a, 12, '#2b3336'); } for (let i = 0; i < 13; i++) rect(-167 + i * 27, -2, 10, 8, '#eef1ee');
      if (on && !stuck) label(mix(560, 0, here), 19, code); else if (drop) { drop.v += dt * 260; drop.y = Math.min(98, drop.y + drop.v * dt); drop.a = Math.sin(drop.y * 0.06) * 0.16 * (1 - drop.y / 98); label(Math.sin(drop.y * 0.05) * 16, 20 + drop.y, code, drop.a); } g.restore();
      const X = x => W / 2 - (W < 600 ? 26 : 0) + x * u, Y = y => H / 2 + 34 * u + y * u, sz = W < 600 ? 13 : 16, note = (s, x, y, tx, tyy, al = 'left') => { const k = al === 'left' ? -7 : 7; g.strokeStyle = INK; g.lineWidth = 1.3; path([[X(x), Y(y)], [X(tx) + k, Y(tyy)]]); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(X(x), Y(y), 3, 0, TAU); g.fill(); s.split('\n').forEach((q, i) => text(q, X(tx), Y(tyy) + i * sz * 1.25, { size: sz, align: al })); };
      note('Server fan', 80, -123 + ty, 205, -120); note('Low pressure', 60, -40 + ty, 205, -62); note(W < 600 ? 'Plate' : 'Plate with holes', 168, 10 + ty, 205, 4); if (W >= 600) { note('Air out', -104, -182 + ty, -205, -205, 'right'); note('Sorting label,\nsticky side down', on ? (stuck ? -140 + bx : -140 + mix(560, 0, here)) : -140, on ? (stuck ? 124 : 24 + ty) : 26 + drop.y, -205, 40, 'right'); }
    },
  };
})();

/* ---------- The rollout: 40 units in one invented hub ---------- */
pics.roll = (() => {
  const COLS = 5, ROWS = 8, DX = 6.6, DY = 3.5, v = 0.42, every = 3.1, box = { H: 0.3 }, still = document.createElement('canvas'), q = still.getContext('2d'); let t = 0, n = 0, own = false, key = '', turn = 0;
  const m = solveMeeting({ x: -0.55, y: 0, z: box.H, dir: { x: 0, y: 0, z: -1 } }, v, 0, 0.3), plan = { tGo: 0.3, T: m.T, X: m.X, Y: 0, Z: box.H, dir: { x: 0, y: 0, z: -1 }, v, hop: 0, Tback: m.T * 0.92 }; plan.tEnd = 0.3 + m.T + CFG.press + plan.Tback;
  const cells = []; for (let r = 0; r < ROWS; r++) for (let c = COLS - 1; c >= 0; c--) { const R = rng(r * 9 + c + 2); cells.push({ x: (c - 2) * DX, y: (r - 3.5) * DY, no: (ROWS - 1 - r) * COLS + c, off: R() * every, seed: Math.floor(R() * 99) }); }
  const X0 = -2.4, X1 = 2.5, cross = c => (c - 2) * DX + 3.15, CW = 0.9, yA = -4.6 * DY, yB = 4.4 * DY;
  const at = (c, fn) => { const o = [cam.cx, cam.cy], [x, y] = P(c.x, c.y, 0); cam.cx = x; cam.cy = y; fn(); [cam.cx, cam.cy] = o; };
  const mini = (R, x, y, yaw, code) => { const L = 0.36 + 0.2 * R, B = 0.3 + 0.12 * R, T = 0.16 + 0.2 * ((R * 7) % 1); solid(x, y, 0, L, B, T, TONES[Math.floor(R * 5.99)], yaw); if (code && plane([x - 0.11, y - 0.07, T + 0.002], [1, 0, 0], [0, 1, 0])) { rect(0, 0, 220, 140, '#fffef9'); rect(0, 0, 220, 84, code.color); flat(); } };
  function hub() {                                       // everything that stands still, drawn once for each number of units
    flat(); g.clearRect(0, 0, W, H); const xa = -2.75 * DX, xb = 2.85 * DX, yb = yA - 0.9;
    if (plane([xa, yb, FLOOR], [1, 0, 0], [0, 1, 0])) { const w = (xb - xa) * 1000, h = (yB - yb + 1.6) * 1000; rect(0, 0, w, h, grad(0, 0, w, h, '#cfccc1', '#dcd8cc', '#e4e0d5')); g.strokeStyle = 'rgba(80,88,84,.18)'; g.lineWidth = 30; for (let u = 0; u < w; u += 4400) { path([[u, 0], [u, h]]); g.stroke(); } for (let u = 0; u < h; u += 4400) { path([[0, u], [w, u]]); g.stroke(); } flat(); }
    const door = (nn, w, h) => { if (nn !== 'front' && nn !== 'left') return; rect(0, h - 900, w, 900, 'rgba(40,60,66,.16)'); for (let u = 1300, i = 0; u < w - 3000; u += 4100, i++) { rect(u - 160, h - 3360, 3000, 3360, '#e2b02a'); rect(u, h - 3200, 2680, 3200, i % 3 ? '#e9ece8' : '#2b3437'); if (i % 3) for (let k = 1; k < 7; k++) rect(u, h - 3200 + k * 450, 2680, 34, '#b9c1bd'); else { rect(u + 260, h - 2700, 2160, 2700, '#59666a'); rect(u + 260, h - 900, 2160, 900, '#a87a4c'); rect(u + 1000, h - 1500, 1100, 640, '#c79a68'); } } rect(0, 0, w, 380, '#7c8a88'); };
    solid((xa + xb) / 2, yb - 0.15, FLOOR, xb - xa, 0.3, 5.2, '#c3c9c4', 0, door); solid(xb + 0.15, (yb + yB + 1.6) / 2, FLOOR, 0.3, yB + 1.6 - yb, 5.2, '#b7beb9', 0, door);
    for (let c = COLS - 1; c >= 0; c--) { const x = cross(c); shade(x, (yA + yB) / 2, FLOOR, CW + 0.2, yB - yA, 0, 1.2); solid(x, (yA + yB) / 2, -0.14, CW + 0.14, yB - yA, 0.14, '#a9b2af', 0, (nn, w, h) => { if (nn === 'top') rect(70, 0, w - 140, h, grad(0, 0, w, 0, '#23292b', '#3b4447', '#23292b')); }); for (let y = yA + 1; y < yB; y += 3.5) solid(x - CW / 2, y, FLOOR, 0.1, 0.1, -FLOOR - 0.14, '#5f6c6a'); }
    for (const c of cells) at(c, () => {
      const on = c.no < n; if (plane([-1.5, -1.62, FLOOR], [1, 0, 0], [0, 1, 0])) { g.strokeStyle = on ? '#e2b02a' : 'rgba(40,52,52,.5)'; g.lineWidth = 60; if (!on) g.setLineDash([260, 200]); g.strokeRect(0, 0, 3000, 2320); g.setLineDash([]); flat(); }
      if (on) { const p = CFG.printer; g.strokeStyle = 'rgba(70,84,84,.55)'; g.lineWidth = 1; for (const [a, b] of [[[-1.5, -1.62], [1.5, -1.62]], [[1.5, -1.62], [1.5, -0.6]]]) { for (const z of [FLOOR + 0.2, 0.3, 1.1]) { path([P(...a, z), P(...b, z)]); g.stroke(); } for (let i = 0; i <= 6; i++) { const x = mix(a[0], b[0], i / 6), y = mix(a[1], b[1], i / 6); path([P(x, y, FLOOR), P(x, y, 1.1)]); g.stroke(); } } for (const [x, y] of [[-1.5, -1.62], [1.5, -1.62], [1.5, -0.6]]) solid(x, y, FLOOR, 0.07, 0.07, 1.9, '#f0b81e'); solid(-1.05, -1.3, FLOOR, 0.5, 0.36, 1.7, '#d9ddd8'); robotBase(); solid(p.x, p.y, FLOOR, 0.44, 0.4, 1.07, '#3a4648'); tube(p.x + 0.1, p.y, 0.32, 0.42, 0.09, '#f4f2ea'); }
      belt(X0, X1, 0, { legs: false }); shade(0, 0.2, FLOOR, X1 - X0, 0.8, 0, 0.8); for (const x of [-2.2, -0.7, 0.8, 2.2]) solid(x, 0.46, FLOOR, 0.08, 0.08, -FLOOR - 0.14, '#5f6c6a'); belt(X0, X1, 0, { legs: false });
      if (on) { solid(-1.7, -0.58, FLOOR, 0.08, 0.08, 1.95, '#5f6c6a'); solid(-1.7, -0.28, 1.16, 0.07, 0.65, 0.06, '#5f6c6a'); solid(-1.7, 0, 1.02, 0.2, 0.14, 0.14, '#2a3335'); }
    });
    for (let c = 0; c < COLS; c++) for (const r of [1, 4, 6]) person(cross(c) + 0.86, (r - 3.2) * DY + c * 0.4, c + r, (c + r) % 2 ? '#e8622a' : '#c9d32c', ['#8a5a3c', '#d2a07a', '#b57f58'][(c + r) % 3], -1);
  }
  return {
    height: () => W < 600 ? 460 : 720, still: 12,
    set(k, val) { n = val; own = true; },
    draw(dt) {
      t += dt; turn += dt * 30; if (!own) n = Math.min(40, Math.floor(Math.max(0, t - 0.6) * 4)); say('#oRoll', `${n} of 40`); const e = $('#iRoll'); if (e && !own) e.value = n;
      const phone = W < 600, S = phone ? 21 : Math.min(W / 45, 32), pan = phone && !calm ? Math.sin(t * 0.16) * 190 : 0; look(0.5, 0.56, S, W / 2 + (phone ? 0 : -8), H * 0.53);
      const id = [W, H, ratio, n].join(), wide = phone ? 860 : W; if (id !== key) { key = id; const main = g, w0 = W, h0 = H, k0 = ratio; still.width = Math.round(wide * ratio); still.height = Math.round(H * ratio); use(q, wide, h0, k0); cam.cx = wide / 2; hub(); use(main, w0, h0, k0); }
      flat(); g.clearRect(0, 0, W, H); const left = (W - wide) / 2 + pan; g.drawImage(still, left, 0, wide, H); cam.cx = left + wide / 2;
      for (let c = COLS - 1; c >= 0; c--) for (let i = 0; i < 16; i++) { const y = yA + ((i * (yB - yA) / 16 + t * 0.55) % (yB - yA)), R = ((i * 37 + c * 11) % 50) / 50; mini(R, cross(c), y, 0.2, CODES[(i * 3 + c) % 5]); }
      for (const c of cells) { const [sx, sy] = P(c.x, c.y, 0); if (sx < -120 || sx > W + 120) continue; at(c, () => {
        const on = c.no < n, u = t + c.off, cyc = Math.floor(u / every), a = u - cyc * every, seen = [];
        for (let i = -1; i <= 2; i++) { const x = -0.55 + v * (a + i * every); if (x < X0 + 0.3 || x > X1 - 0.3) continue; const no = cyc - i, R = ((no * 29 + c.seed) % 50 + 50) % 50 / 50, k = CODES[((no + c.seed) % 5 + 5) % 5]; seen.push([R, x, 0, 0.12 - 0.24 * R, on && (i > 0 || (i === 0 && a > plan.tGo + plan.T)) ? k : null, k, i]); }
        for (const p of seen) mini(...p.slice(0, 5)); if (on) { const now = seen.find(p => p[6] === 0); robotArm(a > plan.tGo && a < plan.tEnd ? toolAt(plan, a) : idle(), now && a < plan.tGo + plan.T ? now[5] : null, turn); }
      }); }
    },
  };
})();

/* ================= The buttons ================= */
show(pics);
press('.bins button', b => { const p = pics.sort; p.act(+b.dataset.bin); if (!p.it.play) { p.it.draw(0); for (let i = 0; i < 30; i++) p.it.draw(0.05); } });
press('[data-sort]', b => { pics.sort.mode(b.dataset.sort); pics.sort.it.touch(); }); press('#spotBtn', () => { pics.spot.act(); pics.spot.it.touch(); }); press('#fanBtn', () => { pics.fan.act(); pics.fan.it.touch(); });
press('[data-how]', b => { pics.meet.set('how', +b.dataset.how); pics.meet.it.touch(); }); press('#nearBtn', () => { pics.near.best(); pics.near.it.touch(); });
for (const [id, pic, key] of [['#iMeetV', 'meet', 'v'], ['#iMeetD', 'meet', 'wait'], ['#iMeetR', 'meet', 'rounds'], ['#iRoll', 'roll', 'n'], ['#iNearX', 'near', 'at'], ['#iNearG', 'near', 'gap']]) $(id).addEventListener('input', e => { pics[pic].set(key, +e.target.value); pics[pic].it.touch(); });
