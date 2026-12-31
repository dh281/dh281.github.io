// The drawing kit for the moving pictures below the simulation, and the clock that runs them.
// Used by story.js and plan.js. Units: metres. x = along the belt, y = towards the viewer, z = up from the belt.
import { CFG, arm, rng } from 'app/engine';

const NARROW = '"Arial Narrow","Avenir Next Condensed","Roboto Condensed","Helvetica Neue",Arial,sans-serif', BODY = '"Avenir Next","Segoe UI","Helvetica Neue",Arial,sans-serif';
const INK = '#182022', PAPER = '#f2efe7', RED = '#c83524', GREEN = '#23804a', FLOOR = -0.75, TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, s) => a + (b - a) * s, soft = s => { s = clamp(s); return s * s * (3 - 2 * s); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tint = (h, k) => `rgb(${rgb(h).map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))).join(',')})`;   // below 1 darker, above 1 lighter

/* ================= 1. Drawing kit ================= */
let g, W, H, ratio;                                   // the picture being drawn now
const cam = {}, seats = [];
const join = fn => seats.push(fn);                    // a file with pictures joins, and is told which picture is drawn now
function use(ctx, w, h, k) { g = ctx; W = w; H = h; ratio = k; for (const fn of seats) fn(g, W, H, ratio); }
function look(yaw, pitch, scale, cx, cy) { Object.assign(cam, { c: Math.cos(yaw), s: Math.sin(yaw), sp: Math.sin(pitch), cp: Math.cos(pitch), S: scale, cx, cy }); }
const P = (x, y, z) => [cam.cx + cam.S * (x * cam.c + y * cam.s), cam.cy + cam.S * ((y * cam.c - x * cam.s) * cam.sp - z * cam.cp)];
const flat = () => g.setTransform(ratio, 0, 0, ratio, 0, 0);
function plane(o, u, v) {                             // draw on any flat face, in millimetres
  const O = P(...o), k = cam.S / 1000, U = [(u[0] * cam.c + u[1] * cam.s) * k, ((u[1] * cam.c - u[0] * cam.s) * cam.sp - u[2] * cam.cp) * k], D = [(v[0] * cam.c + v[1] * cam.s) * k, ((v[1] * cam.c - v[0] * cam.s) * cam.sp - v[2] * cam.cp) * k];
  if (U[0] * D[1] - U[1] * D[0] <= 1e-9) return false;     // seen from behind
  g.setTransform(ratio * U[0], ratio * U[1], ratio * D[0], ratio * D[1], ratio * O[0], ratio * O[1]); return true;
}
const rect = (x, y, w, h, c) => { if (c) g.fillStyle = c; g.fillRect(x, y, w, h); };
const path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); };
const grad = (x0, y0, x1, y1, ...st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => q.addColorStop(i / (st.length - 1), c)); return q; };
const sheet = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const R0 = rng(5);
const fibre = sheet(512, 512, (q, w, h) => { for (let i = 0; i < 2600; i++) { q.fillStyle = R0() < 0.5 ? 'rgba(70,40,10,.10)' : 'rgba(255,240,215,.13)'; q.fillRect(R0() * w, R0() * h, 6 + R0() * 34, 1); } for (let y = 0; y < h; y += 7) { q.fillStyle = 'rgba(70,40,10,.035)'; q.fillRect(0, y, w, 3); } });
const rubber = sheet(1024, 256, (q, w, h) => { for (let i = 0; i < 900; i++) { q.fillStyle = `rgba(${R0() < 0.6 ? '255,255,255' : '0,0,0'},${(R0() * 0.055).toFixed(3)})`; q.fillRect(R0() * w, R0() * h, 20 + R0() * 150, 1 + R0() * 2); } });
const net = sheet(28, 28, q => { q.fillStyle = '#b9bfb2'; q.fillRect(0, 0, 28, 28); q.fillStyle = '#56655d'; for (const [x, y] of [[2, 2], [16, 2], [2, 16], [16, 16]]) q.fillRect(x, y, 9, 9); });

