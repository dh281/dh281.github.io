import { Fleet, id, cx, cy, W, H, CELL, WALK_X, PLACES, WRAPPER, PARKS, isFloor } from 'app/engine';
import { codeBits, drawCode, reading, drive, LENGTH, SLOT } from 'app/nav';
import { Stage } from 'app/scene';
import { FLEET } from 'app/fleet_size';

const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fleet = new Fleet({ robots: 8, seed: 11 }); for (let i = 0; i < 1500; i++) fleet.tick(.1); // the page opens in the middle of a shift
const from = fleet.boxes, then = fleet.time, busy = fleet.arms.map(a => a.busy); let running = !still, meet = 0, stage;
const no3d = () => { stage = null; $('stage').textContent = 'This browser cannot show the 3D floor. The rest of the page still works.'; $('stage').style.padding = '45svh 24px 0'; };
try { stage = new Stage($('stage'), fleet, still); stage.load().catch(e => { console.error(e); no3d(); }); } catch (e) { no3d(); }
let sel = fleet.robots.find(r => r.load?.kind === 'empty') || fleet.robots.find(r => r.load) || fleet.robots[0], cell = -1, sayT = 0;
const say = (t, s = 7) => { $('say').textContent = t; sayT = s; };

// ---- cards ----
const NAMES = { idle: 'waiting for a job', 'to pallet': 'driving to a pallet', carrying: 'carrying a pallet', 'at wrapper': 'in the wrapper', 'to charger': 'going to charge', charging: 'charging' };
const SPOT = { in: 'the inbound dock', out: 'the outbound dock', buffer: 'the buffer', unload: 'the unloading arm', load: 'the stacking arm' }, KIND = { full: 'Full pallet', empty: 'Empty pallet', done: 'Finished pallet' };
const jobText = a => a.job?.kind === 'pallet' ? `${KIND[a.job.p.kind]} from ${SPOT[a.job.from.type]} to ${SPOT[a.job.to.type]}${a.job.to.type === 'out' ? ', through the wrapper' : ''}.` : a.job ? 'Nothing to carry, so it makes room and charges.' : 'Ready for the next pallet.';
const g = $('belly').getContext('2d'), FW = 560, FH = 360, ZOOM = 1150; // pixels per square
function belly(a) {
  const rx = Math.round(a.x), ry = Math.round(a.y), r = reading(a.no, rx, ry), dx = a.x - rx, dy = a.y - ry, h = a.h * Math.PI / 2, blind = Math.hypot(dx, dy), see = blind < .2;
  g.save(); g.fillStyle = '#8f8e8a'; g.fillRect(0, 0, FW, FH); g.translate(FW / 2, FH / 2); g.rotate(-h - Math.PI / 2 + r.deg * Math.PI / 180); g.translate(-dx * ZOOM + r.across, -dy * ZOOM + r.mm);
  for (let i = 0; i < 260; i++) { const k = Math.sin(i * 127.1 + rx * 31.7 + ry * 74.7) * 43758.5, u = k - Math.floor(k), l = Math.sin(i * 269.5 + rx * 18.3 + ry * 24.6) * 24634.6, v = l - Math.floor(l); g.fillStyle = i % 2 ? '#ffffff30' : '#2a2c3040'; g.fillRect((u - .5) * 1.7 * ZOOM, (v - .5) * 1.7 * ZOOM, 5 + 9 * u, 5 + 9 * v); }
  drawCode(g, rx, ry, 0, 0, 230); g.restore();
  g.strokeStyle = see ? '#a9e4ff' : '#ffffff80'; g.lineWidth = 5; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(FW / 2 + x * 150, FH / 2 + y * 110); g.lineTo(FW / 2 + x * 150, FH / 2 + y * 150); g.lineTo(FW / 2 + x * 110, FH / 2 + y * 150); g.stroke(); }
  const side = r.mm < 0 ? 'left' : 'right';
  $('bRead').textContent = see ? `Column ${rx + 1}, row ${ry + 1}. ${Math.abs(r.mm).toFixed(1)} mm too far ${side}, corrected.` : `Counting wheel turns: ${(blind * CELL).toFixed(1)} m from the nearest code.`;
}
const who = a => a.walker ? 'Person' : 'Robot ' + a.no;
function cards() {
  if (!fleet.agents.includes(sel)) sel = fleet.robots[0]; if (stage) { stage.sel = sel; stage.cell = cell; }
  $('cardBot').hidden = cell >= 0; $('cardCell').hidden = cell < 0;
  if (cell < 0) { $('bName').textContent = 'Robot ' + sel.no; $('bState').textContent = sel.hold > 0 ? 'something is in the way' : sel.wait > .3 && sel.plan.length ? 'waiting its turn' : NAMES[sel.state]; $('bJob').textContent = jobText(sel); $('bBat').style.width = sel.battery * 100 + '%'; $('bPct').textContent = Math.round(sel.battery * 100) + '%'; belly(sel); return; }
  const line = fleet.line[cell], x = cx(cell), y = cy(cell), shut = fleet.closed.has(cell), place = fleet.at.get(cell), kind = place ? `${{ in: 'Goods arrive here.', out: 'Goods leave here.', buffer: 'A place in the buffer. Empty robots drive through.', unload: 'An arm takes boxes from this place.', load: 'An arm stacks boxes on this place.' }[place.type]} ${place.pallet ? KIND[place.pallet.kind] + ', ' + place.pallet.n + ' of 12 boxes.' : place.coming ? 'A pallet is on its way.' : 'No pallet.'}` : cell === WRAPPER ? 'The wrapper.' : PARKS.includes(cell) ? 'A charging spot.' : x === WALK_X && y < 12 ? 'Part of the walkway.' : isFloor(cell) ? 'An open square.' : 'Belongs to the arms. No robot drives here.';
  $('cName').textContent = `Column ${x + 1}, row ${y + 1}`; $('cText').textContent = shut ? (line.length ? 'Closing. Whoever has booked it still passes.' : 'Closed. New jobs drive around it.') : kind + (line.length ? ' In line for it:' : isFloor(cell) ? ' Nobody has booked it.' : '');
  const html = line.slice(0, 5).map(v => `<li><span>${who(v.a)}</span><span>${v.a.cell === cell && v.a.visit === v ? 'here now' : 'booked'}</span></li>`).join(''); if ($('cLine').innerHTML !== html) $('cLine').innerHTML = html;
  $('cClose').hidden = kind !== 'An open square.'; $('cClose').textContent = shut ? 'Open this square again' : 'Close this square';
}
if (stage) stage.onpick = (x, y) => { const near = fleet.robots.find(r => Math.hypot(r.x - x, r.y - y) < .75); if (near) { sel = near; cell = -1; } else { cell = id(x, y); view('floor', stage.view === 'ride'); } cards(); };

