import { runYear, SITES, PROJECTS, KEYS, WEEKS, FREEZE, KIND_NAME, cutover, CUT, worst } from 'app/engine';
import { ART, DETAIL, DETAIL_HEAD, SKILLS, START, WEEK, CALLS, FAULTS } from 'app/content';
import { createScene } from 'app/scene';
import { createSort } from 'app/sorthall';
import { LIBRARY, KINDS, MACHINES } from 'app/library';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, SEC = 1.15;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = w => MONTHS[Math.min(11, Math.floor((w - 1) / WEEKS * 12))], name = k => PROJECTS.find(p => p.key === k).name, n0 = x => Math.round(x).toLocaleString('en-US');
let wip = 2, order = [...KEYS], week = 1, playing = !calm, idx = 0, picked = null, sel = 'base', plan, none = runYear({ wip: 0 });
const cum = y => { let t = 0; return y.weeks.map(w => t += w.lost); }; let cPlan, cNone = cum(none);
const at = (c, w) => { const i = Math.floor(w) - 1, f = w - 1 - i; return i >= WEEKS ? c[WEEKS - 1] : (c[i - 1] || 0) + (c[i] - (c[i - 1] || 0)) * f; };
let scene = null; try { scene = createScene($('#stage'), { calm, onPick: id => { picked = id || null; card(); } }); } catch (e) { console.warn(e); $('#stage').textContent = 'This browser cannot show 3D.'; $('#stage').style.cssText = 'display:grid;place-items:center'; }