// a box anywhere: calls paint(name, w, h) on each face that can be seen
function solid(x, y, z, L, B, T, color, yaw = 0, paint) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, w, h) => [x + u * c - w * s, y + u * s + w * c, z + h], a = L / 2, b = B / 2, m = 1000;
  const light = (nx, ny) => 0.7 + 0.24 * Math.max(0, -0.5 * nx + 0.85 * ny);
  const f = (name, o, u, v, w, h, k) => { if (!plane(o, u, v)) return; rect(0, 0, w, h, tint(color, k)); if (paint) paint(name, w, h, k); };
  f('front', at(-a, b, T), [c, s, 0], [0, 0, -1], L * m, T * m, light(-s, c)); f('back', at(a, -b, T), [-c, -s, 0], [0, 0, -1], L * m, T * m, light(s, -c));
  f('left', at(-a, -b, T), [-s, c, 0], [0, 0, -1], B * m, T * m, light(-c, -s)); f('right', at(a, b, T), [s, -c, 0], [0, 0, -1], B * m, T * m, light(c, s));
  f('top', at(-a, -b, T), [c, s, 0], [-s, c, 0], L * m, B * m, 1.06); flat();
}
function tube(x, y, z0, z1, r, color, r1 = r) {       // upright round part
  const [cx, a] = P(x, y, z0), [, b] = P(x, y, z1), q = cam.S * r, q1 = cam.S * r1, e = cam.sp;
  g.fillStyle = grad(cx - q, 0, cx + q, 0, tint(color, 0.72), tint(color, 1.25), color, tint(color, 0.55)); g.beginPath(); g.moveTo(cx - q1, b); g.lineTo(cx - q, a); g.ellipse(cx, a, q, q * e, 0, Math.PI, 0, true); g.lineTo(cx + q1, b); g.fill();
  g.fillStyle = tint(color, 1.15); g.beginPath(); g.ellipse(cx, b, q1, q1 * e, 0, 0, TAU); g.fill();
}
function shade(x, y, z, L, B, yaw = 0, k = 1) {       // soft shadow under a thing
  if (!plane([x, y, z], [1, 0, 0], [0, 1, 0])) return; g.rotate(yaw); g.fillStyle = `rgba(20,24,24,${0.085 * k})`;
  for (let i = 0; i < 5; i++) { const e = i * 17; g.beginPath(); g.roundRect(-L * 500 - e + 12, -B * 500 - e + 16, L * 1000 + 2 * e, B * 1000 + 2 * e, 10 + e); g.fill(); } flat();
}
const text = (s, x, y, { size = 15, color = INK, align = 'left', font = BODY, weight = 600 } = {}) => { g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); };
function tag(s, x, y, color = INK, up = 24, ink = '#fff') {     // a small flag with its point at x, y
  const size = W < 600 ? 13 : 15; g.font = `600 ${size}px ${BODY}`; const w = g.measureText(s).width + 18, h = size + 13, cx = clamp(x, w / 2 + 6, W - w / 2 - 6);
  g.strokeStyle = color; g.lineWidth = 1.5; path([[x, y], [x, y - up]]); g.stroke(); g.fillStyle = color; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); g.beginPath(); g.roundRect(cx - w / 2, y - up - h, w, h, 5); g.fill(); text(s, cx, y - up - h / 2 + 0.5, { size, color: ink, align: 'center' });
}