// ---- buttons ----
function view(v, go = true) { if (!stage || !go) return; stage.go(v); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('ride').setAttribute('aria-pressed', v === 'ride'); $('ride').textContent = v === 'ride' ? 'Stop riding' : 'Ride along'; }
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => view(b.dataset.v));
$('ride').onclick = () => view(stage?.view === 'ride' ? 'floor' : 'ride');
const label = () => $('play').textContent = running ? 'Pause' : 'Play'; label(); $('play').onclick = () => { running = !running; label(); };
$('block').onclick = () => { fleet.block(sel); say(`Robot ${sel.no} is held up. The others keep going until they need a square it has booked first.`); };
$('walk').onclick = () => { const t = fleet.walk(); say(t < 0 ? 'Somebody is already on the walkway. One at a time.' : t < 3 ? 'The walkway is free. The person is going now.' : `Booked. The walkway is free in about ${t} seconds.`); };
$('cBack').onclick = () => { cell = -1; cards(); };
$('cClose').onclick = () => { if (!fleet.closed.has(cell) && fleet.closed.size >= 12) return say('Twelve closed squares are enough. Open one first.'); const r = fleet.close(cell); say({ cut: 'Not possible: a pallet place or a charger could no longer be reached.', closed: 'Closed for new jobs. The cones arrive when the last booked robot has passed.', open: 'Open again.' }[r] || ''); cards(); };
$('many').oninput = e => { const n = +e.target.value; $('manyOut').textContent = n; fleet.setSize(n); chart(); say(n < fleet.robots.length ? 'The extra robots finish their job first, then they leave.' : ''); };
document.querySelectorAll('#steps button').forEach((b, i, all) => b.onclick = () => { all.forEach(o => o.setAttribute('aria-pressed', o === b)); $('cut').dataset.step = i; });

