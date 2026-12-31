// Runs the house and connects it to the page.
(() => {
  'use strict';
  const { House, SITES, WIRES, TESTS, PROGRAM, SLOW, plan, house, screens } = EH, $ = id => document.getElementById(id);
  let h, site, side = 'A', chosen = 'Q1', run = true, tab = 'over', prog = 'transfer', link = true, copy = null, lastHtml = '';

  // events
  const doIt = act => { h.note = ''; const n = h.refused; h.act(act); if (/_CLOSE$/.test(act)) setTimeout(() => { const q = act.slice(0, 2); if (!h.tag[q + '_ON']) h.note = q === 'QT' ? 'Refused. Both incomers are closed, and two supplies must never meet.' : 'Refused. The supply is missing, or the tie would join two supplies.'; }, 700); draw(true); return n; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) doIt(b.dataset.act); });
  $('pause').onclick = () => { run = !run; $('pause').textContent = run ? 'Pause' : 'Go on'; document.body.classList.toggle('still', !run); };

  // the trailer: choose a site, walk around it, open a cabinet
  const pick = id => { const p = house.pos[id]; if (p && p.side !== side) return turn(p.side, id); chosen = id; document.querySelectorAll('.it.on,.pl.on').forEach(x => x.classList.remove('on')); for (const k of ['h-', 'p-']) { const e = $(k + id); if (e) e.classList.add('on'); } const [n, t] = house.items(site)[id]; $('iname').textContent = n; $('itext').textContent = t; };
  const turn = (s, id) => { side = s; house.draw($('house'), site, s); house.plan($('plan'), site, s); [...$('sides').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.side === s)); house.update(h); pick(id || (s === 'A' ? 'Q1' : 'PLC')); const v = $('view'), p = house.pos[chosen]; if (p) v.scrollLeft = v.scrollWidth * (263 + .86 * (p.x + p.w / 2)) / 1760 - v.clientWidth / 2; };
  $('stage').addEventListener('click', e => { const g = e.target.closest('[data-it]'); if (g) pick(g.dataset.it); });
  $('stage').addEventListener('keydown', e => { const g = e.target.closest('[data-it]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = g.dataset.it, k = g.id.slice(0, 2); pick(id); const n = $(k + id); if (n) n.focus(); } });
  $('sides').onclick = e => { const b = e.target.closest('button'); if (b) turn(b.dataset.side); };
  $('sitesel').innerHTML = SITES.map((s, i) => `<button type="button" data-i="${i}"><b>${s.place}</b><span>${s.job}</span></button>`).join('');
  $('sitesel').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  const deg = c => `${c} °C (${Math.round(c * 1.8 + 32)} °F)`;
  function go(i) {
    site = SITES[i]; h = globalThis.EH.live = new House(site); h.run(60); h.log = []; h.t = 60; copy = null; [...$('sitesel').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('facts').innerHTML = [['Place', `${site.near}, ${site.pos}`], ['Day', `${deg(site.out)} outside`], ['Power', `${site.kv} kV in, ${site.volts} V inside`], ['Hard part', site.hard]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    screens.sld($('sld'), site); screens.ladder($('ladder'), prog, h.loads); turn(side, chosen); resetTests(); wires(); draw(true);
  }

  // wiring checkout
  let st = []; const newWires = () => { st = WIRES.map(() => ({ done: false, bad: false, fixed: false })); st.lit = null; $('wsay').textContent = 'Trip the first device and see which input lights up.'; };
  function wires() {
    screens.wiring($('wire'), st, site); const n = st.filter(s => s.done).length; $('wn').textContent = `${n} of 8 checked`; const f = document.activeElement, k = $('wl').contains(f) && f.dataset.w;
    $('wl').innerHTML = WIRES.map((w, i) => { const s = st[i]; return `<li class="${s.done ? 'ok' : s.bad ? 'no' : ''}"><span>${w.name}</span>${s.done ? '<em>Checked</em>' : `<button type="button" data-w="${i}">${s.bad ? 'Fix wire' : 'Trip it'}</button>`}</li>`; }).join('');
    if (k) { const b = $('wl').querySelector(`[data-w="${k}"]`) || $('wl').querySelector('button') || $('wagain'); b.focus({ preventScroll: true }); }
  }
  $('wl').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.w, w = WIRES[i], s = st[i], to = s.fixed ? i : w.real;
    if (s.bad) { s.bad = false; s.fixed = true; st.lit = null; if (w.real !== null) { const o = st[w.real]; o.fixed = true; o.bad = false; } $('wsay').textContent = w.real === null ? `Terminal ${i + 1} tightened. Trip the device again.` : `Wires ${w.no} and ${WIRES[w.real].no} swapped back. Trip both again.`; }
    else { st.lit = to; if (to === i) { s.done = true; $('wsay').textContent = st.every(x => x.done) ? 'All eight wires match the drawing. The panel is ready for power.' : `Input ${i} lights up. The wire matches the drawing.`; } else { s.bad = true; $('wsay').textContent = to === null ? `No light. The wire is loose at terminal ${i + 1}. ${w.why}` : `Input ${to} lights up instead of ${i}. Two wires are swapped. ${w.why}`; } }
    wires(); };
  $('wagain').onclick = () => { newWires(); wires(); };

  // tabs, for the panel and the program
  const tabs = (box, list, on) => { box.innerHTML = list.map(([k, n]) => `<button type="button" role="tab" data-k="${k}">${n}</button>`).join(''); const go = k => { [...box.children].forEach(b => { const s = b.dataset.k === k; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; }); on(k); }; box.onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.k); }; box.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const a = [...box.children], n = a[(a.indexOf(document.activeElement) + d + a.length) % a.length]; n.focus(); go(n.dataset.k); }; go(list[0][0]); };

  // control center: this trailer live, the other three sites simulated
  const sites = t => SITES.filter(s => s !== site).map((s, i) => ({ n: s.place, kw: Math.round(s.loads.reduce((x, l) => x + l.kw, 0) * .81 + 9 * Math.sin(t / 7 + i * 2)), T: 23.5 + i * .6 + .5 * Math.sin(t / 11 + i), b: 100, s: s.id === 'comal' ? 'Cooling unit 2 in repair' : 'Normal', p: s.id === 'comal' ? 3 : 0 }));
  const snap = () => { const a = h.alarms.find(x => x.active); return { t: h.t, n: site.place, kw: Math.round(h.total()), T: h.temp, b: h.batt, s: !h.plc ? 'No answer' : a ? a.text : 'Normal', p: !h.plc ? 1 : a ? a.prio : 0, a: h.source('A'), tie: h.tag.QT_ON, ac: h.tag.AC1_FB }; };
  $('link').onclick = () => { link = !link; $('link').textContent = link ? 'Cut the network link' : 'Repair the link'; draw(true); };
  function scada() {
    if (link || !copy) copy = snap(); const c = copy, stale = !link, row = (r, me) => `<tr class="${me ? 'me' : ''} ${me && stale ? 'stale' : ''}"><th scope="row">${r.n}</th><td>${r.kw} kW</td><td>${r.T.toFixed(1)} °C</td><td>${Math.round(r.b)} %</td><td class="s p${me && stale ? 2 : r.p}">${me && stale ? `No link since ${screens.clock(c.t)}, last values shown` : r.s}</td></tr>`;
    $('sites').innerHTML = row(c, true) + sites(h.t).map(r => row(r)).join('');
    const q = stale ? 'Old' : 'Good'; $('tags').innerHTML = [['EH1/Room/Temp', c.T.toFixed(1), '°C'], ['EH1/Power/Load', c.kw, 'kW'], ['EH1/Power/BusA/Source', c.a || 'none', ''], ['EH1/Power/Tie/Closed', c.tie ? 'true' : 'false', ''], ['EH1/Cooling/Unit1/Running', c.ac ? 'true' : 'false', ''], ['EH1/Battery/Charge', Math.round(c.b), '%']].map(([n, val, u]) => `<tr><th scope="row"><code>${n}</code></th><td>${val} ${u}</td><td class="${stale ? 'old' : ''}">${q}</td><td>${screens.clock(c.t)}</td></tr>`).join('');
    document.querySelectorAll('.cut').forEach(e => e.classList.toggle('off', stale));
  }

  // factory tests
  let batch = 0; const resetTests = () => { batch++; $('tests-list').innerHTML = TESTS.map(([n, w]) => `<li><b>${n}</b><span>${w}</span><em>Not run yet</em></li>`).join(''); $('sum').textContent = ''; $('go').disabled = false; $('go').textContent = 'Run the factory tests'; };
  $('go').onclick = async () => { $('go').disabled = true; const mine = batch, on = site; let good = 0; const li = [...$('tests-list').children]; li.forEach(x => { x.className = ''; x.lastChild.textContent = 'Waiting'; });
    for (let i = 0; i < TESTS.length; i++) { li[i].className = 'run'; li[i].lastChild.textContent = 'Running'; await new Promise(r => setTimeout(r, 160)); if (mine !== batch) return; const [ok, m] = TESTS[i][2](on); good += ok; li[i].className = ok ? 'ok' : 'no'; li[i].lastChild.textContent = `${ok ? 'Passed' : 'Failed'}. ${m}`; }
    $('sum').textContent = `${good} of ${TESTS.length} passed`; $('go').disabled = false; $('go').textContent = 'Run the tests again'; };

  // weeks
  const gantt = () => { const g = +$('gw').value, f = +$('fw').value, p = plan(g, f), W = 78; $('gwO').textContent = g + ' weeks'; $('fwO').textContent = f + ' weeks';
    const lane = (list, end, t) => `<div class="lane"><h3>${t}<b>${end} weeks</b></h3>${list.map(([n, a, d]) => `<div class="gb"><span>${n}</span><i style="margin-left:${a / W * 100}%;width:${d / W * 100}%"></i></div>`).join('')}</div>`;
    $('gantt').innerHTML = lane(p.site, p.siteEnd, 'Built on site') + lane(p.pre, p.preEnd, 'Built in a factory');
    $('gsay').textContent = `${p.siteEnd - p.preEnd} weeks sooner. ` + (g > f ? 'The house is ready before the ground is. Faster ground work would help now.' : g < f ? `The ground is ready ${f - g} weeks before the house, so a small delay on site costs nothing.` : 'House and ground are ready in the same week.'); };
  $('gw').oninput = $('fw').oninput = gantt; gantt();

  // draw
  function draw(all) {
    house.update(h); screens.sldUpdate(h); screens.ladderUpdate($('ladder'), prog, h);
    const act = h.alarms.filter(a => a.active), top = act[0], last = h.log[h.log.length - 1];
    const html = h.plc ? screens.page(h, tab) : '<p class="off">No control power</p>';
    if (html !== lastHtml) { const f = document.activeElement, k = $('page').contains(f) && f.dataset.act; $('page').innerHTML = lastHtml = html; if (k) { const b = [...$('page').querySelectorAll('[data-act]')].find(x => x.dataset.act.slice(0, 3) === k.slice(0, 3)); if (b) b.focus(); } }
    $('hclock').textContent = h.plc ? screens.clock(h.t) : ''; $('hbar').className = 'hbar' + (h.plc && top ? ' p' + top.prio : ''); $('hbar').textContent = !h.plc ? '' : top ? top.text : 'Everything normal';
    $('now').textContent = !h.plc ? 'Battery empty. PLC and panel are off' : last && h.t - last.t < 14 ? last.text : top ? top.text : 'All normal. Two supplies, each feeding its own bus.';
    $('nt').textContent = h.temp.toFixed(1) + ' °C'; $('nk').textContent = Math.round(h.total()) + ' kW'; $('nb').textContent = Math.round(h.batt) + ' %'; $('na').textContent = act.length;
    for (const s of ['A', 'B']) { const b = document.querySelector(`.dock [data-act="${s}"]`); b.textContent = h.supply[s] ? `Lose supply ${s}` : `Bring back ${s}`; b.classList.toggle('on', !h.supply[s]); }
    const sm = document.querySelector('.dock [data-act="smoke"]'); sm.textContent = h.tag.SMOKE_1 ? 'Second detector' : 'Smoke'; sm.disabled = h.tag.SMOKE_2; document.querySelector('.dock [data-act="short"]').disabled = h.short.A; document.querySelector('.dock [data-act="ac"]').disabled = h.acBroken[1];
    if (all || Math.round(h.t * 10) % 5 === 0) { scada(); $('log').innerHTML = h.log.slice(-7).reverse().map(e => `<li><time>${screens.clock(e.t)}</time>${e.text}</li>`).join('') || '<li>Nothing has happened yet. Start a problem below.</li>'; }
  }
  let prev = 0, acc = 0, shown = 0;
  const frame = t => { const d = Math.min(.25, (t - prev) / 1000 || 0); prev = t; if (run) { acc += d; while (acc >= .1) { h.step(); acc -= .1; } if (t - shown > 190) { shown = t; draw(); } } requestAnimationFrame(frame); };
  newWires(); go(0);
  tabs($('htabs'), screens.PAGES, k => { tab = k; h.note = ''; draw(true); });
  tabs($('ptabs'), Object.entries(PROGRAM).map(([k, p]) => [k, p.name]), k => { prog = k; $('pabout').textContent = PROGRAM[k].about; screens.ladder($('ladder'), k, h.loads); draw(true); });
  draw(true); requestAnimationFrame(frame); $('slow').textContent = SLOW;
})();