/* ---------- labels and parcels ---------- */
function codeLabel(l, b, code) {                      // the new label: one color, one number
  rect(0, 0, l, b, '#fffef9'); rect(0, 0, l, b * 0.36, code.color); g.fillStyle = '#15181c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${b * (code.text.length > 5 ? 0.44 : 0.56)}px ${NARROW}`; g.fillText(code.text, l / 2, b * 0.69, l * 0.92);
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1; g.strokeRect(0, 0, l, b);
}
function shipLabel(l, b, zip, id = 1) {               // the label that is already there, invented
  rect(0, 0, l, b, '#fbfaf5'); const n = '#2a2e33';
  if (zip) { g.fillStyle = n; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `600 ${b * 0.12}px ${BODY}`; g.fillText('SHIP TO', l * 0.06, b * 0.12); for (const [y, w] of [[0.24, 0.5], [0.33, 0.38]]) rect(l * 0.06, b * y, l * w, b * 0.04, '#777b7c'); g.fillStyle = n; g.font = `700 ${b * 0.17}px ${BODY}`; g.fillText(zip, l * 0.06, b * 0.5); }
  else for (const [y, w] of [[0.1, 0.5], [0.2, 0.62], [0.3, 0.42], [0.42, 0.55]]) rect(l * 0.07, b * y, l * w, b * 0.055, '#5c6163');
  rect(l * 0.72, b * 0.09, l * 0.2, b * 0.36, n); rect(l * 0.76, b * 0.15, l * 0.12, b * 0.24, '#fbfaf5');
  rect(l * 0.05, b * 0.6, l * 0.9, b * 0.018, n); const r = rng(id * 7 + 3); for (let x = l * 0.07; x < l * 0.92;) { const w = l * (0.006 + 0.02 * r()); rect(x, b * 0.67, w, b * 0.25, n); x += w + l * (0.007 + 0.014 * r()); }
}
const TONES = ['#c59763', '#d0a674', '#b88954', '#d9b88a', '#c9a06e', '#bd9262'], BAGS = ['#e9e7df', '#aebcc4', '#8d99a0'];
const blob = (l, b, k, lump) => { g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, c = Math.cos(a), s = Math.sin(a), r = k * (1 + lump * Math.sin(a * 5 + 1) + lump * 0.6 * Math.sin(a * 8)); g.lineTo(Math.sign(c) * Math.abs(c) ** 0.52 * l * 500 * r, Math.sign(s) * Math.abs(s) ** 0.52 * b * 500 * r); } g.closePath(); };
function parcel(p, x, y, z, { shadow = 1 } = {}) {
  const yaw = p.yaw || 0, i = Math.floor((p.tone ?? 0.3) * 5.99), c = Math.cos(yaw), s = Math.sin(yaw);
  if (shadow) shade(x, y, z + 0.001, p.L, p.W, yaw, shadow);
  const onTop = fn => { if (plane([x, y, z + p.H], [c, s, 0], [-s, c, 0])) fn(); flat(); };
  const stick = (u, w, l, b, fn) => { g.save(); g.translate((u - l / 2) * 1000, (w - b / 2) * 1000); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 3; rect(0, 0, l * 1000, b * 1000, '#fff'); g.shadowBlur = 0; fn(l * 1000, b * 1000); g.restore(); };
  const labels = () => { if (p.old) stick(p.old.u, p.old.w, p.old.l, p.old.b, (l, b) => shipLabel(l, b, p.zip, p.id)); if (p.new && p.new.face !== 'side') stick(p.new.u, p.new.w, p.new.l || CFG.label.l, p.new.b || CFG.label.w, (l, b) => codeLabel(l, b, p.code)); };
  if (p.kind === 'box' || !p.kind) {
    const color = TONES[i], tape = i % 2 ? 'rgba(236,214,170,.72)' : 'rgba(150,104,54,.5)', a = p.L * 500, t = 26;
    solid(x, y, z, p.L, p.W, p.H, color, yaw, (n, w, h, k) => {
      g.globalAlpha = 0.9; g.drawImage(fibre, 0, 0, w, h); g.globalAlpha = 1; const topf = n === 'top';
      rect(0, 0, w, h, topf ? grad(0, 0, w, h, 'rgba(255,250,235,.22)', 'rgba(255,250,235,0)', 'rgba(60,34,10,.10)') : grad(0, 0, 0, h, 'rgba(255,245,225,.12)', 'rgba(60,34,10,.02)', 'rgba(50,28,8,.3)'));
      if (topf) { rect(0, h / 2 - 1.2, w, 2.4, 'rgba(70,42,16,.55)'); rect(0, h / 2 - t, w, 2 * t, tape); rect(0, h / 2 - t, w, 3, 'rgba(255,255,255,.28)'); g.strokeStyle = 'rgba(255,246,226,.55)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); }
      else {
        if (n === 'left' || n === 'right') { const d = Math.min(70, h * 0.45); rect(w / 2 - t, 0, 2 * t, d, tape); }
        rect(0, 0, w, 2.5, 'rgba(255,246,226,.6)'); rect(0, h - 3, w, 3, 'rgba(50,28,8,.35)'); g.fillStyle = 'rgba(74,44,18,.6)';
        if (h > 170 && i % 3 !== 1) { const q = Math.min(46, h * 0.16), y0 = h - q * 1.7; for (const x0 of [w - q * 1.5, w - q * 2.7]) { path([[x0, y0], [x0 + q * 0.42, y0 + q * 0.45], [x0 + q * 0.14, y0 + q * 0.45], [x0 + q * 0.14, y0 + q], [x0 - q * 0.14, y0 + q], [x0 - q * 0.14, y0 + q * 0.45], [x0 - q * 0.42, y0 + q * 0.45]], true); g.fill(); } rect(w - q * 3.2, y0 + q * 1.12, q * 2.3, 4); }
      }
      if (n === 'front' && p.new?.face === 'side') { g.save(); g.translate(w / 2 + p.new.u * 1000 - CFG.label.l * 500, (p.H - p.new.z) * 1000 - CFG.label.w * 500); codeLabel(CFG.label.l * 1000, CFG.label.w * 1000, p.code); g.restore(); }
    });
    onTop(() => { g.beginPath(); g.rect(-a, -p.W * 500, 2 * a, p.W * 1000); labels(); });
    return;
  }
  const mesh = p.kind === 'mesh', color = mesh ? '#9aa596' : BAGS[i % 3], n = 34;      // bags: built from thin slices
  for (let k = 0; k <= n; k++) {
    const q = k / n, r = q < 0.3 ? mix(0.9, 1, Math.sin(q / 0.3 * Math.PI / 2)) : Math.sqrt(1 - ((q - 0.3) / 0.7) ** 2 * 0.5); plane([x, y, z + p.H * q], [c, s, 0], [-s, c, 0]);
    blob(p.L, p.W, r, mesh ? 0.03 : 0.018); g.fillStyle = tint(color, mix(0.56, 1.1, q ** 0.8)); g.fill(); if (mesh && k % 2 === 0) { g.globalAlpha = 0.55; g.fillStyle = g.createPattern(net, 'repeat'); g.fill(); g.globalAlpha = 1; }
  }
  g.save(); g.clip(); rect(-900, -900, 1800, 1800, grad(-p.L * 500, -p.W * 500, p.L * 500, p.W * 500, 'rgba(255,255,255,.4)', 'rgba(255,255,255,0)', 'rgba(20,30,30,.16)'));
  g.lineWidth = 5; for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? 'rgba(255,255,255,.32)' : 'rgba(30,40,40,.13)'; const u = (k / 5 - 0.5) * p.L * 800; g.beginPath(); g.moveTo(u, -p.W * 460); g.quadraticCurveTo(u + 40, -p.W * 200, u + 8, -p.W * 120); g.moveTo(u + 20, p.W * 460); g.quadraticCurveTo(u - 26, p.W * 260, u + 14, p.W * 150); g.stroke(); }
  if (!mesh) { rect(-p.L * 500, -p.W * 500, 22, p.W * 1000, 'rgba(255,255,255,.35)'); } g.restore(); flat(); onTop(labels);
}

