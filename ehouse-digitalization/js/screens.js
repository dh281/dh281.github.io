// Single-line diagram, operator panel, ladder and control center screens.
(() => {
  'use strict';
  const { PROGRAM, House, WIRES } = EH;
  const P = (d, c = '', id = '') => `<path d="${d}" fill="none" class="${c}"${id ? ` id="${id}"` : ''}/>`, T = (x, y, s, c = '', id = '') => `<text x="${x}" y="${y}" class="${c}"${id ? ` id="${id}"` : ''}>${s}</text>`;
  const clock = t => { const s = Math.floor(t) + 8 * 3600; return [s / 3600 % 24, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); };
  const set = (e, k, v) => { if (e && e.dataset[k] !== String(v)) e.dataset[k] = v; }, txt = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };

  // ---- single-line diagram
  const LX = { M1: 90, M3: 230, M2: 670, M4: 810 };
  const brk = (q, x, y, side) => `<g id="d-${q}" class="brk">${P(`M${x - 13} ${y - 13}h26v26h-26z`, 'bx')}${T(x, y + 5, '', 'st')}</g>${T(x + side * 22, y - 2, q === 'QT' ? 'Tie' : 'Incomer ' + (q === 'Q1' ? 'A' : 'B'), side < 0 ? 'e' : '')}${T(x + side * 22, y + 17, '', (side < 0 ? 'e ' : '') + 'num', 'da-' + q)}`;
  function sld(svg, site) {
    const LOADS = site.loads, KV = `${site.kv} kV`, V = `${site.volts} V`;
    const src = (s, x, side) => P(`M${x} 34V84`, 'ln', `d-in${s}`) + P(`M${x - 8} 26l8 -14l8 14z`, 'ln', `d-ar${s}`) + `<circle cx="${x}" cy="98" r="15" class="ln" id="d-t1${s}"/><circle cx="${x}" cy="118" r="15" class="ln" id="d-t2${s}"/>` + P(`M${x} 133V187`, 'ln', `d-lv${s}`) + T(x + side * 24, 30, `Supply ${s}, ${KV}`, side < 0 ? 'e' : '') + T(x + side * 24, 106, '1,000 kVA', side < 0 ? 'e' : '') + T(x + side * 24, 125, `${KV} to ${V}`, side < 0 ? 'e dim' : 'dim');
    const rel = (x, y, id, l) => `<g id="${id}" class="rel"><circle cx="${x}" cy="${y}" r="17"/>${T(x, y + 5, l, 'm')}</g>`;
    let h = src('A', 160, 1) + src('B', 740, -1) + brk('Q1', 160, 200, -1) + brk('Q2', 740, 200, 1) + P('M160 213V280', 'ln', 'd-uA') + P('M740 213V280', 'ln', 'd-uB') + P('M50 280H390', 'bus', 'd-bA') + P('M510 280H850', 'bus', 'd-bB') + P('M390 280H437', 'ln', 'd-tA') + P('M463 280H510', 'ln', 'd-tB');
    h += `<g id="d-QT" class="brk">${P('M437 267h26v26h-26z', 'bx')}${T(450, 285, '', 'st')}</g>` + T(450, 254, 'Tie breaker', 'm') + T(450, 316, '', 'm num', 'da-QT');
    h += T(300, 262, `Bus A, ${V}`, '') + T(600, 262, `Bus B, ${V}`, 'e');
    h += P('M160 240H232', 'dash') + rel(249, 220, 'd-51A', '51') + rel(290, 220, 'd-27A', '27') + rel(331, 220, 'd-86A', '86') + P('M740 240H668', 'dash') + rel(651, 220, 'd-51B', '51') + rel(610, 220, 'd-27B', '27') + rel(569, 220, 'd-86B', '86');
    for (const l of LOADS) { const x = LX[l.id]; h += P(`M${x} 280V318`, 'ln', 'd-f' + l.id) + P(`M${x - 11} 318h22v20h-22z`, 'ln', 'd-c' + l.id) + P(`M${x} 338V356`, 'ln', 'd-g' + l.id) + P(`M${x - 20} 356h40v34h-40zM${x - 20} 390l40 -34`, 'ln', 'd-d' + l.id) + P(`M${x} 390V414`, 'ln', 'd-m' + l.id) + `<circle cx="${x}" cy="434" r="20" class="ln" id="d-o${l.id}"/>` + T(x, 440, 'M', 'm b') + T(x, 476, l.name, 'm b') + T(x, 496, '', 'm num', 'd-k' + l.id); }
    for (const [n, x, b] of [[1, 345, 'A'], [2, 555, 'B']]) h += P(`M${x} 280V318`, 'ln', 'd-a' + n) + P(`M${x - 11} 318h22v20h-22z`, 'ln', 'd-b' + n) + P(`M${x} 338V414`, 'ln', 'd-e' + n) + `<circle cx="${x}" cy="434" r="20" class="ln" id="d-h${n}"/>` + T(x, 440, 'AC', 'm b') + T(x, 476, 'Cooling ' + n, 'm b') + T(x, 496, '', 'm num', 'd-j' + n);
    h += P('M450 414V350', 'dash') + `<g id="d-bt" class="rel">${P('M422 414h56v40h-56z', 'bxx')}${T(450, 440, 'BAT', 'm b')}</g>` + T(450, 476, 'Controls', 'm b') + T(450, 496, '', 'm num', 'd-bv');
    svg.innerHTML = h;
  }
  const $ = id => document.getElementById(id), D = (id, s) => set($(id), 's', s || 'x');
  function sldUpdate(h) {
    const g = h.tag, a = h.source('A'), b = h.source('B'), SA = h.supply.A && 'A', SB = h.supply.B && 'B';
    for (const p of ['in', 'ar', 't1', 't2', 'lv']) { D(`d-${p}A`, SA); D(`d-${p}B`, SB); }
    D('d-uA', a); D('d-uB', b); D('d-bA', a); D('d-bB', b); D('d-tA', a); D('d-tB', b);
    for (const q of ['Q1', 'Q2', 'QT']) { const e = $('d-' + q); set(e, 'on', g[q + '_ON']); txt(e.querySelector('.st'), g[q + '_ON'] ? 'I' : 'O'); txt($('da-' + q), `${g[q + '_ON'] ? 'Closed' : 'Open'}, ${Math.round(h.flow(q))} A`); }
    for (const s of ['A', 'B']) { set($('d-27' + s), 'hot', !h.supply[s]); set($('d-86' + s), 'hot', g['LOCK_' + s]); set($('d-51' + s), 'hot', h.short[s]); }
    for (const l of h.loads) { const s = l.bus === 'A' ? a : b, run = h.speed[l.id] > .02; for (const p of 'fcgd') D(`d-${p}${l.id}`, s); D('d-m' + l.id, run && s); D('d-o' + l.id, run && s); txt($('d-k' + l.id), run ? `${Math.round(h.kw(l))} kW` : 'Stopped'); }
    for (const [n, s] of [[1, a], [2, b]]) { const run = g[`AC${n}_FB`]; for (const p of 'ab') D('d-' + p + n, s); D('d-e' + n, run && s); D('d-h' + n, run && s); txt($('d-j' + n), g[`AC${n}_FAIL`] ? 'Failed' : !s ? 'No power' : run ? 'Runs' : 'Waits'); }
    set($('d-bt'), 'hot', !h.supply.A && !h.supply.B); txt($('d-bv'), Math.round(h.batt) + ' %');
  }

  // ---- operator panel
  const PAGES = [['over', 'Overview'], ['power', 'Power'], ['motors', 'Motors'], ['cool', 'Cooling'], ['alarms', 'Alarms'], ['trend', 'Trends']];
  const line = (hist, key, lo, hi, w, h) => hist.map((p, i) => `${i ? 'L' : 'M'}${(i / 239 * w).toFixed(1)} ${(h - (Math.max(lo, Math.min(hi, p[key])) - lo) / (hi - lo) * h).toFixed(1)}`).join('');
  const chart = (h, key, lo, hi, name, val, marks = []) => `<div class="tr"><p><b>${name}</b><span>${val}</span></p><svg viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label="${name} over the last two minutes, now ${val}">${marks.map(m => `<path d="M0 ${90 - (m - lo) / (hi - lo) * 90}H600" class="lim"/>`).join('')}<path d="${line(h.hist, key, lo, hi, 600, 90)}" class="pen"/></svg></div>`;
  const val = (n, v, u, bad) => `<div class="v${bad ? ' bad' : ''}"><dt>${n}</dt><dd>${v}<small>${u}</small></dd></div>`;
  const btn = (act, label, off) => `<button type="button" data-act="${act}"${off ? ' disabled' : ''}>${label}</button>`;
  const scale = T => { const p = v => ((v + 5) / 55 * 100).toFixed(1); return `<div class="sc" aria-hidden="true"><i class="good" style="left:${p(22)}%;width:${p(30) - p(22)}%"></i><i class="l" style="left:${p(5)}%"></i><i class="l" style="left:${p(35)}%"></i><i class="l" style="left:${p(45)}%"></i><b style="left:${p(Math.max(-5, Math.min(50, T)))}%"></b></div><div class="sl" aria-hidden="true"><span style="left:${p(5)}%">5 cold</span><span style="left:${p(22)}%">22</span><span style="left:${p(30)}%">30</span><span style="left:${p(35)}%">35 slow</span><span style="left:${p(45)}%">45 stop</span></div>`; };
  const busRow = (h, s) => { const f = h.source(s), g = h.tag; return `<li><b>Bus ${s}</b><span class="${f ? '' : 'badt'}">${g['LOCK_' + s] ? 'Locked out' : f ? `On supply ${f}` : 'No power'}</span></li>`; };
  function page(h, p) {
    const g = h.tag, tr = h.trendT;
    if (p === 'over') return `<div class="g2"><dl class="vals">${val('Load', Math.round(h.total()), 'kW')}${val('Room', h.temp.toFixed(1), '°C', h.temp > 35)}${val('Battery', Math.round(h.batt), '%', h.batt < 50)}</dl><ul class="rows">${busRow(h, 'A')}${busRow(h, 'B')}<li><b>Tie</b><span>${g.QT_ON ? 'Closed' : 'Open'}</span></li><li><b>Cooling</b><span class="${g.AC1_FAIL ? 'badt' : ''}">${[1, 2].filter(n => g[`AC${n}_FB`]).map(n => 'Unit ' + n + ' runs').join(', ') || (g.COOL_REQ ? 'Not running' : 'Not needed now')}</span></li></ul></div><div class="mrow">${h.loads.map(l => `<div><i style="height:${(h.speed[l.id] * 100).toFixed(0)}%"></i><b>${l.name}</b><span>${Math.round(h.speed[l.id] * 60)} Hz</span></div>`).join('')}</div>`;
    if (p === 'power') return `<div class="mode"><p><b>Transfer: ${g.AUTO ? 'auto' : 'manual'}</b><span>${g.AUTO ? 'The PLC moves the load. Breaker buttons are locked.' : 'You move the load. The interlocks still protect you.'}</span></p>${btn('auto', g.AUTO ? 'Go to manual' : 'Go to auto')}</div><div class="bk">${[['Q1', 'Incomer A'], ['QT', 'Tie'], ['Q2', 'Incomer B']].map(([q, n]) => `<div class="${g[q + '_ON'] ? 'on' : ''}"><b>${n}</b><strong>${g[q + '_ON'] ? 'Closed' : 'Open'}</strong><span>${Math.round(h.flow(q))} A</span>${btn(q + (g[q + '_ON'] ? '_OPEN' : '_CLOSE'), g[q + '_ON'] ? 'Open' : 'Close', g.AUTO)}</div>`).join('')}</div><p class="msg">${h.note || 'Try it in manual: close the tie while both incomers are closed.'}</p>`;
    if (p === 'motors') return `<div class="mt">${h.loads.map(l => { const on = g[l.id + '_REQ'], run = h.speed[l.id] > .02; return `<div><b>${l.name}</b><span class="bar"><i style="width:${(h.speed[l.id] * 100).toFixed(0)}%"></i></span><span class="n">${Math.round(h.kw(l))} kW</span><span>${!h.source(l.bus) ? 'No power' : run ? (g.DERATE ? 'Slowed' : 'Runs') : on ? 'Waits' : 'Stopped'}</span>${btn(l.id + '_REQ', on ? 'Stop' : 'Start')}</div>`; }).join('')}</div>`;
    if (p === 'cool') return `<div class="big"><dl class="vals">${val('Room', h.temp.toFixed(1), '°C', h.temp > 35)}${val('Heat in', h.heat.toFixed(0), 'kW')}${val('Heat out', h.cool.toFixed(0), 'kW')}</dl>${scale(h.temp)}</div><ul class="rows">${[1, 2].map(n => `<li><b>Unit ${n}</b><span class="${g[`AC${n}_FAIL`] ? 'badt' : ''}">${g[`AC${n}_FAIL`] ? 'Failed, call a mechanic' : g[`AC${n}_FB`] ? 'Runs' : h.source(n === 1 ? 'A' : 'B') ? 'Ready' : 'No power'}</span></li>`).join('')}<li><b>Heater</b><span>${g.HEAT_FB ? 'Runs' : g.HEAT_REQ ? 'Needed, no power' : 'Not needed now'}</span></li><li><b>Drives</b><span>${g.DERATE ? 'Slowed to make less heat' : 'Normal speed'}</span></li></ul>`;
    if (p === 'alarms') return `<div class="mode"><p><b>${h.alarms.filter(a => a.active).length || 'No'} active</b><span>Most urgent first, each with the next thing to do.</span></p>${btn('ack', 'Acknowledge all', !h.alarms.some(a => !a.seen))}</div><div class="al">${h.alarms.slice(0, 6).map(a => `<div class="p${a.prio} ${a.active ? '' : 'gone'} ${a.seen ? 'seen' : ''}"><i>${a.prio}</i><p><b>${a.text}</b><span>${a.active ? a.todo : 'Gone, waiting for acknowledge'}</span></p><time>${clock(a.t)}</time></div>`).join('') || '<p class="msg">Nothing needs you right now. Start a problem below the page to fill this list.</p>'}</div>`;
    return chart(h, 'temp', -5, 55, 'Room', h.temp.toFixed(1) + ' °C', [5, 35, 45]) + chart(h, 'kw', 0, 800, 'Load', Math.round(h.total()) + ' kW') + chart(h, 'batt', 0, 100, 'Battery', Math.round(h.batt) + ' %');
  }

  // ---- ladder. Colors follow the real power flow through each rung
  const CW = 116, RH = 50;
  function ladder(box, key, loads) {
    const say = s => (loads.some(l => /crusher/i.test(l.name)) ? s : s.replace(/\. In a rock plant.*/, '')).replace(/\{M(\d)\}/g, (_, i) => loads[i - 1].name);
    box.innerHTML = PROGRAM[key].rungs.map((r, n) => {
      const rows = Math.max(...r.groups.map(b => b.length)); let x = 16, s = '', id = 0; const seg = d => `<path class="rw" d="${d}" data-k="${id}"/>`;
      s += seg(`M4 26H${x}`); // k is numbered in the same order as in flow()
      r.groups.forEach(br => {
        const len = Math.max(...br.map(b => b.length)), x0 = x, x1 = x + len * CW;
        br.forEach((cs, j) => { const y = 26 + j * RH; if (j) s += `<path class="rw" d="M${x0} ${y - RH}V${y}" data-g="1"/>`;
          cs.forEach((c, i) => { id++; const a = x0 + i * CW, nc = c[0] === '!'; s += `<path class="rw in" data-k="${id}" d="M${a} ${y}H${a + 50}"/><path class="ct" data-k="${id}" d="M${a + 50} ${y - 10}V${y + 10}M${a + 64} ${y - 10}V${y + 10}${nc ? `M${a + 47} ${y + 10}L${a + 67} ${y - 10}` : ''}"/><path class="rw out" data-k="${id}" d="M${a + 64} ${y}H${i === cs.length - 1 ? x1 : a + CW}"/><text x="${a + 57}" y="${y - 14}" data-k="${id}">${c.replace('!', '')}</text>`; });
          if (j) s += `<path class="rw" d="M${x1} ${y - RH}V${y}" data-g="1"/>`; });
        x = x1; });
      const w = x + 170; s += `<path class="rw coil" d="M${x} 26H${x + 60}"/><path class="cl" d="M${x + 68} 14Q${x + 56} 26 ${x + 68} 38M${x + 96} 14Q${x + 108} 26 ${x + 96} 38"/><text x="${x + 82}" y="31" class="k">${{ '=': '', S: 'S', R: 'R', TON: r.pt + 's' }[r.kind]}</text><text x="${x + 82}" y="10">${r.out}</text><path class="rw coil" d="M${x + 104} 26H${w - 4}"/><path class="rail" d="M4 0V${rows * RH + 6}M${w - 4} 0V${rows * RH + 6}"/>`;
      return `<div class="rung" data-n="${n}"><p><b>${n + 1}</b>${say(r.note)}<span class="tm"></span></p><div class="rs"><svg width="${w}" height="${rows * RH + 6}" viewBox="0 0 ${w} ${rows * RH + 6}" role="img" aria-label="Rung ${n + 1}: ${say(r.note)}">${s}</svg></div></div>`;
    }).join('');
  }
  function ladderUpdate(box, key, h) {
    box.classList.toggle('dead', !h.plc);
    box.querySelectorAll('.rung').forEach(el => {
      const r = PROGRAM[key].rungs[el.dataset.n]; let id = 0, p = h.plc;
      const at = (k, hin, on, hout) => { el.querySelectorAll(`[data-k="${k}"]`).forEach(e => set(e, 'h', e.classList.contains('in') ? hin : e.classList.contains('out') ? hout : on)); };
      at(0, p, p, p); el.querySelector('[data-k="0"]').dataset.h = p;
      for (const br of r.groups) { let any = false; for (const cs of br) { let q = p; for (const c of cs) { id++; const on = h.plc && House.on(h.tag, c), out = q && on; at(id, q, on, out); q = out; } any = any || q; } p = any; }
      el.querySelectorAll('.coil,.cl').forEach(e => set(e, 'h', p)); set(el, 'on', h.plc && !!h.tag[r.out]);
      if (r.kind === 'TON') txt(el.querySelector('.tm'), h.timers[r.out] > 0 && h.timers[r.out] < r.pt ? ` ${h.timers[r.out].toFixed(1)} of ${r.pt} s` : '');
    });
  }
  // ---- wiring checkout: the drawing in gray, the wire that is really there in color
  const y = i => 78 + i * 44;
  function wiring(svg, st, site) {
    let h = `<rect x="2" y="2" width="816" height="506" class="sheet"/>` + T(30, 36, 'Field device', 'b') + T(300, 36, 'Terminals TB3', 'b m') + T(388, 36, 'Wire', 'b m') + T(640, 36, 'Input card, slot 1', 'b m') + `<rect x="560" y="50" width="160" height="368" class="card"/>`;
    WIRES.forEach((w, i) => { const Y = y(i), s = st[i], to = s.fixed ? i : w.real, seen = s.done || s.bad;
      h += T(30, Y + 5, w.name) + P(`M206 ${Y}H224M224 ${Y - 8}V${Y + 8}M236 ${Y - 8}V${Y + 8}M236 ${Y}H284`, 'dr') + `<rect x="284" y="${Y - 11}" width="32" height="22" class="tb"/>` + T(300, Y + 5, i + 1, 'm') + P(`M316 ${Y}H572`, 'dr') + `<circle cx="584" cy="${Y}" r="8" class="led" data-on="${st.lit === i}"/>` + T(604, Y + 5, `I:1/${i}`) + T(712, Y + 5, s.done ? 'OK' : '', 'e ok');
      if (seen) h += to === null ? P(`M316 ${Y}H396l14 16`, 'real no') : P(to === i ? `M316 ${Y}H572` : `M316 ${Y}H376C480 ${Y} 460 ${y(to)} 540 ${y(to)}H572`, 'real ' + (to === i ? 'yes' : 'no')); });
    WIRES.forEach((w, i) => { h += `<rect x="326" y="${y(i) - 10}" width="44" height="20" class="wn"/>` + T(348, y(i) + 5, w.no, 'm'); });
    svg.innerHTML = h + P('M2 448H818M430 448V508M620 448V508', 'dr') + T(20, 472, `${site.job}, ${site.near.split(',')[0]}`, 'b') + T(20, 493, 'Digital inputs, 120 V AC. Example drawing') + T(446, 472, 'Sheet') + T(446, 493, '14 of 62', 'b') + T(636, 472, 'State') + T(636, 493, st.every(s => s.done) ? 'Checked, as built' : 'For wiring checkout', 'b');
  }
  EH.screens = { wiring, sld, sldUpdate, PAGES, page, ladder, ladderUpdate, clock };
})();
