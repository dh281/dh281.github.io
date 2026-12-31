// The page: runs the cell, shows the current order, lets a guest build an order.
import { Cell, SKU, planPallet, randomOrder, rng, G } from './engine.js';
import { Stage, LOOKS } from './scene.js';
const $ = i => document.getElementById(i), el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k === 'style' ? e.style.cssText = a[k] : k in e ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...c); return e; }, col = id => { const h = LOOKS[id][0], n = i => parseInt(h.slice(i, i + 2), 16); return `background:${h};color:${n(1) * .3 + n(3) * .59 + n(5) * .11 > 130 ? '#14231f' : '#fff'}`; };
const cell = new Cell(7); for (let i = 0; i < 100 * 60; i++) cell.step(1 / 60); // warm start: goods on the belt, a pallet half built
let speed = 1, on = !matchMedia('(prefers-reduced-motion: reduce)').matches, stage = null, shown = null, bad = 0; const counted = new Set();

/* ---------- live part ---------- */
const NOW = { 0: 'Next', 1: 'Driving to lane', 2: 'Carrying from lane', 3: 'Placed on the belt' };
function hud() {
  const o = cell.orders.find(o => o.state === 'picking') || cell.orders[0], n = cell.now; if (!o) return;
  if (o !== shown) { shown = o; $('seq').replaceChildren(...o.seq.map(t => el('li', { style: col(t.id), title: `${SKU[t.id].n}, ${SKU[t.id].kg} kg, lane ${t.id + 1}` }, String(t.id + 1), el('small', {}, SKU[t.id].n)))); $('oid').textContent = 'Order ' + o.id; }
  [...$('seq').children].forEach((e, i) => { const t = o.seq[i], c = 's' + t.state + (t.bad ? ' warn' : ''); if (e.className !== c) e.className = c; }); const kg = Math.round(o.kg); $('osub').textContent = `${o.name ? o.name + ', ' : ''}${o.seq.length} cases, ${kg} kg`;
  const key = !n ? '' : n.empty !== undefined ? 'e' + n.empty : n.i + '/' + n.order.id + '/' + n.state; if (hud.k !== key) { hud.k = key; $('now').replaceChildren(...(!n ? ['Waiting for an order'] : n.empty !== undefined ? [`Lane ${n.empty + 1} is empty`, el('small', {}, 'The robot takes the pallet away')] : [`${NOW[n.state] || 'Placed on the belt'}${n.state < 3 ? ' ' + (n.id + 1) : ''}`, el('small', {}, `${SKU[n.id].n}${n.state >= 2 ? ', weighed ' + n.kg.toFixed(1) + ' kg' : ', ' + SKU[n.id].kg + ' kg'}`)])); }
  for (const q of cell.orders) for (const t of q.seq) if (t.state === 5 && !counted.has(t)) { counted.add(t); bad += t.bad ? 1 : 0; } if (counted.size > 400) counted.clear(); $('sRate').textContent = Math.round(cell.rate); $('sOrd').textContent = cell.stats.orders; $('sBad').textContent = bad;
}
$('play').onclick = () => { on = !on; $('play').textContent = on ? 'Pause' : 'Play'; }; $('play').textContent = on ? 'Pause' : 'Play';
const pick = (box, b) => { for (const x of box.children) x.setAttribute('aria-pressed', String(x === b)); };
$('speed').onclick = e => { const b = e.target.closest('button'); if (b) { speed = +b.dataset.s; pick($('speed'), b); } };
$('mode').onclick = e => { const b = e.target.closest('button'); if (b) { cell.setMode(b.dataset.m); pick($('mode'), b); hud(); } };

