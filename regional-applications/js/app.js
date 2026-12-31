import { PROJECTS, study } from './projects.js';
import { ROBOTS, shift } from './engine.js';
import { Stage } from './scene.js';
const $ = i => document.getElementById(i), COL = { assembly: ['#2f5bd8', '#fff'], electronics: ['#0a7d76', '#fff'], welding: ['#cf4320', '#fff'], handling: ['#f2b51d', '#1d2025'] };
const STEPS = ['Request', 'Time', 'Reach', 'Simulation', 'Feasibility', 'Proposal', 'Handover'], KIND = { move: 'Moving', handle: 'Gripping and approach', process: 'Process', wait: 'Waiting' }, STATE = ['Problem', 'Watch', 'Good'];
const f1 = x => x.toFixed(1), num = x => Math.round(x).toLocaleString('en-US');
let P = PROJECTS[2], cfg, st, step = 0, t = 0, speed = 1, last = 0, wall = 0, stage = null, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = true, cur = null;
const best = p => ({ concept: 'B', size: p.size, dx: p.dx }), same = () => { const b = best(P); return cfg.concept === b.concept && cfg.size === b.size && Math.abs(cfg.dx - b.dx) < .01; };
const paint = (el, id) => { el.style.setProperty('--t', COL[id][0]); el.style.setProperty('--o', COL[id][1]); };

const verdict = s => s.worst === 2 ? 'Feasible' : s.worst === 1 ? 'Feasible with a condition' : 'Not feasible';
const legend = () => `<div class="legend">${Object.keys(KIND).map(k => `<span><i class="k-${k}"></i>${KIND[k]}</span>`).join('')}</div>`;