/* ---------- the hall ---------- */
function belt(x0, x1, run, { y = 0, z = 0, w = CFG.belt.w, legs = true, frontRail = true } = {}) {
  const b = w / 2, L = (x1 - x0) * 1000, steel = '#b4bbb8';
  if (legs) { shade((x0 + x1) / 2, y + 0.12, FLOOR, x1 - x0, w + 0.1, 0, 1.3); for (let x = Math.ceil(x0 / 1.3) * 1.3; x < x1; x += 1.3) for (const s of [-1, 1]) { solid(x, y + s * (b - 0.02), FLOOR, 0.16, 0.12, 0.02, '#4d5856'); solid(x, y + s * (b - 0.02), FLOOR, 0.07, 0.06, z - FLOOR - 0.1, '#5f6c6a'); } solid((x0 + x1) / 2, y, z - 0.42, x1 - x0, 0.05, 0.06, '#6d7a78'); }
  solid((x0 + x1) / 2, y - b - 0.03, z - 0.14, x1 - x0, 0.06, 0.17, steel);
  if (plane([x0, y - b, z], [1, 0, 0], [0, 1, 0])) {
    rect(0, 0, L, w * 1000, '#31383a'); g.save(); g.beginPath(); g.rect(0, 0, L, w * 1000); g.clip(); const off = ((run * 1000) % 2400 + 2400) % 2400; for (let u = off - 2400; u < L; u += 2400) { g.drawImage(rubber, u, 0, 2400, w * 1000); g.strokeStyle = 'rgba(210,220,220,.22)'; g.lineWidth = 5; path([[u + 700, 0], [u + 760, w * 1000]]); g.stroke(); }
    rect(0, 0, L, w * 1000, grad(0, 0, 0, w * 1000, 'rgba(0,0,0,.38)', 'rgba(255,255,255,.07)', 'rgba(255,255,255,.02)', 'rgba(0,0,0,.3)')); g.restore(); flat();
  }
  if (frontRail) solid((x0 + x1) / 2, y + b + 0.03, z - 0.14, x1 - x0, 0.06, 0.17, steel, 0, (n, W0, H0) => {
    if (n === 'top') { rect(0, 0, W0, H0, 'rgba(255,255,255,.35)'); return; } if (n !== 'front') return;
    rect(0, 0, W0, H0, grad(0, 0, 0, H0, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)', 'rgba(20,30,30,.32)')); rect(0, H0 - 44, W0, 18, '#f0b81e'); g.fillStyle = 'rgba(30,40,40,.55)'; for (let u = 120; u < W0; u += 325) { g.beginPath(); g.arc(u, 46, 9, 0, TAU); g.fill(); } g.fillStyle = 'rgba(30,40,40,.35)'; for (let u = 1500; u < W0; u += 2600) rect(u, 0, 4, H0);
  });
}
function person(x, y, t, vest = '#e8622a', skin = '#a9754f', yaw = 1, way = 'work') {      // someone at work, standing or walking, seen from a distance
  const S = cam.S, z = FLOOR, line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w * S; g.lineCap = g.lineJoin = 'round'; path(pts.map(p => P(x + p[0], y + p[1], z + p[2]))); g.stroke(); }, busy = way === 'work', step = way === 'walk' ? Math.sin(t * 7) * 0.17 : 0, r = busy ? Math.sin(t * 1.7) * 0.5 + 0.5 : 0, hx = busy ? 0.3 * yaw + 0.14 * r * yaw : 0.25 - step, hz = busy ? 1.02 + 0.16 * r : 0.86, back = busy ? hx - 0.07 : step - 0.25;
  shade(x, y, z, 0.42, 0.3, 0, 1);
  for (const s of [-1, 1]) { const f = s * (0.09 + step), up = 0.06 + Math.max(0, s * step * 0.3); line([[f, 0, up], [s * 0.1 + f * 0.3, 0, 0.45], [s * 0.08, 0, 0.86]], 0.145, '#36424e'); line([[f, 0.02, up - 0.01], [f + 0.05 * yaw, 0.09, up - 0.02]], 0.1, '#1e2426'); }
  line([[-0.18, 0, 1.34], [-0.2 + 0.1 * yaw, 0.05, 1.12], [back, 0.06, hz]], 0.085, tint(vest, 0.75)); line([[0, 0, 0.92], [0, 0, 1.28]], 0.35, vest); line([[-0.12, 0, 1.36], [0.12, 0, 1.36]], 0.17, vest); line([[-0.165, 0.02, 0.98], [0.165, 0.02, 0.98]], 0.045, '#eef1ea'); for (const s of [-1, 1]) line([[s * 0.1, 0.02, 1.0], [s * 0.1, 0.02, 1.4]], 0.035, '#eef1ea');
  line([[0.2, 0, 1.34], [0.2 + 0.06 * yaw, 0.08, 1.12], [hx, 0.1, hz]], 0.085, tint(vest, 0.92)); line([[hx, 0.1, hz], [hx + 0.02, 0.1, hz]], 0.1, '#30383a'); line([[0, 0, 1.46], [0, 0, 1.52]], 0.09, skin);
  const [cx, cy] = P(x + 0.015 * yaw, y, z + 1.64); g.fillStyle = skin; g.beginPath(); g.ellipse(cx, cy, 0.096 * S, 0.122 * S, 0, 0, TAU); g.fill(); g.fillStyle = '#26303a'; g.beginPath(); g.ellipse(cx, cy - 0.03 * S, 0.107 * S, 0.105 * S, 0, Math.PI, TAU); g.fill(); g.fillRect(cx - (yaw < 0 ? 0.17 : 0.107) * S, cy - 0.045 * S, 0.277 * S, 0.026 * S);
}
function column(x, y) { shade(x, y, FLOOR, 0.44, 0.44, 0, 1); solid(x, y, FLOOR, 0.26, 0.26, 7, '#93a09f', 0, (n, w, h) => { rect(w * 0.36, 0, w * 0.28, h, 'rgba(30,45,45,.2)'); }); solid(x, y, FLOOR, 0.4, 0.4, 1.05, '#f0b81e', 0, (n, w, h) => { if (n !== 'top') for (const q of [0.22, 0.62]) rect(0, h * q, w, h * 0.15, '#22292a'); }); }
function cage(x, y, seed) {                          // roll cage with parcels
  const r = rng(seed); shade(x, y, FLOOR, 0.95, 0.8); solid(x, y, FLOOR + 0.12, 0.9, 0.75, 0.05, '#5a6866'); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const T = r.r(0.24, 0.34); parcel({ L: 0.4, W: 0.62, H: T, tone: r() }, x - 0.21 + k * 0.42, y, FLOOR + 0.17 + i * 0.32, { shadow: 0 }); }
  g.lineWidth = Math.max(1, cam.S * 0.013); g.strokeStyle = '#74827f'; for (let k = 0; k <= 8; k++) { const u = x - 0.45 + 0.9 * k / 8; path([P(u, y + 0.375, FLOOR + 0.15), P(u, y + 0.375, FLOOR + 1.45)]); g.stroke(); } for (const z of [0.18, 0.8, 1.45]) { path([P(x - 0.45, y + 0.375, FLOOR + z), P(x + 0.45, y + 0.375, FLOOR + z)]); g.stroke(); }
}
const FAR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const r = rng(i + 40); return { L: r.r(0.28, 0.6), W: r.r(0.25, 0.45), H: r.r(0.12, 0.5), yaw: r.r(-0.3, 0.3), tone: r(), kind: i % 4 === 3 ? 'soft' : 'box' }; }).map(p => p.kind === 'soft' ? { ...p, H: 0.12 } : p);
function haze(y0, y1, a) { flat(); rect(0, 0, W, H, grad(0, y0, 0, y1, `rgba(242,239,231,${a})`, 'rgba(242,239,231,0)')); }
function hall(t, { back = -2.7, people = 1, cages = true, dx = 0 } = {}) {      // the parcel hub behind the main belt
  flat(); g.clearRect(0, 0, W, H); const q = g.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, Math.max(W * 0.56, 300)); q.addColorStop(0, '#d9d5c9'); q.addColorStop(0.6, '#e3dfd4'); q.addColorStop(1, 'rgba(242,239,231,0)'); rect(0, 0, W, H, q);
  if (plane([0, 0, FLOOR], [1, 0, 0], [0, 1, 0])) { g.strokeStyle = 'rgba(90,96,92,.16)'; g.lineWidth = 12; for (let u = -12; u <= 12; u += 3) { path([[u * 1000, -14000], [u * 1000, 5000]]); g.stroke(); } for (let u = -12; u <= 3; u += 3) { path([[-14000, u * 1000], [14000, u * 1000]]); g.stroke(); } for (const y of [back + 1.0, back - 1.35]) rect(-14000, y * 1000, 28000, 80, 'rgba(226,172,30,.75)'); flat(); }
  for (const [y, v, z, k] of [[back - 3.0, -0.3, 0.05, 3], [back, 0.42, 0, 0]]) {
    for (const x of k ? [-6.2, -2.2, 1.8, 5.8] : []) column(x + dx, y + 1.35); belt(-9, 9, v * t, { y, z, w: 0.8 });
    for (let i = 0; i < 12; i++) { const x = ((i * 1.5 + v * t + k) % 18 + 18) % 18 - 9; parcel(FAR[(i + k) % 12], x, y, z, { shadow: 0.8 }); }
    if (k) haze(0, H * 0.6, 0.86);
  }
  if (cages) { cage(-3.1 + dx, back + 1.15, 3); cage(3.6 + dx, back + 1.2, 8); } if (people) person(1.25 + dx, back + 0.82, t + 1, '#e8622a', '#b57f58', 1); haze(0, H * 0.75, 0.66);
}