/* ---------- order builder ---------- */
let own = []; const r = rng(Date.now() % 1e6), LIMIT = 20;
$('lanes').append(...[...SKU.slice(6), ...SKU.slice(0, 6)].map(s => el('button', { type: 'button', style: col(s.id), onclick: () => { if (own.length < LIMIT) { own.push(s.id); draw(); } } }, el('b', {}, String(s.id + 1)), el('span', {}, s.n, el('small', {}, s.kg + ' kg')), el('i', { id: 'n' + s.id }))));
function draw(note = '') {
  for (const s of SKU) { const n = own.filter(i => i === s.id).length; $('n' + s.id).textContent = n || ''; } const a = planPallet(own, 'order'), b = planPallet(own, 'track'), m = [['As the pallet is built', a], ['Lane by lane', b]];
  $('cmp').tBodies[0].replaceChildren(...m.map(([n, p]) => el('tr', {}, el('th', { scope: 'row' }, n), el('td', {}, p.travel.toFixed(1) + ' m'), el('td', { className: p.crush ? 'bad' : '' }, own.length ? p.crush + (p.crush === 1 ? ' case' : ' cases') : '0 cases'))));
  $('send').disabled = $('clear').disabled = !own.length; $('msg').textContent = note || (own.length >= LIMIT ? 'That is the limit of 20 cases.' : a.rest.length ? `${a.rest.length} cases do not fit any more. They go on a second pallet.` : own.length ? `${own.length} cases, ${a.kg} kg, ${(a.height * 100).toFixed(0)} cm high.` : 'Nothing ordered yet.'); iso(a);
}
function iso(p) { // simple slanted drawing, back to front
  const c = $('iso'), x = c.getContext('2d'), k = 470, X = (a, b) => 560 + (a - b) * k * .80, Y = (a, b, h) => 560 + (a + b) * k * .42 - h * k * .92; x.clearRect(0, 0, c.width, c.height);
  const quad = (P, f) => { x.beginPath(); P.forEach(([a, b, h]) => x.lineTo(X(a, b), Y(a, b, h))); x.closePath(); x.fillStyle = f; x.fill(); x.strokeStyle = 'rgba(20,32,28,.55)'; x.lineWidth = 2; x.stroke(); }, shade = (h, m) => { const n = parseInt(h.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * m))})`; };
  const box = (x0, x1, z0, z1, y0, y1, f) => { quad([[x0, z1, y0], [x1, z1, y0], [x1, z1, y1], [x0, z1, y1]], shade(f, .86)); quad([[x1, z0, y0], [x1, z1, y0], [x1, z1, y1], [x1, z0, y1]], shade(f, .68)); quad([[x0, z0, y1], [x1, z0, y1], [x1, z1, y1], [x0, z1, y1]], f); };
  box(-.6, .6, -.4, .4, -.145, 0, '#c79a66'); const B = p.seq.map((t, i) => { const s = SKU[t.id], w = t.rot ? s.d : s.w, d = t.rot ? s.w : s.d; return { t, i, s, a: [t.x - w / 2, t.x + w / 2, t.z - d / 2, t.z + d / 2, t.y, t.y + s.h] }; }), before = (p, q) => p.a[1] <= q.a[0] + .01 || p.a[3] <= q.a[2] + .01 || p.a[5] <= q.a[4] + .01, left = [...B];
  while (left.length) { let n = left.findIndex(p => left.every(q => q === p || !before(q, p) || before(p, q))); if (n < 0) n = 0; const [b] = left.splice(n, 1), g = b.a, m = .004; box(g[0] + m, g[1] - m, g[2] + m, g[3] - m, g[4], g[5] - m, LOOKS[b.t.id][0]); x.fillStyle = LOOKS[b.t.id][1]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 40px Archivo,"Avenir Next",sans-serif'; x.fillText(b.i + 1, X((g[0] + g[1]) / 2, (g[2] + g[3]) / 2), Y((g[0] + g[1]) / 2, (g[2] + g[3]) / 2, g[5])); }
}
$('mix').onclick = () => { own = randomOrder(r); draw(); }; $('clear').onclick = () => { own = []; draw(); };
$('send').onclick = () => { const o = cell.add(own, 'your order', true); own = []; draw(o ? `Order ${o.id} is next in line. Watch it above.` : ''); };
own = [5, 0, 0, 2, 2, 4, 3, 3, 6, 11, 7, 9, 10]; draw();

/* ---------- start ---------- */
let last = 0, vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe($('stage'));
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000); last = t; if (!vis || document.hidden) return; if (on) for (let n = Math.max(1, Math.round(dt * 60)) * speed; n > 0; n--) cell.step(1 / 60); hud(); stage?.draw(cell, dt); }
window.app = { cell, go: i => stage.go(i, true), run: s => { for (let i = 0; i < s * 60; i++) cell.step(1 / 60); }, pause: v => on = !v, get stage() { return stage; } };
hud(); requestAnimationFrame(frame);
(async () => { try { const s = new Stage($('stage')); await s.load(); stage = s; $('views').append(...Stage.views.map((v, i) => el('button', { type: 'button', 'aria-pressed': String(!i), onclick: e => { s.go(i); pick($('views'), e.currentTarget); } }, v[0]))); s.draw(cell, 0); $('stage').classList.remove('loading'); } catch (e) { console.error(e); $('stage').querySelector('canvas')?.remove(); $('nogl').hidden = false; $('stage').querySelector('.wait').remove(); } window.ready = true; })();
