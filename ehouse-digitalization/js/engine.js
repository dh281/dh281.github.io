// The electrical house as numbers: power, PLC program, cooling, fire, battery. No drawing in here.
// The PLC program is data. The same rungs that run the house are drawn on the page.
(() => {
  'use strict';
  const DT = 0.1, SLOW = 30; // one PLC scan in seconds; heat and battery run 30 times faster than power
  // Four example sites. Places, supply voltages and climates follow the real regions. The plants and their numbers are invented.
  const m = (name, kw, bus) => ({ name, kw, bus });
  const SITES = [
    { id: 'permian', kind: 'oil', land: 'US', place: 'Permian Basin, Texas', near: 'Midland County', pos: '32.0° N, 102.1° W', job: 'Crude oil booster station', kv: 12.47, volts: 480, out: 43, chain: false, loads: [m('Oil pump 1', 250, 'A'), m('Oil pump 2', 250, 'B'), m('Charge pump', 90, 'A'), m('Gas compressor', 110, 'B')], hard: 'Summer heat and dust. Cooling is the weak point.' },
    { id: 'comal', kind: 'rock', land: 'US', place: 'Hill Country, Texas', near: 'Comal County', pos: '29.8° N, 98.2° W', job: 'Limestone crushing plant', kv: 12.47, volts: 480, out: 36, chain: true, loads: [m('Jaw crusher', 150, 'A'), m('Cone crusher', 250, 'B'), m('Screen', 45, 'A'), m('Belt', 90, 'B')], hard: 'Rock dust, and a plant that moves with the quarry face.' },
    { id: 'wood', kind: 'oil', land: 'CA', place: 'Oil sands, Alberta', near: 'Wood Buffalo, north of Fort McMurray', pos: '57.0° N, 111.5° W', job: 'Process water pumps', kv: 25, volts: 600, out: -40, chain: false, loads: [m('Water pump 1', 250, 'A'), m('Water pump 2', 250, 'B'), m('Seal water', 75, 'A'), m('Glycol pump', 45, 'B')], hard: 'Deep cold. The room must never freeze when the motors stop.' },
    { id: 'milton', kind: 'rock', land: 'CA', place: 'Niagara Escarpment, Ontario', near: 'Halton Region, near Milton', pos: '43.5° N, 79.9° W', job: 'Dolostone crushing plant', kv: 27.6, volts: 600, out: 27, chain: true, loads: [m('Jaw crusher', 130, 'A'), m('Cone crusher', 300, 'B'), m('Screen', 55, 'A'), m('Belt', 110, 'B')], hard: 'Hard rock and sudden stops. Belts must be empty before a restart.' }
  ];
  for (const s of SITES) s.loads.forEach((l, i) => { l.id = 'M' + (i + 1); l.wait = 4 - i; });
  // A rung: groups in series, each group holds branches in parallel, each branch holds contacts in series. "!" is a closed contact.
  const r = (note, groups, out, kind = '=', pt = 0) => ({ note, groups, out, kind, pt });
  const PROGRAM = {
    transfer: { name: 'Power transfer', about: 'Two supplies, one tie. The tie may only close when one incomer is open.', rungs: [
      r('Supply A has been gone for 2 seconds', [[['!VA_OK']]], 'A_LOST', 'TON', 2),
      r('Supply B has been gone for 2 seconds', [[['!VB_OK']]], 'B_LOST', 'TON', 2),
      r('Supply A is back and steady for 5 seconds', [[['VA_OK']]], 'A_BACK', 'TON', 5),
      r('Supply B is back and steady for 5 seconds', [[['VB_OK']]], 'B_BACK', 'TON', 5),
      r('Open incomer A', [[['Q1_ON']], [['AUTO', 'A_LOST'], ['LOCK_A'], ['!AUTO', 'HMI_Q1_OPEN']]], 'Q1_TRIP'),
      r('Open incomer B', [[['Q2_ON']], [['AUTO', 'B_LOST'], ['LOCK_B'], ['!AUTO', 'HMI_Q2_OPEN']]], 'Q2_TRIP'),
      r('Open the tie when both supplies are back, or on a fault', [[['QT_ON']], [['AUTO', 'A_BACK', 'B_BACK'], ['LOCK_A'], ['LOCK_B'], ['!AUTO', 'HMI_QT_OPEN']]], 'QT_TRIP'),
      r('Close the tie, only with one incomer open and no fault', [[['!Q1_ON'], ['!Q2_ON']], [['AUTO', 'A_LOST', 'Q2_ON', 'VB_OK'], ['AUTO', 'B_LOST', 'Q1_ON', 'VA_OK'], ['!AUTO', 'HMI_QT_CLOSE']], [['!LOCK_A', '!LOCK_B', '!QT_ON']]], 'QT_CLOSE'),
      r('Close incomer A, never against supply B', [[['A_BACK', '!Q1_ON', '!LOCK_A']], [['!QT_ON'], ['!Q2_ON', '!B_BACK']], [['AUTO'], ['HMI_Q1_CLOSE']]], 'Q1_CLOSE'),
      r('Close incomer B, never against supply A', [[['B_BACK', '!Q2_ON', '!LOCK_B']], [['!QT_ON'], ['!Q1_ON', '!A_BACK']], [['AUTO'], ['HMI_Q2_CLOSE']]], 'Q2_CLOSE')
    ] },
    motors: { name: 'Motor restart', about: 'After a power gap the motors come back one by one, so the supply is not hit by all of them at once.', rungs: [4, 3, 2, 1].flatMap(i => [
      r(`{M${i}}: its bus has been alive for ${5 - i} s`, [[[`BUS${i % 2 ? 'A' : 'B'}_OK`]]], `M${i}_GO`, 'TON', 5 - i),
      r(`{M${i}}: run` + (i < 4 ? `. In a rock plant only while the next machine, {M${i + 1}}, takes the material away` : ''), [[[`M${i}_REQ`, `M${i}_GO`]], ...(i < 4 ? [[['!CHAIN'], [`M${i + 1}_FB`]]] : []), [['!FIRE', '!T_GT_45']]], `M${i}_RUN`)
    ]) },
    cooling: { name: 'Cooling and heating', about: 'One unit works, one waits. If the first does not answer, the second takes over.', rungs: [
      r('Room above 25 °C: ask for cooling', [[['T_GT_25']]], 'COOL_REQ', 'S'),
      r('Room below 22 °C: enough', [[['T_LT_22']]], 'COOL_REQ', 'R'),
      r('Run unit 1', [[['COOL_REQ', '!AC1_FAIL', '!FIRE']]], 'AC1_CMD'),
      r('Unit 1 was told to run but does not answer', [[['AC1_CMD', '!AC1_FB']]], 'AC1_FAIL_T', 'TON', 5),
      r('Remember the failure until someone resets it', [[['AC1_FAIL_T']]], 'AC1_FAIL', 'S'),
      r('Run unit 2 when unit 1 failed, or when it is too hot for one', [[['COOL_REQ']], [['AC1_FAIL'], ['T_GT_30']], [['!AC2_FAIL', '!FIRE']]], 'AC2_CMD'),
      r('Unit 2 was told to run but does not answer', [[['AC2_CMD', '!AC2_FB']]], 'AC2_FAIL_T', 'TON', 5),
      r('Remember the failure', [[['AC2_FAIL_T']]], 'AC2_FAIL', 'S'),
      r('Above 35 °C: slow the drives down to make less heat', [[['T_GT_35']]], 'DERATE', 'S'),
      r('Below 30 °C: full speed again', [[['!T_GT_30']]], 'DERATE', 'R'),
      r('Below 10 °C: ask for heat', [[['T_LT_10']]], 'HEAT_REQ', 'S'),
      r('Above 16 °C: warm enough', [[['T_GT_16']]], 'HEAT_REQ', 'R'),
      r('Run the heater', [[['HEAT_REQ', '!FIRE']]], 'HEAT_CMD')
    ] },
    fire: { name: 'Fire', about: 'One detector warns. Two detectors stop air and motors first, then release the gas.', rungs: [
      r('Two detectors agree', [[['SMOKE_1', 'SMOKE_2']]], 'FIRE', 'S'),
      r('Count down 10 seconds so people can leave', [[['FIRE', '!AC1_FB', '!AC2_FB']]], 'GAS_T', 'TON', 10),
      r('Release the extinguishing gas', [[['GAS_T']]], 'GAS_OUT', 'S')
    ] }
  };
  const ALARMS = [
    ['LOCK_A', 1, 'Bus A locked out after a short circuit', 'Find and repair the fault, then reset'],
    ['LOCK_B', 1, 'Bus B locked out after a short circuit', 'Find and repair the fault, then reset'],
    ['FIRE', 1, 'Fire confirmed by two detectors', 'Leave the house, call the fire team'],
    ['T_GT_45', 1, 'Room above 45 °C, motors stopped', 'Restore cooling before a restart'],
    ['BOTH_LOST', 1, 'Both supplies lost, controls on battery', 'Call the utility, watch the battery'],
    ['T_LT_5', 2, 'Room below 5 °C', 'Bring back power for the heater before things freeze'],
    ['T_GT_35', 2, 'Room above 35 °C, drives slowed', 'Check both cooling units'],
    ['A_LOST', 2, 'Supply A lost', 'Call the utility. Bus A should be on supply B'],
    ['B_LOST', 2, 'Supply B lost', 'Call the utility. Bus B should be on supply A'],
    ['SMOKE_ONE', 2, 'One smoke detector active', 'Go and look before the second one reacts'],
    ['AC2_FAIL', 2, 'Cooling unit 2 does not answer', 'Send a mechanic'],
    ['AC1_FAIL', 3, 'Cooling unit 1 does not answer', 'Unit 2 is running. Plan a repair'],
    ['MANUAL', 3, 'Power transfer is in manual', 'Put it back to auto when the work is done']
  ];
  const QT = { Q1: 'Incomer A', Q2: 'Incomer B', QT: 'Tie' };

  class House {
    constructor(site = SITES[0]) {
      this.site = site; this.loads = site.loads; const LOADS = site.loads;
      this.t = 0; this.scans = 0; this.temp = 24; this.batt = 100; this.plc = true; this.outside = site.out; this.parallel = 0; this.refused = 0;
      this.supply = { A: true, B: true }; this.short = { A: false, B: false }; this.acBroken = { 1: false, 2: false };
      this.speed = {}; this.gap = { A: 0, B: 0 }; this.lastGap = { A: 0, B: 0 }; this.pending = {}; this.timers = {}; this.press = new Set();
      this.log = []; this.alarms = []; this.hist = [];
      const g = this.tag = {};
      for (const p in PROGRAM) for (const x of PROGRAM[p].rungs) g[x.out] = false;
      for (const k of ['LOCK_A', 'LOCK_B', 'AC1_FB', 'AC2_FB']) g[k] = false;
      Object.assign(g, { AUTO: true, Q1_ON: true, Q2_ON: true, QT_ON: false, A_BACK: true, B_BACK: true, SMOKE_1: false, SMOKE_2: false, COOL_REQ: true, AC1_FB: true, CHAIN: site.chain });
      this.timers.A_BACK = this.timers.B_BACK = 99;
      for (const l of LOADS) { g[l.id + '_REQ'] = true; this.timers[l.id + '_GO'] = 99; g[l.id + '_RUN'] = g[l.id + '_FB'] = true; this.speed[l.id] = 0.9; }
      this.inputs();
    }
    say(text) { this.log.push({ t: this.t, text }); if (this.log.length > 60) this.log.shift(); }
    // Which supplies feed a bus right now
    feeds(bus) {
      const g = this.tag, a = this.supply.A && g.Q1_ON, b = this.supply.B && g.Q2_ON, own = bus === 'A' ? a : b, far = bus === 'A' ? b : a;
      const s = []; if (own) s.push(bus); if (g.QT_ON && far) s.push(bus === 'A' ? 'B' : 'A'); return s;
    }
    source(bus) { return this.feeds(bus)[0] || null; }
    inputs() {
      const g = this.tag, T = this.temp;
      g.VA_OK = this.supply.A; g.VB_OK = this.supply.B; g.BUSA_OK = !!this.source('A'); g.BUSB_OK = !!this.source('B');
      g.T_GT_25 = T > 25; g.T_LT_22 = T < 22; g.T_GT_30 = T > 30; g.T_GT_35 = T > 35; g.T_GT_45 = T > 45; g.T_LT_10 = T < 10; g.T_GT_16 = T > 16; g.T_LT_5 = T < 5;
      for (const k of ['Q1_OPEN', 'Q1_CLOSE', 'Q2_OPEN', 'Q2_CLOSE', 'QT_OPEN', 'QT_CLOSE']) g['HMI_' + k] = this.press.has(k);
    }
    static on(g, c) { return c[0] === '!' ? !g[c.slice(1)] : !!g[c]; }
    static power(g, rung) { return rung.groups.every(b => b.some(s => s.every(c => House.on(g, c)))); }
    scan() {
      const g = this.tag; this.inputs();
      for (const p in PROGRAM) for (const x of PROGRAM[p].rungs) {
        const on = House.power(g, x);
        if (x.kind === '=') g[x.out] = on;
        else if (x.kind === 'S') { if (on) g[x.out] = true; }
        else if (x.kind === 'R') { if (on) g[x.out] = false; }
        else { this.timers[x.out] = on ? Math.min((this.timers[x.out] || 0) + DT, 99) : 0; g[x.out] = this.timers[x.out] >= x.pt - 1e-6; }
      }
      this.press.clear(); this.scans++;
    }
    breaker(q, on, why) { const g = this.tag; if (g[q + '_ON'] === on) return; g[q + '_ON'] = on; this.say(`${QT[q]} ${on ? 'closed' : 'opened'}${why || ''}`); }
    field() {
      const g = this.tag;
      for (const b of ['A', 'B']) if (this.short[b] && !g['LOCK_' + b] && g[`BUS${b}_OK`]) { // the protection relay acts by itself, faster than the PLC
        g['LOCK_' + b] = true; const q = b === 'A' ? 'Q1' : 'Q2'; this.breaker(q, false, ' by the protection relay'); if (g.QT_ON) this.breaker('QT', false, ' by the protection relay'); this.pending = {};
      }
      if (this.plc) for (const q of ['Q1', 'Q2', 'QT']) {
        if (g[q + '_TRIP']) { delete this.pending[q]; this.breaker(q, false); }
        else if (g[q + '_CLOSE'] && !this.pending[q]) this.pending[q] = 0.2;
      }
      for (const q in this.pending) if ((this.pending[q] -= DT) <= 1e-6) {
        delete this.pending[q]; const n = { Q1: g.Q1_ON, Q2: g.Q2_ON, QT: g.QT_ON, [q]: true };
        if (n.Q1 && n.Q2 && n.QT) { this.refused++; this.say(`${QT[q]} blocked by the wired interlock`); } else this.breaker(q, true);
      }
      if (g.Q1_ON && g.Q2_ON && g.QT_ON) this.parallel++;
    }
    physics() {
      const g = this.tag; let heat = this.source('A') || this.source('B') ? 5 : 0;
      for (const b of ['A', 'B']) { const live = !!this.source(b); if (!live) this.gap[b] += DT; else if (this.gap[b]) { this.lastGap[b] = this.gap[b]; this.say(`Bus ${b} has power again after ${this.gap[b].toFixed(1)} s, fed by supply ${this.source(b)}`); this.gap[b] = 0; } }
      for (const l of this.loads) {
        const run = this.plc && g[l.id + '_RUN'] && this.source(l.bus), want = run ? (g.DERATE ? 0.6 : 0.9) : 0, s = this.speed[l.id];
        this.speed[l.id] = s < want ? Math.min(want, s + DT * 0.25) : Math.max(want, s - DT * (run ? 0.1 : 0.45)); g[l.id + '_FB'] = this.speed[l.id] > 0.3; heat += this.kw(l) * 0.04;
      }
      g.AC1_FB = !!(this.plc && g.AC1_CMD && !this.acBroken[1] && this.source('A')); g.AC2_FB = !!(this.plc && g.AC2_CMD && !this.acBroken[2] && this.source('B'));
      g.HEAT_FB = !!(this.plc && g.HEAT_CMD && (this.source('A') || this.source('B'))); if (g.HEAT_FB) heat += 24;
      const cool = (g.AC1_FB ? 38 : 0) + (g.AC2_FB ? 38 : 0);
      this.heat = heat; this.cool = cool; this.temp += (heat + 0.15 * (this.outside - this.temp) - cool) / 4000 * SLOW * DT;
      const mains = this.supply.A || this.supply.B; // the charger is fed ahead of the incomers, so a black start is possible
      this.batt = Math.max(0, Math.min(100, this.batt + (mains ? 0.02 : -100 / 1800) * SLOW * DT));
      if (this.plc && this.batt <= 0) { this.plc = false; for (const k in g) if (/_(CMD|TRIP|CLOSE|RUN)$/.test(k)) g[k] = false; this.say('Battery empty. PLC and panel are off'); }
      if (!this.plc && mains && this.batt > 1) { this.plc = true; this.timers = {}; this.say('Control power is back. PLC starts again'); }
      g.BOTH_LOST = !mains; g.SMOKE_ONE = g.SMOKE_1 !== g.SMOKE_2; g.MANUAL = !g.AUTO;
    }
    watch() {
      for (const [tag, prio, text, todo] of ALARMS) {
        const now = !!this.tag[tag], a = this.alarms.find(x => x.tag === tag);
        if (now && !(a && a.active)) { if (a) this.alarms.splice(this.alarms.indexOf(a), 1); this.alarms.push({ tag, prio, text, todo, t: this.t, active: true, seen: false }); }
        else if (!now && a && a.active) a.active = false;
      }
      this.alarms = this.alarms.filter(a => a.active || !a.seen).sort((a, b) => b.active - a.active || a.prio - b.prio || b.t - a.t);
    }
    step() {
      this.t += DT; if (this.plc) this.scan(); this.field(); this.physics(); if (this.plc) this.watch();
      const n = Math.round(this.t / DT); if (n % 5 === 0) { this.hist.push({ t: this.t, temp: this.temp, kw: this.total(), batt: this.batt, a: this.source('A'), b: this.source('B') }); if (this.hist.length > 240) this.hist.shift(); }
    }
    run(sec, each) { for (let i = 0; i < Math.round(sec / DT); i++) { this.step(); if (each) each(this); } return this; }
    kw(l) { return l.kw * this.speed[l.id] ** 2; }
    total() { return this.loads.reduce((s, l) => s + this.kw(l), 0); }
    amps(bus) { // through each breaker
      const own = this.loads.filter(l => l.bus === bus).reduce((s, l) => s + this.kw(l), 0); return own / (Math.sqrt(3) * this.site.volts / 1000 * 0.92);
    }
    flow(q) {
      const g = this.tag, a = this.amps('A'), b = this.amps('B'), live = { Q1: this.supply.A && g.Q1_ON, Q2: this.supply.B && g.Q2_ON };
      if (q === 'QT') return g.QT_ON ? (live.Q1 ? b : live.Q2 ? a : 0) : 0;
      return live[q] ? (q === 'Q1' ? a : b) + (g.QT_ON ? (q === 'Q1' ? b : a) : 0) : 0;
    }
    // What a visitor or operator can do
    act(what) {
      const g = this.tag;
      if (what === 'A' || what === 'B') { this.supply[what] = !this.supply[what]; this.say(`Supply ${what} ${this.supply[what] ? 'returns' : 'fails'}`); }
      else if (what === 'short') { this.short.A = true; this.say('Short circuit on bus A'); }
      else if (what === 'ac') { this.acBroken[1] = true; this.say('Cooling unit 1 breaks'); }
      else if (what === 'ac2') { this.acBroken[2] = true; this.say('Cooling unit 2 breaks'); }
      else if (what === 'smoke') { if (!g.SMOKE_1) { g.SMOKE_1 = true; this.say('Detector 1 smells smoke'); } else { g.SMOKE_2 = true; this.say('Detector 2 smells smoke too'); } }
      else if (what === 'repair') {
        this.supply.A = this.supply.B = true; this.short = { A: false, B: false }; this.acBroken = { 1: false, 2: false };
        for (const k of ['SMOKE_1', 'SMOKE_2', 'FIRE', 'GAS_OUT', 'LOCK_A', 'LOCK_B', 'AC1_FAIL', 'AC2_FAIL']) g[k] = false;
        this.timers.GAS_T = 0; g.AUTO = true; for (const l of this.loads) g[l.id + '_REQ'] = true; this.say('Everything repaired and reset');
      }
      else if (what === 'ack') this.alarms.forEach(a => { a.seen = true; });
      else if (what === 'auto') { g.AUTO = !g.AUTO; this.say(`Power transfer set to ${g.AUTO ? 'auto' : 'manual'}`); }
      else if (/_REQ$/.test(what)) { g[what] = !g[what]; const l = this.loads.find(x => what.startsWith(x.id)); this.say(`${l.name}: ${g[what] ? 'start' : 'stop'} pressed`); }
      else this.press.add(what);
    }
  }

  // Factory tests. Each one runs the real program on a fresh house and measures the answer.
  const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const TESTS = [
    ['Supply A fails', 'Bus A is back within 4 s', S => { const h = new House(S).run(5); h.act('A'); h.run(15); return [h.lastGap.A > 0 && h.lastGap.A < 4 && h.source('A') === 'B', `Back after ${h.lastGap.A.toFixed(1)} s on supply B`]; }],
    ['Both supplies return in the same moment', 'They never touch', S => { const h = new House(S).run(5); h.act('A'); h.run(8); h.act('B'); h.run(8); h.act('A'); h.act('B'); h.run(20); return [!h.parallel && !h.refused && h.source('A') === 'A' && h.source('B') === 'B' && !h.tag.QT_ON, 'Each bus on its own supply, tie open']; }],
    ['2,000 random faults and button presses', 'Never two supplies in parallel', S => {
      const q = rnd(7), h = new House(S), all = ['A', 'B', 'A', 'B', 'auto', 'short', 'repair', 'Q1_OPEN', 'Q1_CLOSE', 'Q2_OPEN', 'Q2_CLOSE', 'QT_OPEN', 'QT_CLOSE'];
      for (let i = 0; i < 2000; i++) { h.act(all[Math.floor(q() * all.length)]); h.run(0.1 + q() * 7); } return [h.parallel === 0, `${h.parallel} times in parallel, wired interlock needed ${h.refused} times`]; }],
    ['Short circuit on bus A', 'Bus B never loses power', S => { const h = new House(S).run(5); let dead = 0; h.act('short'); h.run(30, x => { if (!x.source('B')) dead++; }); return [!dead && !h.source('A') && !h.tag.QT_ON, 'Bus A off and locked, bus B kept running']; }],
    ['Cooling unit 1 breaks', 'Room stays below 35 °C', S => { const h = new House(S).run(5); let m = 0; h.act('ac'); h.run(300, x => { m = Math.max(m, x.temp); }); return [m < 35 && h.tag.AC1_FAIL, `Hottest: ${m.toFixed(1)} °C with unit 2`]; }],
    ['Smoke at both detectors', 'Air and motors stop before the gas', S => { const h = new House(S).run(5); let early = 0; h.act('smoke'); h.run(3); h.act('smoke'); h.run(30, x => { if (x.tag.GAS_OUT && (x.tag.AC1_FB || x.tag.AC2_FB || x.loads.some(l => x.tag[l.id + '_RUN']))) early++; }); return [!early && h.tag.GAS_OUT, 'Gas released with everything stopped']; }],
    ['Both supplies fail', 'Controls stay alive for 20 minutes', S => { const h = new House(S).run(5); h.act('A'); h.act('B'); const s = h.t; while (h.plc && h.t - s < 200) h.step(); const m = (h.t - s) * SLOW / 60; return [m >= 20, `Battery lasted ${m.toFixed(0)} minutes`]; }],
    ['Power returns to an empty battery', 'The house starts by itself', S => { const h = new House(S).run(5); h.act('A'); h.act('B'); h.run(80); const off = !h.plc; h.act('A'); h.run(40); return [off && h.plc && h.source('A') === 'A' && h.source('B') === 'A', 'PLC restarted, both buses on supply A']; }]
  ];
  TESTS.push(['Heater after a blackout in the cold', 'Room warm again, or never cold', S => { const h = new House(S).run(5); h.act('A'); h.act('B'); let lo = 99; h.run(330, x => { lo = Math.min(lo, x.temp); }); h.act('repair'); let on = 0; h.run(200, x => { lo = Math.min(lo, x.temp); if (x.tag.HEAT_FB) on = 1; }); return [h.temp > 10 && (lo > 10 || !!on), lo > 10 ? `Coldest: ${lo.toFixed(0)} °C, no heat needed here` : `Down to ${lo.toFixed(0)} °C, then ${h.temp.toFixed(0)} °C again`]; }]);
  // Wiring checkout. Drawn point against real point. Two wires are swapped and one is loose, as an exercise.
  const WIRES = [
    ['Supply A healthy', 'VA_OK', 0], ['Supply B healthy', 'VB_OK', 1], ['Incomer A closed', 'Q1_ON', 3, 'The PLC would open the wrong breaker.'], ['Incomer B closed', 'Q2_ON', 2, 'The PLC would open the wrong breaker.'],
    ['Tie closed', 'QT_ON', 4], ['Smoke detector 1', 'SMOKE_1', null, 'A real fire would stay unseen by the PLC.'], ['Smoke detector 2', 'SMOKE_2', 6], ['Cooling unit 1 runs', 'AC1_FB', 7]
  ].map(([name, tag, real, why], i) => ({ name, tag, real, why, i, no: 1041 + i }));
  // Weeks from order to power on. Sample numbers.
  function plan(ground, factory) {
    const site = [['Design', 0, 8], ['Ground work', 8, ground], ['Building', 8 + ground, 12], ['Install and wire', 20 + ground, 14], ['Test on site', 34 + ground, 6]];
    const ready = 8 + Math.max(ground, factory);
    const pre = [['Design', 0, 8], ['Ground work', 8, ground], ['Build and test in the factory', 8, factory], ['Truck, set, connect', ready, 3], ['Test on site', ready + 3, 2]];
    return { site, pre, siteEnd: 40 + ground, preEnd: ready + 5 };
  }
  globalThis.EH = { House, SITES, WIRES, PROGRAM, ALARMS, TESTS, plan, DT, SLOW };
})();