// ---- wandering off the line ----
const GAPS = [1.4, 2.8, 5.6, 8.4, 14, 20, 30, 0];
function drift() {
  const s = GAPS[+$('gap').value], d = drive(s, 1), c = $('drift'), k = Math.min(2, devicePixelRatio), w = c.clientWidth, h = 330, q = c.getContext('2d'); c.width = w * k; c.height = h * k; q.scale(k, k);
  const pad = 20, X = m => pad + m / LENGTH * (w - pad * 2 - 18), mm = 1.25, Y = e => h / 2 + e * mm, over = d.path.findIndex(p => Math.abs(p.e) > SLOT);
  q.fillStyle = '#a93a26'; q.fillRect(0, Y(-SLOT), w, SLOT * 2 * mm); q.strokeStyle = '#ffffff70'; q.lineWidth = 1.5; q.setLineDash([7, 7]); for (const e of [-SLOT, SLOT]) { q.beginPath(); q.moveTo(0, Y(e)); q.lineTo(w, Y(e)); q.stroke(); } q.setLineDash([]);
  q.fillStyle = '#ffffff50'; q.fillRect(0, h / 2 - 1.5, w, 3); if (s) for (let m = 0; m <= LENGTH; m += s) drawCode(q, 0 | m / 1.4 % 28, 4, X(m), h / 2, s < 2 ? Math.min(13, w / 50) : 22);
  const trace = (a, col) => { q.strokeStyle = col; q.lineWidth = 3.5; q.lineJoin = 'round'; q.beginPath(); a.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](X(p.s), Y(Math.max(-140, Math.min(140, p.e))))); q.stroke(); };
  for (let i = 0; i < d.path.length - 1;) { const out = Math.abs(d.path[i].e) > SLOT; let j = i + 1; while (j < d.path.length && Math.abs(d.path[j].e) > SLOT === out) j++; trace(d.path.slice(i, Math.min(j + 1, d.path.length)), out ? '#ffd84a' : '#a9e4ff'); i = j; }
  const last = d.path[d.path.length - 1]; q.fillStyle = '#fff'; q.beginPath(); q.roundRect(X(LENGTH) - 14, Y(Math.max(-125, Math.min(125, last.e))) - 10, 30, 20, 5); q.fill();
  q.font = '600 14px "Avenir Next","Segoe UI",sans-serif'; q.fillStyle = '#fff'; q.fillText(w < 520 ? '25 mm: too far for the stand' : '25 mm off: the robot no longer fits into the pallet stand', 14, Y(-SLOT) - 10); q.fillText('Start', 14, h - 14); q.textAlign = 'right'; q.fillText('60 m', w - 14, h - 14);
  $('gapOut').textContent = s ? s + ' m' : 'nowhere, no codes at all'; $('driftSay').textContent = over < 0 ? `Never more than ${Math.ceil(d.worst)} mm from the line. It fits under every pallet.` : `Out of the safe band after ${Math.round(d.path[over].s)} m, and up to ${Math.round(d.worst)} mm off. It would hit the pallet stand.`;
}
$('gap').oninput = drift; new ResizeObserver(drift).observe($('drift'));

