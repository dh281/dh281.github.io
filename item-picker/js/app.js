// Buttons, panels and the clock.
import { Cell, CFG, STEPS, SLOT_NAMES, PRODUCTS, UNKNOWN } from './engine.js';
import { View } from './scene.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const cell = new Cell(+(new URLSearchParams(location.search).get('seed')) || (Date.now() % 100000));
let view, paused = matchMedia('(prefers-reduced-motion: reduce)').matches, speed = 1, mode = 'colour', last = 0, bank = 0, shown = -1, tick = 0;

try { view = new View($('stage')); view.ready.then(() => $('load').hidden = true, no3d); } catch (e) { no3d(e); }

function no3d(e) { console.error(e); root.classList.add('no3d'); $('load').hidden = true; $('sorry').hidden = false; view = null; }

/* ----- the picture from above ----- */
const eye = $('eye'), g = eye.getContext('2d'), small = document.createElement('canvas');
function drawEye() {
  const v = cell.view; if (!v) return;
  const { W, H, z, col, seg, zone } = v.pic, key = v.stamp + mode;
  if (drawEye.key !== key) {
    drawEye.key = key; small.width = W; small.height = H;
    const c = small.getContext('2d'), im = c.createImageData(W, H), keep = new Set(v.shapes.map(s => s.id));
    let hi = zone.z0 + 0.03; for (const a of z) if (a > hi) hi = a;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, o = ((H - 1 - j) * W + i) * 4, r = i < W - 1 ? k + 1 : k, u = j < H - 1 ? k + W : k;
      const edge = keep.has(seg[k]) && (seg[r] !== seg[k] || seg[u] !== seg[k]), floor = z[k] < zone.z0 + 0.003;
      const t = (z[k] - zone.z0) / (hi - zone.z0), shade = floor ? 1 : Math.min(1.25, Math.max(0.5, 1 + (z[r] - z[k]) * 90 - (z[u] - z[k]) * 90));
      let rgb = mode === 'height' ? (floor ? [16, 32, 38] : [20 + 205 * t * t, 70 + 170 * t, 105 + 60 * (1 - t)]) : floor ? [58, 68, 69] : [0, 1, 2].map(n => col[k * 3 + n] * 215 * shade);
      if (edge) rgb = [255, 255, 255];
      im.data.set([rgb[0], rgb[1], rgb[2], 255], o);
    }
    c.putImageData(im, 0, 0);
  }
  const w = eye.width, h = eye.height, sx = w / W, sy = h / H; g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, w, h);
  const at = p => [(p.pos[0] - zone.x0) / CFG.px * sx, h - (p.pos[1] - zone.y0) / CFG.px * sy];
  const dot = (p, c, r) => { const [x, y] = at(p); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); };
  for (const p of v.picks) if (p !== v.chosen) dot(p, '#17b26a', 7);
  if (v.chosen) dot(v.chosen, '#1f6fff', 14);
  const age = cell.time - v.stamp; if (age < 0.3) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, h * age / 0.3, w, 4); }
}
eye.addEventListener('click', e => {
  const r = eye.getBoundingClientRect(), z = CFG.source;
  cell.ask(z.x0 + (e.clientX - r.left) / r.width * (z.x1 - z.x0), z.y1 - (e.clientY - r.top) / r.height * (z.y1 - z.y0));
  tell('The robot will try that spot at its next picture.');
});