const PAGES = [
  () => `<h2>${P.title}</h2><blockquote>“${P.ask}”</blockquote><p class="sub">${P.customer}, invented customer</p>
    <div class="big" style="margin-top:16px"><div><b>${P.need}</b>good parts per hour wanted</div><div><b>${f1(st.design)} s</b>allowed per part, with ${Math.round((1 - P.eff) * 100)}% kept for stops</div></div>
    <p>${P.part}</p><h3>What I would ask before drawing anything</h3><ul>${P.questions.map(q => `<li>${q}</li>`).join('')}</ul>`,
  () => { const mx = Math.max(...st.groups.map(g => g.t1 - g.t0)), slack = st.design - st.cyc; return `<h2>${slack >= 0 ? `${f1(slack)} seconds to spare per part` : `${f1(-slack)} seconds too slow per part`}</h2>
    <div class="big"><div><b>${f1(st.cyc)} s</b>calculated cycle per part</div><div><b>${f1(st.design)} s</b>allowed per part</div></div>
    <div class="rows">${st.groups.map(g => `<div class="row"><span>${g.g}</span><span class="tr">${kinds(g).map(([k, d]) => `<i class="k-${k}" style="width:${d / mx * 100}%"></i>`).join('')}</span><em>${f1(g.t1 - g.t0)} s</em></div>`).join('')}</div>${legend()}${st.b.per > 1 ? `<p class="sub" style="margin-top:12px">One robot cycle of ${f1(st.prog.T)} s makes ${st.b.per} parts.</p>` : ''}`; },
  () => { const far = st.prog.pts.reduce((a, b) => b.use > a.use ? b : a), tight = st.prog.pts.reduce((a, b) => b.margin < a.margin ? b : a), c = st.checks; return `<h2>${st.prog.bad ? 'Some points are out of reach' : 'Every point can be reached'}</h2>
    <div class="big"><div><b>${Math.round(st.use * 100)}%</b>of the arm length used at the farthest point</div><div><b>${st.margin < 0 ? 'None' : Math.round(st.margin) + '°'}</b>range left at the tightest joint</div></div>
    <p>The farthest point is <b>${far.g.toLowerCase()}</b>. The tightest joint position is at <b>${tight.g.toLowerCase()}</b>.</p>
    <h3>Which robot fits?</h3><ul class="chk">${Object.keys(ROBOTS).map(k => { const s = study(P, { ...cfg, size: k }), w = s.checks.filter(x => x.s === s.worst)[0]; return `<li><b>${ROBOTS[k].name}</b><span><span class="st s${s.worst}">${verdict(s)}</span><small>${s.worst === 2 ? `${Math.round(s.use * 100)}% reach, ${f1(s.cyc)} s per part` : s.worst ? w.mid : w.no}</small></span></li>`; }).join('')}</ul>
    <p class="sub">Being close is a problem too. A large robot has to fold its joints to work near its own base.</p>`; },
  () => { const s = st.sh, ok = s.low >= st.need8; return `<h2>${s.mid >= st.need8 ? (ok ? 'A normal shift reaches the target' : 'Good shifts reach the target, bad ones miss it') : 'A normal shift misses the target'}</h2>
    <div class="big"><div><b>${num(s.mid)}</b>parts in a typical 8 hour shift</div><div><b>${num(st.need8)}</b>parts wanted</div></div><svg class="ch" id="chart" role="img" aria-label="Parts made during one simulated shift compared with the target"></svg>
    <p class="sub">One simulated shift with short stops. In 60 simulated shifts, 8 of 10 ended between ${num(s.low)} and ${num(s.high)} parts.</p><h3>Look for this in the animation</h3><p>${P.point}</p>`; },
  () => `<h2>${verdict(st)}</h2><ul class="chk">${st.checks.map(c => `<li><b class="s${c.s}">${STATE[c.s]}</b><span>${c.name}<small>${c.val}${c.s < 2 ? '<br>' + (c.s ? c.mid : c.no) : ''}</small></span></li>`).join('')}</ul>
    <h3>What the study cannot answer</h3><ul class="risk">${P.risks.map(r => `<li>${r[0]}<span>${r[1]}</span></li>`).join('')}</ul>`,
  () => { const a = study(P, { concept: 'A', size: P.size, dx: P.dx }), b = study(P, best(P)); return `<h2>I propose: ${P.concepts.B[0].toLowerCase()}</h2>
    <div class="two">${[['A', a], ['B', b]].map(([k, s]) => `<div><b>${P.concepts[k][0]}</b><span>${P.concepts[k][1]}</span><strong>${f1(s.cyc)} s</strong><span>per part, ${f1(s.design)} s allowed</span></div>`).join('')}</div>
    <p style="margin-top:14px">${P.point}</p><h3>In the offer</h3><ul><li>${ROBOTS[P.size].name} robot, ${ROBOTS[P.size].pay} kg, with the tool shown here</li><li>Layout, cycle time and this simulation</li><li>The conditions the offer depends on</li></ul>
    <h3>To convince the customer</h3><p>A trial with their own parts shows the technology better than a brochure: ${P.trial}.</p>`; },
  () => { const s = study(P, best(P)); return `<h2>The order is in. The design is handed over.</h2><p>Project engineering gets one complete package:</p>
    <ul class="chk" style="margin-top:10px"><li><b>Layout</b><span>${ROBOTS[P.size].name} robot on a ${Math.round(P.ped * 100)} cm base<small>${P.id === 'electronics' ? 'Stands on the work table' : 'Position from the reach study'}</small></span></li><li><b>Cycle</b><span>${f1(s.cyc)} s per part, ${s.prog.segs.length} timed steps<small>${f1(s.design)} s must not be passed</small></span></li><li><b>Tool</b><span>${P.concepts.B[0]}, ${P.mass.B} kg with part<small>${ROBOTS[P.size].pay} kg is the limit of the robot</small></span></li><li><b>Clearance</b><span>${Math.round(s.C.min * 1000)} mm at the closest point<small>Check again with the final fixtures</small></span></li></ul>
    <h3>Open points that travel with it</h3><ul class="risk">${P.risks.map(r => `<li>${r[0]}<span>${r[1]}</span></li>`).join('')}</ul>`; },
];
function kinds(g) { const o = {}; for (const s of g.segs) o[s.k] = (o[s.k] || 0) + s.t1 - s.t0; return ['process', 'handle', 'move', 'wait'].filter(k => o[k] > .001).map(k => [k, o[k]]); }