function chart() {
  const s = $('#chart'), W = s.clientWidth, H = 150, B = 22, top = Math.max(cNone.at(-1), cPlan.at(-1)) * 1.12, x = w => (w - 1) / WEEKS * W, y = v => H - B - v / top * (H - B - 8);
  const line = (c, to) => { let d = `M0 ${y(0)}`; for (let w = 2; w <= to; w++) d += `L${x(w).toFixed(1)} ${y(at(c, w)).toFixed(1)}`; return d + `L${x(to).toFixed(1)} ${y(at(c, to)).toFixed(1)}`; };
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<rect x="${x(FREEZE)}" y="0" width="${W - x(FREEZE)}" height="${H - B}" fill="#b8321f14"/><line x1="0" x2="${W}" y1="${H - B}" y2="${H - B}" stroke="#ded6d3"/>
  <path d="${line(cNone, 53)}" fill="none" stroke="#6a585d" stroke-width="2" opacity=".28"/><path d="${line(cPlan, 53)}" fill="none" stroke="#b8321f" stroke-width="2" opacity=".28"/>
  <path d="${line(cNone, week)}" fill="none" stroke="#6a585d" stroke-width="2"/><path d="${line(cPlan, week)}" fill="none" stroke="#b8321f" stroke-width="3"/>
  <circle cx="${x(week)}" cy="${y(at(cNone, week))}" r="4.5" fill="#6a585d" stroke="#fff" stroke-width="2"/><circle cx="${x(week)}" cy="${y(at(cPlan, week))}" r="5" fill="#b8321f" stroke="#fff" stroke-width="2"/>
  <text x="${x(28)}" y="${y(at(cNone, 28)) - 14}" text-anchor="end">No plan</text>${wip ? `<text x="${x(33)}" y="${Math.min(H - B - 6, y(at(cPlan, 33)) + 20)}">This plan</text>` : ''}<text x="0" y="${H - 5}">January</text><text x="${x(27)}" y="${H - 5}" text-anchor="middle">July</text><text x="${W}" y="${H - 5}" text-anchor="end">Peak</text>`;
}
function panel() {
  const w = Math.min(WEEKS, Math.floor(week)), d = plan.weeks[w - 1].done;
  $('#month').textContent = week >= 53 ? 'Year complete' : month(w); $('#mood').textContent = week >= 53 ? `${plan.finished} of 6 projects finished` : `Week ${w}${w >= FREEZE ? ', no changes until January' : w === 28 || w === 29 ? ', summer sale' : ''}`;
  $('#nMine').textContent = n0(at(cPlan, week)); $('#nNone').textContent = n0(at(cNone, week));
  document.querySelectorAll('#order li').forEach(li => li.querySelector('i').style.width = d[li.dataset.k] * 100 + '%'); $('#play').textContent = week >= 53 ? 'Run again' : playing ? 'Pause' : 'Play'; chart(); if (picked) card();
}
function card() {
  const c = $('#card'); c.hidden = !picked; if (!picked) return; const s = SITES[picked - 1], w = Math.min(WEEKS, Math.floor(week)), sum = y => y.weeks.slice(0, w).reduce((a, x) => a + (x.per[s.id] || 0), 0), l = plan.log.filter(e => e.site === s.id && e.week <= w).at(-1);
  c.innerHTML = `<b>Site ${s.id}</b>${s.area}, ${s.crew} people${s.old ? ', old controller' : ''}<br>${n0(sum(plan))} hours lost, ${n0(sum(none))} with no plan<br>${l ? `Last: ${KIND_NAME[l.kind].toLowerCase()}, ${l.m.total < 90 ? n0(l.m.total) + ' min' : (l.m.total / 60).toFixed(1) + ' h'}` : ''}<button type="button" aria-label="Close">×</button>`; c.querySelector('button').onclick = () => { picked = null; card(); };
}
function drawOrder() {
  $('#order').innerHTML = order.map(k => `<li data-k="${k}"><div class="t">${name(k)}<div class="m"><i></i></div></div><button type="button" aria-label="Do ${name(k)} first">Do first</button></li>`).join('');
  document.querySelectorAll('#order button').forEach(b => b.onclick = () => { const k = b.closest('li').dataset.k; order = [k, ...order.filter(x => x !== k)]; replan(); });
}
function road() {
  const pct = w => (w - 1) / WEEKS * 100;
  $('#planText').textContent = wip === 0 ? 'No projects are running. Move the slider at the top to start some.' : `${plan.finished === 6 ? 'All six finish' : `Only ${plan.finished} of 6 finish`} before the peak freeze with ${wip} at a time. In this model the region loses ${n0(plan.total)} hours of sorting in the year, against ${n0(none.total)} with no plan.`;
  $('.proj h2').textContent = plan.finished === 6 ? 'Six projects, all finished before peak' : wip ? `Six projects, ${plan.finished} finished before peak` : 'Six projects, none started';
  $('#road').innerHTML = `<div class="ax"><b></b><div>${[1, 14, 27, 40].map(w => `<span style="left:${pct(w)}%">${month(w)}</span>`).join('')}<span style="right:0">Peak</span></div></div>` + order.map(k => { const a = plan.start[k], b = plan.end[k], l = a ? pct(a) : 0, e = a ? pct((b || FREEZE - 1) + 1) : 0;
    return `<button type="button" data-k="${k}" aria-pressed="${k === sel}"><b>${name(k)}</b><span class="lane">${a ? `<i style="left:${l}%;width:${e - l}%"></i>` : ''}<em style="${e <= 62 ? `left:${e}%` : e - l > 38 ? `right:${100 - e}%;padding-right:10px;color:#2b1b20` : `right:${100 - l}%;padding-right:8px`}">${!a ? 'Not started' : b ? 'Done in ' + month(b) : 'Not finished'}</em></span></button>`; }).join('');
  document.querySelectorAll('#road button').forEach(b => b.onclick = () => { sel = b.dataset.k; document.querySelectorAll('#road button').forEach(x => x.setAttribute('aria-pressed', x === b)); detail(); });
}
const detail = () => $('#detail').innerHTML = `<div>${ART[sel]}</div><div><h3>${name(sel)}</h3><dl>${DETAIL[sel].map((t, i) => `<dt>${DETAIL_HEAD[i]}</dt><dd>${t}</dd>`).join('')}</dl></div>`;
function restart() { week = 1; idx = 0; scene?.clearAll(); }
function replan(first) { plan = runYear({ wip, order }); cPlan = cum(plan); if (!first) { const end = week >= 53; restart(); if (end || calm) { week = 53; idx = plan.log.length; } else playing = true; } drawOrder(); road(); panel(); }
$('#iWip').oninput = e => { wip = +e.target.value; $('#oWip').textContent = wip || 'none'; replan(); };
$('#play').onclick = () => { if (week >= 53) { restart(); playing = true; } else playing = !playing; panel(); };
$('#skip').onclick = () => { week = 53; idx = plan.log.length; playing = false; scene?.clearAll(); panel(); };
$('#chart').onpointermove = e => { const b = $('#chart').getBoundingClientRect(), w = Math.max(1, Math.min(52, Math.floor((e.clientX - b.left) / b.width * 52) + 1)), t = $('#tip'); t.hidden = false; t.textContent = `End of week ${w}: ${n0(cPlan[w - 1])} h, no plan ${n0(cNone[w - 1])} h`; t.style.left = Math.max(0, Math.min(b.width - t.offsetWidth, e.clientX - b.left - t.offsetWidth / 2)) + 'px'; };
$('#chart').onpointerleave = () => $('#tip').hidden = true;

// Team
const man = (x, y, v, n) => `<g transform="translate(${x} ${y})"><path d="M-15 50V20q0-14 15-14t15 14v30z" fill="#2b1b20"/><path d="M-10 46V19q0-10 10-10t10 10v27z" fill="${v}"/><path d="M-10 30h20v4h-20z" fill="#fff"/><circle cy="-6" r="10" fill="${['#e7b893', '#a86f4c', '#f0c9a8', '#7d5038'][n % 4]}"/><path d="M-12-8q0-12 12-12t12 12z" fill="#fff" stroke="#2b1b20" stroke-width="1.5"/></g>`;
$('#crew').innerHTML = ['Boston area', 'Canada'].map(a => `<h3>${a}</h3>`).join('') + SITES.map(s => `<div><svg viewBox="0 0 100 214" role="img" aria-label="Site ${s.id}, ${s.crew} people">${[[50, 24, '#b8321f'], [24, 92, '#1d4d49'], [76, 92, '#1d4d49'], [24, 162, '#f2b632'], [76, 162, '#f2b632']].slice(0, s.crew).map((p, i) => man(...p, s.id * 3 + i * i)).join('')}</svg><b>Site ${s.id}</b></div>`).join('');
const Q = ['January', 'April', 'July', 'October']; let q = 0; const low = START.flatMap((r, i) => r.map((v, j) => ({ i, j, v }))).filter(c => c.v < 2).sort((a, b) => a.v - b.v || a.j - b.j);
const level = (i, j) => { const v = START[i][j], k = low.findIndex(c => c.i === i && c.j === j); return k < 0 ? v : q > Math.floor(k / low.length * 3) ? 2 : v; };
function skills() {
  let g = 0; $('#skills').innerHTML = `<thead><tr><th></th>${SKILLS.map(s => `<th>${s}</th>`).join('')}</tr></thead><tbody>${START.map((r, i) => `<tr><th>Site ${i + 1}</th>${r.map((_, j) => { const v = level(i, j); if (v < 2) g++; return `<td class="${v < 2 ? 'low' : ''}" style="background:${['#fff', '#fff', '#cfe6e4', '#8cbdb8', '#4d8c86'][v]};${v > 3 ? 'color:#fff' : ''}">${v}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
  $('#gaps').textContent = g; $('#gapText').textContent = g ? 'skills that depend on one person, or nobody' : 'gaps left. Anyone can take a holiday.'; $('#quarters').innerHTML = Q.map((n, i) => `<button type="button" aria-pressed="${i === q}">${n}</button>`).join(''); [...$('#quarters').children].forEach((b, i) => b.onclick = () => { q = i; skills(); $('#quarters').children[i].focus(); });
}
// Change-over day
function cut() {
  const late = +$('#iLate').value, c = cutover(late), p = h => h / CUT.window * 100; $('#oLate').textContent = late ? `${late} h` : 'nothing';
  $('#cut').innerHTML = `<div class="line" style="left:${p(c.decide)}%">Decide, hour ${c.decide}</div><div class="hrs"><div class="z" style="left:${p(c.decide)}%;right:0"></div>${c.steps.map((s, i) => `<div class="s ${i === 3 && late ? 'long' : ''}" style="top:${12 + i * 42}px;left:${p(s.from)}%;width:${p(Math.min(s.to, 24) - s.from)}%"></div><div class="l" style="top:${12 + i * 42}px;${i === 3 ? (late < 3 ? `left:${p(s.to)}%` : `left:${p(s.from)}%;color:#fff`) : i > 3 ? `right:${100 - p(s.from)}%` : `left:${p(s.to)}%`}">${s.name}</div>`).join('')}</div><div class="tick">${[0, 6, 12, 18, 24].map(h => `<span>${h ? 'Hour ' + h : 'Start'}</span>`).join('')}</div>`;
  $('#verdict').innerHTML = c.go ? `<b>Go</b>Tests end at hour ${c.ready}, ${c.room ? c.room + ' hours before the decision' : 'exactly at the decision'}. The new controller stays and runs Sunday night.` : `<b>Go back</b>Tests would end at hour ${c.ready}. That is too late to undo a surprise, so at hour ${c.decide} the old controller goes back in and Sunday runs as normal. The team keeps what it learned and books a new date.`;
}
$('#iLate').oninput = cut;
// Hard calls
$('#calls').innerHTML = CALLS.map((c, i) => `<div class="call"><p>${c.t}</p><div class="opts">${c.a.map((a, j) => `<button type="button" data-i="${i}" data-j="${j}">${a}</button>`).join('')}</div><p class="why" aria-live="polite" hidden></p></div>`).join('');
$('#calls').onclick = e => { const b = e.target.closest('button'); if (!b) return; const c = CALLS[b.dataset.i], box = b.closest('.call'); box.querySelectorAll('button').forEach((x, j) => { x.className = j === c.ok ? 'best' : x === b ? 'pick' : ''; }); const y = box.querySelector('.why'); y.hidden = false; y.style.fontWeight = 400; y.style.fontSize = '16px'; y.innerHTML = `<strong>${+b.dataset.j === c.ok ? 'Same call here.' : 'The green one is the call here.'}</strong> `; y.append(c.why); };
// Week
$('#cal').innerHTML = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d, i) => `<b style="grid-area:1/${i + 2}">${d}</b>`).join('') + [8, 10, 12, 14, 16].map(h => `<span style="grid-row:${2 + (h - 8) * 2}">${h}:00</span>`).join('') + WEEK.map(([d, s, l, t, k]) => `<div class="${k}" style="grid-column:${d + 2};grid-row:${2 + (s - 8) * 2}/span ${l * 2}">${t}</div>`).join('');