/* ----- panels ----- */
$('steps').innerHTML = STEPS.map(s => `<li>${s}</li>`).join('');
const css = c => `rgb(${c.map(x => Math.round(x * 255)).join(' ')})`;
$('slots').innerHTML = SLOT_NAMES.map((n, i) => `<li><i style="background:${css((PRODUCTS[i] || UNKNOWN[0]).color)}"></i><span>${n}</span><b>0</b></li>`).join('');
const counts = Array(6).fill(0); let done = 0;
function panels() {
  const s = cell.stats, v = cell.view, c = v && v.chosen;
  $('note').textContent = paused ? 'Paused' : cell.note; $('cam').textContent = cell.eyeNote || (cell.eyeStage === 0 ? 'Taking a height and colour picture' : cell.eyeStage === 1 ? 'Testing where the cup seals' : cell.plan ? (cell.held ? 'Next pick is planned already' : 'Pick point chosen') : cell.src.here ? 'Waiting until the arm is out of the way' : 'Next tote is rolling in');
  if (shown !== cell.stage) { shown = cell.stage; [...$('steps').children].forEach((l, i) => { l.className = i === shown ? 'on' : ''; i === shown ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); }); }
  $('shape').textContent = c ? c.shape : 'looking'; $('seal').textContent = c ? Math.round(c.seal * 100) + ' %' : '–'; $('tilt').textContent = c ? Math.round(c.tilt * 57.3) + '°' : '–';
  const r = cell.read; $('code').textContent = r ? (r.ok ? r.number : 'not readable') : '–'; $('code').className = r ? (r.ok ? 'good' : 'warn') : '';
  if (s.sorted + s.byHand !== done) { done = s.sorted + s.byHand; if (cell.read?.ok) counts[cell.read.slot]++; [...$('slots').querySelectorAll('b')].forEach((b, i) => b.textContent = counts[i]); }
  $('picks').textContent = s.held + ' of ' + s.tries; $('byhand').textContent = s.byHand; $('cycle').textContent = s.cycle ? Math.round(3600 / s.cycle / 10) * 10 : '–'; $('ahead').textContent = s.sorted ? Math.round(100 * Math.min(1, s.ahead / (s.sorted + s.byHand))) + ' %' : '–';
}
let tellT; function tell(t) { $('tell').textContent = t; $('tell').classList.add('show'); clearTimeout(tellT); tellT = setTimeout(() => $('tell').classList.remove('show'), 3800); }

/* ----- controls ----- */
$('pause').onclick = () => { paused = !paused; label(); };
const label = () => { $('pause').textContent = paused ? 'Play' : 'Pause'; };
const group = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; [...$(id).children].forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); });
group('speed', v => speed = +v); group('mode', v => mode = v); group('views', v => { view?.setView(v); $('hero').dataset.view = v; });
$('unknown').onclick = () => tell(`A ${cell.dropUnknown().toLowerCase()} is on its way. The vision has no entry for this shape. The robot will try it first.`);
$('damage').onclick = () => { tell(cell.damage() ? 'One barcode in the tote is now scratched. Watch where that item ends up.' : 'This tote is empty. Try again in a second.'); };
$('more').onclick = () => tell(cell.skip() ? 'This tote leaves and a full one takes its place.' : 'The arm is in the tote. Try again in a second.');
$('weak').onclick = () => { cell.weak = !cell.weak; $('weak').setAttribute('aria-pressed', cell.weak); tell(cell.weak ? 'Suction is weaker now. Expect lost grips and second tries.' : 'Suction is back to normal.'); };

function size() {
  if (!view) return; const s = $('stage').getBoundingClientRect(), wide = innerWidth > 900; if (!s.width || !s.height) return;
  view.resize(s.width, s.height, wide ? 350 : 0, wide ? 120 : 0, wide ? 0 : 0); if (view.name && !view.follow && !size.done) { view.setView(view.name, true); size.done = true; }
}
new ResizeObserver(size).observe($('stage')); size(); label();
let visible = true; new IntersectionObserver(e => visible = e[0].isIntersecting).observe($('hero'));
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!visible) return;
  if (!paused) { bank += dt * speed; for (let n = 0; bank >= 1 / 60 && n < 5; n++) { cell.step(1 / 60); bank -= 1 / 60; } bank = Math.min(bank, 1 / 60); }
  drawEye(); if (view && ++tick % 6 === 0) view.screen(eye, cell); view?.draw(cell, dt); panels();
}
requestAnimationFrame(frame);
window.demo = { cell, view };