/* ---------- the robot ---------- */
function link(a, b, w0, w1, c = '#eef0ec') {
  const A = P(a.x, a.y, a.z), B = P(b.x, b.y, b.z), S = cam.S, n = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / n, ny = (B[0] - A[0]) / n, f = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
  const shape = (k, o) => { const p = w0 * S * k, q = w1 * S * k, ox = nx * o * f * w0 * S, oy = ny * o * f * w0 * S, ang = Math.atan2(ny, nx); g.beginPath(); g.arc(A[0] + ox, A[1] + oy, p, ang, ang + Math.PI); g.arc(B[0] + ox, B[1] + oy, q, ang + Math.PI, ang + TAU); g.closePath(); g.fill(); };
  g.fillStyle = tint(c, 0.52); shape(1, 0); g.fillStyle = tint(c, 0.8); shape(0.93, 0.03); g.fillStyle = c; shape(0.72, 0.2); g.fillStyle = 'rgba(255,255,255,.85)'; shape(0.2, 0.52);
}
const joint = (p, r) => { const [x, y] = P(p.x, p.y, p.z), q = r * cam.S; g.fillStyle = '#59655f'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.fillStyle = grad(x - q, y - q, x + q, y + q, '#dfe4e1', '#8f9b98'); g.beginPath(); g.arc(x, y, q * 0.8, 0, TAU); g.fill(); g.fillStyle = '#6f7c79'; g.beginPath(); g.arc(x, y, q * 0.34, 0, TAU); g.fill(); };
function robotBase() { const { x, y } = CFG.base; shade(x, y, FLOOR, 0.6, 0.6, 0, 1.4); solid(x, y, FLOOR, 0.52, 0.5, 0.62, '#4b595a', 0, (n, w, h) => { if (n !== 'top') rect(0, h - 90, w, 40, '#f0b81e'); }); tube(x, y, FLOOR + 0.62, 0.12, 0.2, '#dfe3df'); tube(x, y, 0.12, 0.5, 0.17, '#eef0ec', 0.14); }
function printer() { const { x, y } = CFG.printer; shade(x, y, FLOOR, 0.5, 0.5); solid(x, y, FLOOR, 0.36, 0.32, 0.72, '#6d7a78'); solid(x, y - 0.02, -0.02, 0.46, 0.4, 0.34, '#3a4648', 0, (n, w, h) => { if (n === 'front') { rect(30, 40, w * 0.45, h * 0.32, '#0f2b33'); rect(44, 56, w * 0.25, 9, '#7fd6ff'); rect(44, 80, w * 0.34, 9, '#58cf8a'); rect(30, h - 80, w - 60, 26, '#141a1b'); } }); solid(x, y + 0.02, 0.32, 0.17, 0.13, 0.05, '#aeb6b3'); tube(x + 0.14, y - 0.1, 0.32, 0.42, 0.075, '#f4f2ea'); }
let lastArm = null;
function robotArm(pose, code, turn = 0) {
  const j = arm(pose.pos, pose.dir) || lastArm; if (!j) return; lastArm = j; const { shoulder: s, elbow: e, wrist: w } = j, q = pose.pos;
  joint(s, 0.15); link(s, e, 0.105, 0.085); joint(e, 0.115); link(e, w, 0.08, 0.05); joint(w, 0.066);
  link(w, { ...q, z: q.z + 0.16 }, 0.036, 0.036, '#a9b3b0');
  solid(q.x, q.y, q.z + 0.075, 0.115, 0.095, 0.1, '#2f3a3c', 0, (n, a, h) => { if (n !== 'front') return; g.fillStyle = '#9aa7a6'; g.beginPath(); g.arc(a / 2, h / 2, 42, 0, TAU); g.fill(); g.fillStyle = '#1b2223'; g.beginPath(); g.arc(a / 2, h / 2, 37, 0, TAU); g.fill(); g.fillStyle = '#7f9196'; for (let i = 0; i < 7; i++) { const k = i / 7 * TAU + turn; g.beginPath(); g.moveTo(a / 2, h / 2); g.arc(a / 2, h / 2, 34, k, k + 0.5); g.fill(); } g.fillStyle = '#4e5c5f'; g.beginPath(); g.arc(a / 2, h / 2, 12, 0, TAU); g.fill(); });
  solid(q.x, q.y, q.z + 0.022, 0.09, 0.07, 0.055, '#46545a'); solid(q.x, q.y, q.z + 0.006, 0.134, 0.09, 0.02, '#aab4b1'); if (code) solid(q.x, q.y, q.z, 0.12, 0.078, 0.007, code.color);
}
const idle = () => ({ pos: { ...CFG.printer }, dir: { x: 0, y: 0, z: -1 } });
function outline(x, y, z, L, B, yaw, color, { fill, dash, width = 5 } = {}) {      // a marked area on a flat top
  const c = Math.cos(yaw), s = Math.sin(yaw); if (!plane([x, y, z], [c, s, 0], [-s, c, 0])) return; const k = 1000 / cam.S; g.lineWidth = Math.max(width, 1.6 * k); if (dash) g.setLineDash([7 * k, 5 * k]);
  if (fill) rect(-L * 500, -B * 500, L * 1000, B * 1000, fill); g.strokeStyle = color; g.strokeRect(-L * 500, -B * 500, L * 1000, B * 1000); g.setLineDash([]); flat();
}