// ---- how many robots ----
function chart() {
  const s = $('size'), w = s.clientWidth, h = s.clientHeight, L = 44, B = 46, T = 26, R = 16, x = n => L + n / 12 * (w - L - R), y = v => h - B - v / 1600 * (h - B - T), now = +$('many').value, me = FLEET.find(f => f.robots === now);
  const grid = [0, 400, 800, 1200, 1600].map(v => `<path d="M${L} ${y(v)}H${w - R}" stroke="#ffffff${v ? '22' : '66'}"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end" fill="#d5deec">${v}</text>`).join(''), xs = (w < 500 ? [1, 4, 8, 12] : FLEET.map(f => f.robots)).map(n => `<text x="${x(n)}" y="${h - B + 22}" text-anchor="middle" fill="#d5deec">${n}</text>`).join('');
  s.innerHTML = grid + xs + `<text x="${w - R}" y="${h - 2}" text-anchor="end" fill="#d5deec">robots on the floor</text><text x="${L}" y="12" fill="#d5deec">boxes per hour</text><path d="M${x(0)} ${y(0)}L${x(6)} ${y(6 * FLEET[0].perHour)}" stroke="#ffffff88" stroke-dasharray="4 6" fill="none"/><text x="${x(5)}" y="${y(1440)}" text-anchor="end" fill="#d5deec">if nobody ever waited</text><path d="M${[{ robots: 0, perHour: 0 }, ...FLEET].map(f => x(f.robots) + ' ' + y(f.perHour)).join('L')}" stroke="#a9e4ff" stroke-width="2.5" fill="none" stroke-linejoin="round"/>` + FLEET.map(f => `<circle cx="${x(f.robots)}" cy="${y(f.perHour)}" r="${f === me ? 8 : 4.5}" fill="${f === me ? '#fff' : '#a9e4ff'}" stroke="#1d2b44" stroke-width="2"/>`).join('') + `<text x="${Math.min(x(now), w - 96)}" y="${y(me.perHour) + 32}" fill="#fff" font-weight="600">${me.perHour} with ${now}</text>`;
  s.onpointermove = e => { const b = s.getBoundingClientRect(), n = (e.clientX - b.left - L) / (w - L - R) * 12, f = FLEET.reduce((p, q) => Math.abs(q.robots - n) < Math.abs(p.robots - n) ? q : p), t = $('tip'); t.hidden = false; t.textContent = `${f.robots} ${f.robots > 1 ? 'robots' : 'robot'}: ${f.perHour} boxes per hour`; t.style.left = Math.max(110, Math.min(w - 110, x(f.robots))) + 'px'; t.style.top = y(f.perHour) + 'px'; }; s.onpointerleave = () => $('tip').hidden = true;
}
$('tab').tBodies[0].innerHTML = FLEET.map(f => `<tr><td>${f.robots}</td><td>${f.perHour}</td><td>${f.arms} %</td></tr>`).join(''); new ResizeObserver(chart).observe($('size'));

for (let y = 30; y <= 100; y += 35) for (let x = 45; x <= 255; x += 30) { const m = codeBits(x / 15 | 0, y / 5 | 0); $('grid').insertAdjacentHTML('beforeend', `<g transform="translate(${x - 8} ${y - 8})"><path d="M0 0h16v16H0z" fill="#fff"/><path fill="#1c1210" d="${m.map((b, i) => b ? `M${2 + i % 6 * 2} ${2 + (i / 6 | 0) * 2}h2v2h-2z` : '').join('')}"/></g>`); }

// ---- the clock ----
let last = performance.now(), seen = true, ui = 0; new IntersectionObserver(e => seen = e[0].isIntersecting).observe($('stage'));
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!seen) return;
  if (running) { fleet.tick(dt); const at = new Set(); for (const a of fleet.agents) { if (a.cell >= 0 && at.has(a.cell)) meet++; at.add(a.cell); } }
  if ((sayT -= dt) < 0 && $('say').textContent) $('say').textContent = '';
  if ((ui -= dt) < 0) { ui = .08; cards(); $('nDone').textContent = fleet.boxes - from; $('nRate').textContent = Math.round(fleet.rate()); $('nMove').textContent = Math.round(fleet.arms.reduce((n, a, i) => n + a.busy - busy[i], 0) / 4 / Math.max(1, fleet.time - then) * 100) + ' %'; $('nMeet').textContent = meet; }
  stage?.draw(dt, t / 1000);
}
cards(); requestAnimationFrame(frame); if (new URLSearchParams(location.search).has('test')) window.demo = { fleet, stage, view, sel: () => sel };