// Inside one site. Built only when the visitor comes near, drawn only while visible
let sort = null, fault = 'run'; const part = { hall: 0, mach: 0 }; const hrs = m => m < 90 ? `${m} min` : `${(m / 60).toFixed(1).replace('.0', '')} h`;
function setFault(k) {
  fault = k; sort?.go(k); $('#faults').innerHTML = Object.keys(FAULTS).map(f => `<button type="button" data-k="${f}" aria-pressed="${f === k}">${FAULTS[f][0]}</button>`).join(''); const c = $('#fault'); c.hidden = k === 'run'; if (k === 'run') return;
  const a = worst(k, false), b = worst(k, true), bar = m => `<div class="hb">${[['fix', 'Repair'], ['help', 'Wait for help'], ['part', 'Wait for part'], ['restore', 'Find the program']].filter(([q]) => m[q]).map(([q]) => `<i class="b-${q}" style="width:${m[q] / a.total * 100}%"></i>`).join('')}</div>`;
  c.innerHTML = `<h3>${FAULTS[k][0]}</h3><p>${FAULTS[k][1]}</p><p>${FAULTS[k][2]}</p><div class="hr"><span>No plan</span><b>${hrs(a.total)}</b></div>${bar(a)}<div class="hr"><span>With the six projects</span><b>${hrs(b.total)}</b></div>${bar(b)}<div class="hk"><span><i class="b-fix"></i>Repair</span><span><i class="b-help"></i>Wait for help</span>${a.part ? '<span><i class="b-part"></i>Wait for part</span>' : ''}${a.restore ? '<span><i class="b-restore"></i>Find the program</span>' : ''}</div><small>Sample numbers for a bad night, when nobody on shift can fix it${a.part ? ' and the part is missing' : ''}.</small>`;
}
$('#faults').onclick = e => { const b = e.target.closest('button'); if (b) { setFault(b.dataset.k); $(`#faults [data-k="${b.dataset.k}"]`).focus(); } };
setFault('run');
// The machines, close up
let mk = 'cross', mb = false;
function setMachine(k, b) {
  mk = k; mb = b; sort?.machine(k, b); const q = MACHINES[k]; $('#kinds').innerHTML = Object.keys(MACHINES).map(f => `<button type="button" data-k="${f}" aria-pressed="${f === k}">${MACHINES[f].name}</button>`).join('');
  $('#mach').innerHTML = `<h3>${q.name}</h3><p>${b ? q.fault : q.text}</p><div class="set"><button type="button" data-b="0" aria-pressed="${!b}">Working</button><button type="button" data-b="1" aria-pressed="${b}">${q.bad}</button></div><p class="fixes">${q.jobs.length > 1 ? 'Projects' : 'Project'} on this machine</p>${q.jobs.map(j => `<button type="button" class="job" data-j="${j}">${j}</button>`).join('')}`;
}
$('#kinds').onclick = e => { const b = e.target.closest('button'); if (b) { setMachine(b.dataset.k, false); $(`#kinds [data-k="${b.dataset.k}"]`).focus(); } };
$('#mach').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.j) { libKind = 'all'; libPick = LIBRARY.findIndex(p => p.name === b.dataset.j); library(); $('#library').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } else { setMachine(mk, b.dataset.b === '1'); $(`#mach [data-b="${b.dataset.b}"]`).focus(); } };
// All projects
let libKind = 'all', libPick = 0; $('#libTitle').textContent = `${LIBRARY.length} projects I can talk about`;
function library() {
  const n = k => LIBRARY.filter(p => p.kind === k).length; $('#libKinds').innerHTML = [['all', 'All', LIBRARY.length], ...Object.entries(KINDS).map(([k, t]) => [k, t, n(k)])].map(([k, t, c]) => `<button type="button" data-k="${k}" aria-pressed="${k === libKind}">${t} ${c}</button>`).join('');
  $('#libList').innerHTML = LIBRARY.map((p, i) => libKind === 'all' || p.kind === libKind ? `<button type="button" data-i="${i}" aria-pressed="${i === libPick}"><b>${p.name}</b><span>${p.where}</span></button>` : '').join('');
  const p = LIBRARY[libPick]; $('#libOne').innerHTML = `<p class="kind">${KINDS[p.kind]}, ${p.where.charAt(0).toLowerCase() + p.where.slice(1)}</p><h3>${p.name}</h3><p class="prob">${p.problem}</p><dl><dt>The work</dt><dd>${p.work}</dd><dt>How I lead it</dt><dd>${p.lead}</dd><dt>What to count</dt><dd>${p.measure}</dd></dl>`;
}
$('#libKinds').onclick = e => { const b = e.target.closest('button'); if (!b) return; libKind = b.dataset.k; if (libKind !== 'all' && LIBRARY[libPick].kind !== libKind) libPick = LIBRARY.findIndex(p => p.kind === libKind); library(); $(`#libKinds [data-k="${libKind}"]`).focus(); };
$('#libList').onclick = e => { const b = e.target.closest('button'); if (!b) return; const top = $('#libList').scrollTop; libPick = +b.dataset.i; library(); $('#libList').scrollTop = top; $(`#libList [data-i="${libPick}"]`).focus({ preventScroll: true }); if (innerWidth < 861) $('#libOne').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); };
setMachine('cross', false); library();
// One 3D hall serves both parts. It is built when the visitor comes near, and drawn only where the visitor looks
const near = () => part.mach > part.hall ? 'mach' : 'hall', boxOf = k => $(k === 'hall' ? '#hall' : '#machines');
async function openSort() {
  if (openSort.on) return; openSort.on = true; const wait = ['hall', 'mach'].map(k => { const p = document.createElement('p'); p.className = 'wait'; p.textContent = 'Loading the 3D hall'; boxOf(k).append(p); return p; });
  try { const k = near(), q = await createSort({ box: boxOf(k), part: k }, { calm, small: innerWidth < 700 }); sort = q; const other = k === 'hall' ? 'mach' : 'hall'; q.go(fault); q.machine(mk, mb); q.show(boxOf(other), other); q.show(boxOf(near()), near()); wait.forEach(p => p.remove()); if (calm) q.frame(0); } catch (e) { console.warn(e); wait.forEach(p => p.textContent = 'This browser cannot show 3D.'); }
}
new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) openSort(); }, { rootMargin: '700px' }).observe($('.hall'));
const watch = new IntersectionObserver(e => { for (const x of e) part[x.target.id === 'hall' ? 'hall' : 'mach'] = x.isIntersecting ? x.intersectionRect.height : 0; if (sort && part.hall + part.mach) sort.show(boxOf(near()), near()); }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }); watch.observe($('#hall')); watch.observe($('#machines'));
let slow = 0; function drawSort(dt, real) { if (!sort || !(part.hall + part.mach) || document.hidden) return; sort.frame(calm ? 0 : dt); if (calm) return; slow = slow * .96 + (real > .045 ? .04 : 0); if (slow > .7) { slow = 0; sort.lighter(); } }
skills(); cut(); replan(true); detail(); if (calm) $('#skip').click();
new ResizeObserver(chart).observe($('#chart'));
let seen = true; new IntersectionObserver(e => seen = e[0].isIntersecting).observe($('.show'));
let last = performance.now(), tick = 0;
function loop(t) {
  const real = Math.max(0, (t - last) / 1000), dt = Math.min(.05, real); last = t; requestAnimationFrame(loop); if (!window.__hold) drawSort(dt, real); if (!seen || document.hidden) return;
  if (playing && week < 53) { week = Math.min(53, week + dt / SEC); for (; idx < plan.log.length && plan.log[idx].week + plan.log[idx].at <= week; idx++) { const e = plan.log[idx]; if (e.m.total >= 120) scene?.breakdown(e, .5 + e.m.total / 60 * .16); } if (week >= 53) { playing = false; panel(); } else if (t - tick > 120) { tick = t; panel(); } }
  scene?.frame(calm ? 0 : dt, week, !calm);
}
scene?.frame(0, week, false); requestAnimationFrame(loop);
window.__app = { set: w => { week = w; panel(); }, get week() { return week; }, scene, get sort() { return sort; }, openSort, setFault, setMachine, pause: () => { playing = false; panel(); } };