function chart() {
  const el = $('chart'); if (!el) return; const w = el.clientWidth || 360, h = 190, L = 44, B = 26, d = shift(st.prog.T, st.b.per, 12), top = Math.max(st.need8, d.n) * 1.08, x = v => L + v / 8 * (w - L - 6), y = v => h - B - v / top * (h - B - 8);
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); const line = d.out.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' '), low = d.n < st.need8;
  el.innerHTML = `<polygon points="${x(0)},${y(0)} ${line} ${x(8)},${y(0)}" fill="var(--c)" opacity=".22"/><polyline points="${line}" fill="none" stroke="var(--c)" stroke-width="3"/><line x1="${L}" x2="${w - 6}" y1="${y(st.need8)}" y2="${y(st.need8)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/><text x="${L + 6}" y="${y(st.need8) + 17}" style="fill:var(--ink);font-weight:600">Target ${num(st.need8)}</text>
  <line x1="${L}" x2="${w - 6}" y1="${y(0)}" y2="${y(0)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(0) + 4}" text-anchor="end">0</text>${[2, 4, 6, 8].map(v => `<text x="${x(v)}" y="${h - 6}" text-anchor="${v === 8 ? 'end' : 'middle'}">${v} h</text>`).join('')}`;
}
function showPanel(focus) {
  $('steps').innerHTML = STEPS.map((s, i) => `<li><button type="button" data-i="${i}" ${i === step ? 'aria-current="step"' : ''}>${s}</button></li>`).join('');
  $('body').innerHTML = PAGES[step](); $('prev').disabled = step === 0; $('next').textContent = step === 6 ? 'Next project' : STEPS[step + 1]; chart();
  stage?.view(step === 2); $('key').hidden = step !== 2; $('key').textContent = 'The shell shows how far the arm reaches. Dots are the points the tool visits: white is good, yellow is close to a limit, red cannot be reached.'; if (focus) $('body').focus({ preventScroll: true });
}
function apply(reset) {
  st = study(P, cfg); const f = st.prog.T ? Math.min(t, st.prog.T - .01) : 0; t = reset ? 0 : f; cur = null;
  $('gantt').innerHTML = st.prog.segs.map(s => `<i class="k-${s.k}" style="width:${(s.t1 - s.t0) / st.prog.T * 100}%"></i>`).join('');
  $('verdict').innerHTML = `<span class="s${st.worst}">${verdict(st)}</span>`; $('dxo').textContent = Math.abs(cfg.dx) < .01 ? 'as drawn' : `${Math.abs(Math.round(cfg.dx * 100))} cm ${cfg.dx > 0 ? 'closer' : 'back'}`; $('reset').disabled = same();
  document.body.style.setProperty('--c', COL[P.id][0]); document.body.style.setProperty('--on', COL[P.id][1]);
  stage?.load(P, cfg, st, COL[P.id][0], reset); showPanel(); paintFrame();
}
function controls() {
  const seg = (id, name, list) => $(id).innerHTML = list.map(([v, l]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${cfg[name] === v ? 'checked' : ''}><span>${l}</span></label>`).join('');
  seg('fConcept', 'concept', ['A', 'B'].map(k => [k, P.concepts[k][0]])); seg('fSize', 'size', Object.entries(ROBOTS).map(([k, r]) => [k, r.name])); $('dx').value = Math.round(cfg.dx * 100);
  $('tabs').innerHTML = PROJECTS.map(p => `<button type="button" role="tab" data-p="${p.id}" aria-selected="${p === P}">${p.tab}</button>`).join(''); for (const b of $('tabs').children) paint(b, b.dataset.p);
}
function open(id, s = 0) { P = PROJECTS.find(p => p.id === id); cfg = best(P); step = s; speed = P.speed; $('speed').value = speed; controls(); apply(true); }
function paintFrame() {
  const s = stage && !stage.busy ? stage.draw(t, wall) : st.prog.segs.find(x => t < x.t1) || st.prog.segs.at(-1);
  if (s !== cur) { cur = s; $('capG').textContent = s.g; $('capN').textContent = s.name; } if (document.activeElement !== $('scrub') || playing) $('scrub').value = t / st.prog.T * 1000;
}
function tick(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (seen) { if (playing) { t = (t + dt * speed) % st.prog.T; wall += dt; } paintFrame(); } requestAnimationFrame(tick); }
const setPlay = v => { playing = v; $('play').textContent = v ? 'Pause' : 'Play'; };

$('tabs').onclick = e => { const b = e.target.closest('[data-p]'); if (b) open(b.dataset.p, step); };
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { open(PROJECTS[(PROJECTS.indexOf(P) + d + 4) % 4].id, step); $('tabs').children[PROJECTS.indexOf(P)].focus(); } };
$('steps').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { step = +b.dataset.i; showPanel(); $('steps').children[step].firstChild.focus({ preventScroll: true }); } };
$('prev').onclick = () => { step--; showPanel(1); }; $('next').onclick = () => { if (step === 6) open(PROJECTS[(PROJECTS.indexOf(P) + 1) % 4].id); else step++; showPanel(1); if (innerWidth <= 1080) $('steps').scrollIntoView({ block: 'start' }); };
$('conf').oninput = e => { if (e.target.name) cfg[e.target.name] = e.target.value; if (e.target.id === 'dx') cfg.dx = e.target.value / 100; apply(); };
$('reset').onclick = () => { cfg = best(P); controls(); apply(); };
$('play').onclick = () => setPlay(!playing); $('speed').onchange = e => speed = +e.target.value; $('scrub').oninput = e => { setPlay(false); t = Math.min(st.prog.T - .001, e.target.value / 1000 * st.prog.T); };
$('cmp').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { open(b.dataset.p); $('studio').scrollIntoView(); } };
$('cmp').innerHTML = PROJECTS.map(p => { const a = study(p, { concept: 'A', size: p.size, dx: p.dx }), b = study(p, best(p)), mx = Math.max(a.cyc, b.cyc, b.design) * 1.04, r = (k, s, c) => `<div class="b"><span>${p.concepts[k][0]}: ${f1(s.cyc)} s</span><span class="tr ${c}"><i style="width:${s.cyc / mx * 100}%"></i><u style="left:${s.design / mx * 100}%"></u></span></div>`; return `<article data-c="${p.id}"><h3>${p.title}</h3>${r('A', a, '')}${r('B', b, 'p')}<p>The mark is the allowed ${f1(b.design)} s per part. ${p.point}</p><button type="button" data-p="${p.id}">Open this project</button></article>`; }).join('');
for (const a of $('cmp').children) paint(a, a.dataset.c);
const ro = new ResizeObserver(chart); ro.observe($('body')); const io = new IntersectionObserver(e => seen = e[0].isIntersecting); io.observe($('stage'));
setPlay(playing); open('assembly');
try { stage = new Stage($('stage')); stage.onViews = v => { const b = $('views'); b.innerHTML = (v || []).map((x, i) => `<button type="button" aria-pressed="${!i}" data-v="${i}">${x[0]}</button>`).join(''); b.hidden = !v; }; $('views').onclick = e => { const b = e.target.closest('button'); if (!b) return; stage.go(+b.dataset.v); for (const x of $('views').children) x.setAttribute('aria-pressed', x === b); }; apply(true); } catch (e) { stage = null; console.error(e); $('nogl').hidden = false; }
requestAnimationFrame(n => { last = n; tick(n); });
window.app = { open, set: x => { t = x; setPlay(false); }, conf: c => { Object.assign(cfg, c); controls(); apply(); }, step: i => { step = i; showPanel(); }, get st() { return st; } }; // for tests