/* ================= 2. Running the pictures ================= */
const say = (id, s) => { const e = $(id); if (e && e.textContent !== s) e.textContent = s; };
const press = (sel, fn) => document.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => { if (b.hasAttribute('aria-pressed')) document.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b); }));
window.__story = { pics: {}, run(name, s) { for (let i = 0; i < s * 30; i++) this.pics[name].it.draw(1 / 30); } };      // for tests
const live = [];
function show(pics) { for (const fig of document.querySelectorAll('[data-pic]')) {
  const pic = pics[fig.dataset.pic]; if (!pic) continue;
  const cv = fig.querySelector('canvas'), ctx = cv.getContext('2d'), btn = fig.querySelector('.hold'), it = { pic, cv, ctx, on: false, play: !calm, w: 0, h: 0, k: 1 };
  const enter = () => use(ctx, it.w, it.h, it.k);
  it.size = () => { const w = cv.parentElement.clientWidth; if (!w) return; it.k = Math.min(2, devicePixelRatio || 1); use(ctx, w, it.h, it.k); it.w = w; it.h = pic.height(); cv.style.height = it.h + 'px'; cv.width = Math.round(it.w * it.k); cv.height = Math.round(it.h * it.k); it.draw(0); };
  it.draw = dt => { enter(); pic.draw(dt); if (fig.dataset.pic === 'sort') return; flat(); const c0 = 'rgba(242,239,231,0)'; rect(0, 0, W, 46, grad(0, 0, 0, 46, PAPER, c0)); if (!/meet|fan/.test(fig.dataset.pic)) rect(0, H - 70, W, 70, grad(0, H - 70, 0, H, c0, PAPER)); };
  it.touch = () => { if (!it.play) { it.draw(0); } };
  new IntersectionObserver(e => { it.on = e[0].isIntersecting; }, { rootMargin: '80px' }).observe(cv);
  const name = () => { btn.textContent = it.play ? 'Pause' : 'Play'; }; name(); btn.addEventListener('click', () => { it.play = !it.play; name(); });
  pic.reset?.(); it.size(); if (calm && pic.still) { enter(); for (let q = 0; q < pic.still; q += 0.05) pic.draw(0.05); } new ResizeObserver(() => { if (cv.parentElement.clientWidth !== it.w) it.size(); }).observe(cv.parentElement); live.push(it); pic.it = it; window.__story.pics[fig.dataset.pic] = pic;
} }
let prev = performance.now();
function tick(now) { requestAnimationFrame(tick); const dt = Math.min(0.05, (now - prev) / 1000); prev = now; if (document.hidden) return; for (const it of live) if (it.on && it.play && it.w) it.draw(dt); }
requestAnimationFrame(tick);

export { NARROW, BODY, INK, PAPER, RED, GREEN, FLOOR, TAU, calm, $, clamp, mix, soft, tint, join, use, look, cam, P, flat, plane, rect, path, grad, sheet, solid, tube, shade, text, tag, codeLabel, shipLabel, TONES, parcel, belt, person, column, cage, haze, hall, link, joint, robotBase, printer, robotArm, idle, outline, say, press, show };
