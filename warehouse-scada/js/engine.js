// The sort center: parcels, belts, sorter, interlocks, alarms and history. No drawing in this file.
// Lengths in meters, time in seconds. x runs to the right, y runs down, seen from above.
(() => {
  'use strict';
  const SC = globalThis.SC = globalThis.SC || {};

  // ---------- where everything stands
  const poly = pts => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, at, len: at[at.length - 1], pos(s) { let i = 1; while (i < at.length - 1 && s > at[i]) i++; const a = pts[i - 1], b = pts[i], L = at[i] - at[i - 1], u = (s - at[i - 1]) / L, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; return [a[0] + dx * u * L, a[1] + dy * u * L, dx, dy]; } }; };
  const LOOP = { x0: 62, x1: 122, y: 35, R: 9, pitch: 1.201, n: 147 }; LOOP.S = LOOP.x1 - LOOP.x0; LOOP.A = Math.PI * LOOP.R; LOOP.len = 2 * (LOOP.S + LOOP.A);
  LOOP.pos = s => { const { S, A, R, x0, x1, y, len } = LOOP; s = ((s % len) + len) % len;
    if (s < S) return [x0 + s, y - R, 1, 0]; s -= S;
    if (s < A) { const a = s / R; return [x1 + Math.sin(a) * R, y - Math.cos(a) * R, Math.cos(a), Math.sin(a)]; } s -= A;
    if (s < S) return [x1 - s, y + R, -1, 0]; s -= S;
    const a = s / R; return [x0 - Math.sin(a) * R, y + Math.cos(a) * R, -Math.cos(a), -Math.sin(a)]; };
  const Z = (id, kind, s0, s1, v, name) => ({ id, kind, s0, s1, v, name });
  const LINES = [
    { id: 'A', name: 'Line A', path: poly([[11, 5], [11, 22], [48, 22]]), doors: [[7, 0], [12, 1], [17, 0]],
      zones: [Z('CV10', 'belt', 0, 17, 1.1, 'Collecting belt'), Z('CV20', 'belt', 17, 37, 1.25, 'Long transition belt'), Z('SG30', 'sing', 37, 46, 1.7, 'Matrix singulator'), Z('SC40', 'scan', 46, 54, 1.9, 'Scan tunnel')],
      lanes: [{ id: 'IN51', path: poly([[48, 22], [64, 22], [68, 26]]), join: 6 }, { id: 'IN52', path: poly([[48, 22], [51, 19], [67, 19], [74, 26]]), join: 12 }] },
    { id: 'B', name: 'Line B', path: poly([[11, 45], [11, 62], [108, 62]]), doors: [[47, 0], [52, 1], [57, 0]],
      zones: [Z('CV10', 'belt', 0, 17, 1.1, 'Collecting belt'), Z('CV20', 'belt', 17, 42, 1.25, 'Long transition belt 1'), Z('CV21', 'belt', 42, 67, 1.25, 'Long transition belt 2'), Z('CV22', 'belt', 67, 92, 1.25, 'Long transition belt 3'), Z('SG30', 'sing', 92, 101, 1.7, 'Matrix singulator'), Z('SC40', 'scan', 101, 114, 1.9, 'Scan tunnel')],
      lanes: [{ id: 'IN51', path: poly([[108, 62], [126, 62], [126, 50], [120, 44]]), join: 90.27 }, { id: 'IN52', path: poly([[108, 62], [111, 59], [119, 59], [119, 51], [112, 44]]), join: 98.27 }] }];
  const CHUTES = []; for (let i = 0; i < 40; i++) { const p = i >> 1, top = p < 10, x = top ? 78 + 4.2 * p : 106 - 4.2 * (p - 10), side = i % 2; CHUTES.push({ i, id: 'CH' + (101 + i), x, y: top ? 26 : 44, dir: (top ? -1 : 1) * (side ? -1 : 1), s: top ? x - 62 : LOOP.S + LOOP.A + 122 - x }); }
  const HAND = { s: 2 * LOOP.S + LOOP.A * 1.5, x: 53, y: 35 };
  const BASE = [29, 36], V = 2.2;
  SC.lay = { poly, LOOP, LINES, CHUTES, HAND, BASE, hall: [0, 0, 140, 70] };

  // ---------- the six problems a visitor can cause
  SC.PROBLEMS = {
    jam: { name: 'Parcel jam', at: 'A.CV20', spot: [[31, 25]], fix: 12 },
    lens: { name: 'Dirty scanner', at: 'B.SC40', spot: [[34, 57], [104, 59.9]], fix: 10 },
    carrier: { name: 'Weak carrier', at: 'XB60', spot: [[44, 39], [53.6, 42.6]], fix: 20 },
    chutes: { name: 'Full chutes', at: 'CH101', spot: [[27, 34], [27, 15.6], [86, 16.6]], fix: 14 },
    estop: { name: 'Emergency stop', at: 'XB60', spot: [[40, 32], [54, 28.6]], fix: 10 },
    link: { name: 'Lost connection', at: 'NET', spot: [], fix: 0 } };

  const SITES = SC.SITES = [['Boston 1', 5600], ['Boston 2', 4900], ['Boston 3', 5200], ['Boston 4', 4300], ['Boston 5', 5400], ['Canada 1', 5300], ['Canada 2', 4600], ['Canada 3', 5000], ['Canada 4', 4100], ['Canada 5', 4700]].map(([name, plan], i) => ({ name, plan, i }));

  // ---------- one site
  class Site {
    constructor(def) {
      this.def = def; this.name = def.name; this.plan = def.plan; this.sd = 101 + def.i * 7919; this.t = 0; this.nid = 1; this.ticket = 4100 + def.i * 50;
      this.lines = LINES.map(L => ({ L, id: L.id, list: [], ext: L.doors.map((_, i) => ({ q: [], wait: this.rnd() * 5, left: 300 + Math.floor(this.rnd() * 500), swap: 0, run: true })), zones: L.zones.map(z => ({ z, id: `${L.id}.${z.id}`, cmd: true, run: true, jam: false, delay: 0, eye: 0, hold: 0, amps: 0, count: 0 })), lanes: L.lanes.map(l => ({ l, id: `${L.id}.${l.id}`, list: [], fly: [], hold: l.path.len - 2, count: 0 })), turn: 0, reads: 0, nos: 0, dirt: 0, flow: 0 }));
      this.off = 0; this.v = V; this.car = Array.from({ length: LOOP.n }, (_, k) => ({ k, p: null, res: false, lock: false, weak: false, miss: 0, uses: 0, bad: [] })); this.sorter = { cmd: true, estop: false, reset: true };
      this.ch = CHUTES.map(c => ({ c, n: Math.floor(this.rnd() * 40), q: [], swap: 0, idle: false, full: false, total: 0 })); this.hand = { q: 0, t: 0, done: 0 };
      this.slides = []; this.bin = { sort: new Float64Array(120), read: new Float64Array(120), no: new Float64Array(120), lap: new Float64Array(120), wrong: new Float64Array(120), k: 0, t: 0 };
      this.al = new Map(); this.alarmLog = []; this.log = []; this.hist = []; this.ht = 0; this.prob = {}; this.tech = null; this.link = true; this.cutT = 0; this.total = 0; this.raw = 0;
      this.run(900, .15); this.hist = this.hist.filter(p => p.t > 270); this.log = []; this.alarmLog = [];
    }
    rnd() { return (this.sd = (this.sd * 16807) % 2147483647) / 2147483647; }
    run(sec, dt = .1) { for (let n = Math.round(sec / dt); n--;) this.step(dt); }
    note(text, who = 'System') { this.log.unshift({ t: this.t, text, who }); if (this.log.length > 120) this.log.pop(); }
    add(k, n = 1) { this.bin[k][this.bin.k] += n; }
    sum(k, n = 120) { let s = 0; for (let i = 0; i < n; i++) s += this.bin[k][(this.bin.k - i + 120) % 120]; return s; }
    get rate() { return this.sum('sort') * 30; }
    get load() { let n = 0; for (const c of this.car) if (c.p) n++; return n / LOOP.n; }
    readRate(k) { const L = this.lines[k]; return L.rr === undefined ? 1 : L.rr; }

    step(dt) {
      this.t += dt; const B = this.bin; B.t += dt; if (B.t >= 1) { B.t -= 1; B.k = (B.k + 1) % 120; for (const k of ['sort', 'read', 'no', 'lap', 'wrong']) B[k][B.k] = 0; }
      const target = this.sorter.cmd && !this.sorter.estop ? V : 0; this.v += Math.sign(target - this.v) * Math.min(Math.abs(target - this.v), dt * (target ? .5 : 1.6));
      for (const q of this.lines) { this.lanes(q, dt); this.zones(q, dt); this.move(q, dt); this.docks(q, dt); }
      this.loop(dt); this.chutes(dt); this.problems(dt); this.walk(dt); this.alarms(dt);
      if ((this.ht -= dt) <= 0) { this.ht = 5; this.hist.push({ t: this.t, rate: this.rate, load: this.load * 100, lap: this.sum('lap') * 30, a: this.readRate(0) * 100, b: this.readRate(1) * 100, al: this.active().length }); if (this.hist.length > 360) this.hist.shift(); }
    }
    parcel() { const r = () => this.rnd(), bag = r() < .3; return { id: this.nid++, bag, l: bag ? .4 + r() * .2 : .32 + r() * .4, w: bag ? .3 + r() * .14 : .26 + r() * .26, h: bag ? .08 + r() * .07 : .12 + r() * .38, yaw: (r() - .5) * .9, tone: Math.floor(r() * 5), to: null, laps: 0, s: 0, tr: 0, off: 0 }; }

    // trailers: three extendable belts feed one collecting belt
    docks(q, dt) {
      const per = 6 * 3600 / (this.plan * 1.02);
      q.ext.forEach((e, i) => { const [y, tr] = q.L.doors[i], j = y - q.L.path.pts[0][1];
        if (e.swap > 0) { e.swap -= dt; if (e.swap <= 0) e.left = 500 + Math.floor(this.rnd() * 400); }
        else if ((e.wait -= dt) <= 0) { const last = e.q[e.q.length - 1]; if (last && last.s < .9) e.wait = .3; else { const p = this.parcel(); p.tr = tr; p.off = (this.rnd() - .5) * .3; e.q.push(p); e.wait = per * (.55 + this.rnd() * .9); if (--e.left <= 0) e.swap = 60; } }
        let lead = null; e.run = true;
        for (const p of e.q) { let t = p.s + dt; if (lead) t = Math.min(t, lead.s - (lead.l + p.l) / 2 - .1); p.s = Math.max(p.s, Math.min(7.6, t)); lead = p; }
        const p = e.q[0]; if (p && p.s >= 7.59) { const z = q.zones[0]; if (z.run && !q.list.some(o => o.tr === tr && Math.abs(o.s - j) < (o.l + p.l) / 2 + .15)) { e.q.shift(); p.s = j; p.off = tr ? -.38 : .38; q.list.push(p); } else e.run = false; } });
    }
    // conveyor zones. A zone stops when the next one stands still and a parcel waits at its end
    zones(q, dt) {
      const line = q.zones, end = q.L.path.len;
      for (let i = line.length - 1; i >= 0; i--) { const z = line[i], g = z.z; let at = null; for (const p of q.list) if (p.s > g.s0 && p.s <= g.s1 && p.s + p.l / 2 > g.s1 - .35) { at = p; break; }
        const next = i === line.length - 1 ? q.lanes.some(l => this.room(l)) : line[i + 1].run, ok = z.cmd && !z.jam && (next || !at); z.block = z.cmd && !z.jam && !ok;
        if (ok && !z.run) { z.delay += dt; if (z.delay > 1.1) { z.run = true; z.delay = 0; } } else if (!ok) { z.run = false; z.delay = 0; }
        z.eye = at ? z.eye + dt : 0; z.at = at;
        if (z.run && at && at.stuck && z.eye > 3) { z.jam = true; z.run = false; z.root = true; }
        let n = 0; for (const p of q.list) if (p.s > g.s0 && p.s <= g.s1) n++; z.n = n; const want = z.run ? 3.2 + (g.s1 - g.s0) * .11 + n * .12 : 0; z.amps += (want - z.amps) * Math.min(1, dt * 1.5); }
      q.end = end;
    }
    room(l) { const a = l.list[l.list.length - 1]; return !a || a.s > a.l / 2 + .75; }
    move(q, dt) {
      const L = q.list, zs = q.zones; L.sort((a, b) => b.s - a.s); const last = [null, null]; let any = null, zi = zs.length - 1;
      for (const p of L) { while (zi > 0 && p.s <= zs[zi].z.s0) zi--; const z = zs[zi], g = z.z; let v = z.run ? g.v : 0; if (p.stuck) v = 0;
        let cap = 1e9; const same = g.kind === 'belt' ? last[p.tr] : any; if (same) cap = same.s - (same.l + p.l) / 2 - .06;
        if (g.kind === 'sing' && any && v) { const u = (p.s - g.s0) / (g.s1 - g.s0), gap = any.s - p.s - (any.l + p.l) / 2, need = .15 + .6 * u; if (gap < need) v *= .18 + .6 * Math.max(0, gap / need); if (u > .25) { p.off *= Math.exp(-dt * 1.6); p.yaw *= Math.exp(-dt * 1.8); } }
        if (g.kind === 'belt' && same === null && any && any.tr !== p.tr && zs[zi + 1] && zs[zi + 1].z.kind === 'sing' && p.s > g.s1 - .3) cap = Math.min(cap, 1e9);
        p.v = v; const to = Math.min(p.s + v * dt, Math.max(p.s, cap));
        if (g.kind === 'scan' && p.s < g.s0 + 3 && to >= g.s0 + 3) this.scan(q, p, z);
        p.s = Math.max(p.s, to); if (p.s > g.s1) { z.count++; if (g.kind === 'sing') p.off = 0; } last[p.tr] = p; any = p; }
      while (L.length && L[0].s >= q.L.path.len) { const i = q.turn, o = 1 - i, a = q.lanes[i], b = q.lanes[o], l = this.room(a) ? a : this.room(b) ? b : null; if (!l) { let s = q.L.path.len; for (const p of L) { if (p.s > s) p.s = s; s = p.s - p.l - .06; if (s < q.L.path.len - 3) break; } break; } q.turn = 1 - q.turn; const p = L.shift(); p.s = Math.min(.4, p.s - q.L.path.len); p.off = 0; p.yaw *= .2; l.list.push(p); }
    }
    scan(q, p, z) { const bad = this.rnd() < .006 + q.dirt; q.reads++; q.rr = (q.rr === undefined ? .993 : q.rr) * .97 + (bad ? 0 : .03); if (bad) { q.nos++; this.add('no'); p.to = -1; } else { this.add('read'); p.to = Math.floor(this.rnd() * 40); } p.scan = this.t; }
    // induction lanes: hold the parcel, pick a free carrier, start at the right moment
    lanes(q, dt) {
      for (const l of q.lanes) { let lead = null; const P = l.l.path; l.run = true;
        for (const p of l.list) { let t = Math.min(l.hold, p.s + 1.9 * dt); if (lead) t = Math.min(t, lead.s - (lead.l + p.l) / 2 - .18); p.s = Math.max(p.s, t); lead = p; }
        const p = l.list[0]; if (p && p.s >= l.hold - .01) { l.run = false; if (this.v > V * .97) { const T = 1, s = l.l.join - V * T - this.off, k = Math.round(s / LOOP.pitch), e = s - k * LOOP.pitch, c = this.car[((k % LOOP.n) + LOOP.n) % LOOP.n]; if (Math.abs(e) <= V * dt / 2 + .001 && !c.p && !c.res && !c.lock) { c.res = true; l.list.shift(); l.fly.push({ p, c, u: 0 }); l.count++; } } }
        if (this.v > .2) l.fly = l.fly.filter(f => { f.u += dt * this.v / V; f.p.s = l.hold + 2 * Math.min(1, f.u * (.4 + .6 * f.u)); if (f.u < 1) return true; f.c.res = false; f.c.p = f.p; f.c.uses++; f.p.z = 0; return false; }); }
    }
    loop(dt) {
      const d = this.v * dt; this.off = (this.off + d) % LOOP.len;
      for (const c of this.car) { if (!c.p) continue; const s1 = (this.off + c.k * LOOP.pitch) % LOOP.len, s0 = s1 - d, p = c.p, hit = s => { const e = ((s - .35 - s0) % LOOP.len + LOOP.len) % LOOP.len; return e <= d && d > 0; };
        if (p.to < 0) { if (hit(HAND.s)) { if (this.hand.q < 14) { this.hand.q++; c.p = null; this.slides.push({ p, u: 0, hand: true }); } else { p.laps++; this.add('lap'); } } continue; }
        const T = this.ch[p.to]; let to = p.late ? this.ch[(p.to + 2) % 40] : T; if (!hit(to.c.s)) continue;
        if (!p.late && c.weak) { p.late = true; continue; }
        if (to.full) { p.laps++; this.add('lap'); if (p.laps > 5) { p.to = -1; p.late = false; } continue; }
        if (p.late) { c.miss++; c.bad.push(this.t); p.late = false; this.add('wrong'); if (c.miss === 1) this.note(`Carrier ${c.k + 1} dropped a parcel one chute too late`); }
        c.p = null; to.q.push(3); this.slides.push({ p, u: 0, c: to.c }); this.add('sort'); this.total++; to.total++; }
      for (const s of this.slides) s.u += dt / 2.6; if (this.slides.length && this.slides[0].u >= 1) this.slides = this.slides.filter(s => s.u < 1);
    }
    chutes(dt) {
      for (const h of this.ch) { if (h.swap > 0) { h.swap -= dt; if (h.swap <= 0) { h.n = 0; h.swap = 0; } } else if (h.n >= 45 && !h.idle) h.swap = 22 + this.rnd() * 10;
        for (let i = 0; i < h.q.length; i++) h.q[i] -= dt; while (h.q.length && h.q[0] <= 0 && h.n < 45 && !h.swap) { h.q.shift(); h.n++; } h.full = h.q.length >= 6; }
      const H = this.hand; if (H.q > 0) { H.t += dt; if (H.t > 5) { H.t = 0; H.q--; H.done++; this.add('sort'); this.total++; } }
    }

    // ---------- problems, technician, tickets
    cause(k) {
      if (this.prob[k]) return; const p = this.prob[k] = { k, t: this.t, state: 'on' };
      if (k === 'jam') { const q = this.lines[0], z = q.zones[1]; const c = q.list.filter(x => x.s < z.z.s1 - .4 && x.s > z.z.s0).sort((a, b) => b.s - a.s)[0]; p.wait = !c; if (c) c.wedge = true; }
      if (k === 'carrier') { p.c = 46; this.car[46].weak = true; }
      if (k === 'chutes') { p.set = [0, 2, 4, 6, 8]; for (const i of p.set) { this.ch[i].idle = true; this.ch[i].n = 45; this.ch[i].swap = 0; while (this.ch[i].q.length < 3) this.ch[i].q.push(0); } }
      if (k === 'estop') { this.sorter.estop = true; this.sorter.reset = false; }
      if (k === 'link') { this.link = false; this.cutT = this.t; this.note('Connection to the region lost. The site keeps sorting'); }
    }
    problems(dt) {
      const j = this.prob.jam; if (j && j.state === 'on') { const q = this.lines[0], z = q.zones[1]; if (j.wait) { const c = q.list.find(x => x.s < z.z.s1 - .4 && x.s > z.z.s0); if (c) { c.wedge = true; j.wait = false; } } for (const p of q.list) if (p.wedge && !p.stuck && p.s > z.z.s1 - .55) { p.stuck = true; p.yaw = 1.1; for (const o of q.list) if (o !== p && !o.stuck && Math.abs(o.s - p.s) < 1.1 && o.s <= p.s) { o.stuck = true; o.yaw = -.7; break; } } }
      const B = this.lines[1]; B.dirt = this.prob.lens ? Math.min(.5, B.dirt + dt / 420) : 0;
    }
    /** what the maintenance ticket says, and who goes where */
    send(k) { const p = this.prob[k]; if (!p || p.state !== 'on' || this.tech) return false; const P = SC.PROBLEMS[k]; p.state = 'sent'; p.ticket = ++this.ticket; this.tech = { k, way: [BASE, ...P.spot], i: 0, x: BASE[0], y: BASE[1], work: 0, back: false }; this.note(`Ticket ${p.ticket} sent to maintenance: ${P.name.toLowerCase()} at ${P.at}`, 'Operator'); return true; }
    walk(dt) {
      const w = this.tech; if (!w) return; const P = SC.PROBLEMS[w.k], p = this.prob[w.k];
      if (w.work > 0) { w.work -= dt; if (w.work <= 0) { this.fix(w.k); w.back = true; w.i = w.way.length - 1; } return; }
      const goal = w.way[w.back ? w.i - 1 : w.i + 1]; if (!goal) { if (w.back) this.tech = null; else w.work = P.fix; return; }
      const dx = goal[0] - w.x, dy = goal[1] - w.y, r = Math.hypot(dx, dy), m = 1.9 * dt; w.dx = dx / (r || 1); w.dy = dy / (r || 1); if (r <= m) { w.x = goal[0]; w.y = goal[1]; w.i += w.back ? -1 : 1; if (!w.back && w.i === w.way.length - 1) { w.work = P.fix; if (p) p.state = 'work'; } if (w.back && w.i === 0) this.tech = null; } else { w.x += w.dx * m; w.y += w.dy * m; }
    }
    fix(k) {
      const p = this.prob[k]; if (!p) return; const say = t => this.note(`Ticket ${p.ticket} closed: ${t}`, 'Technician');
      if (k === 'jam') { for (const x of this.lines[0].list) x.stuck = x.wedge = false; p.state = 'ready'; say('parcels freed, area clear'); }
      else if (k === 'estop') { this.sorter.reset = true; p.state = 'ready'; say('pull cord checked and reset at the machine'); }
      else if (k === 'lens') { delete this.prob.lens; say('scanner window cleaned'); }
      else if (k === 'carrier') { const c = this.car[46]; c.weak = c.lock = false; c.bad = []; c.miss = 0; delete this.prob.carrier; say('drive belt of carrier 47 replaced'); }
      else if (k === 'chutes') { for (const i of p.set) { this.ch[i].idle = false; } delete this.prob.chutes; say('containers changed, handler back at the chutes'); }
    }
    /** restart from the screen. Works only after the technician reported the area clear */
    restart(k) { const p = this.prob[k]; if (!p || p.state !== 'ready') return false; if (k === 'jam') { const z = this.lines[0].zones[1]; z.jam = false; } if (k === 'estop') { if (!this.sorter.reset) return false; this.sorter.estop = false; } delete this.prob[k]; this.note(k === 'jam' ? 'A.CV20 restarted' : 'Sorter XB60 restarted', 'Operator'); return true; }
    lockCarrier(k, on = true) { this.car[k].lock = on; this.note(`Carrier ${k + 1} ${on ? 'taken out of use' : 'back in use'}`, 'Operator'); }
    reconnect() { if (this.link) return; this.link = true; delete this.prob.link; this.back = { from: this.cutT, to: this.t, at: this.t }; this.note(`Connection back. ${Math.round((this.t - this.cutT) / 5)} stored records sent to the region`); }

    // ---------- alarms. Every alarm has a priority, a next step and, if it only follows from another one, a cause
    root() { return this.on('ESTOP') ? 'ESTOP' : this.on('JAM') ? 'JAM' : this.last && this.t - this.last.t < 150 ? this.last.k : null; }
    rootOf(q) { if (this.on('ESTOP')) return 'ESTOP'; if (q.id === 'A' && this.on('JAM')) return 'JAM'; if (this.last && this.t - this.last.t < 150 && (q.id === 'A' || this.last.k !== 'JAM')) return this.last.k; return this.on('CHFULL') ? 'CHFULL' : this.on('HAND') ? this.on('READ.B') ? 'READ.B' : 'HAND' : null; }
    on(k) { const a = this.al.get(k); return !!(a && a.on); }
    set(k, cond, tag, prio, text, todo, cause = null, wait = 0) {
      let a = this.al.get(k); if (!a) { if (!cond) return; a = { k, on: false, hold: 0 }; this.al.set(k, a); }
      if (cond) { a.hold += 0; if (!a.on) { a.since = a.since === undefined ? this.t : a.since; if (this.t - a.since < wait) return; a.on = true; a.ack = false; a.t0 = this.t; a.off = null; a.tag = tag; a.prio = prio; this.raw++; this.alarmLog.unshift({ t: this.t, a }); if (this.alarmLog.length > 200) this.alarmLog.pop(); } a.text = text; a.todo = todo; if (cause && cause !== k) a.cause = cause; else if (!a.cause) a.cause = null; }
      else { a.since = undefined; if (a.on) { a.on = false; a.off = this.t; } if (a.off === null || a.off === undefined || a.ack || a.cause || a.prio === 3 || this.t - a.off > 900) this.al.delete(k); }
    }
    active() { return [...this.al.values()].filter(a => a.on); }
    ack(k) { for (const a of this.al.values()) if (!k || a.k === k || a.cause === k) a.ack = true; this.note(k ? `Alarm ${this.al.get(k) ? this.al.get(k).tag : k} acknowledged` : 'All alarms acknowledged', 'Operator'); }
    alarms() {
      const S = this.sorter, P = this.prob; for (const k of ['JAM', 'ESTOP', 'CHFULL', 'READ.B']) if (this.on(k)) this.last = { k, t: this.t };
      this.set('ESTOP', S.estop, 'XB60.ESTOP', 1, 'Pull cord used at the sorter', S.reset ? 'Area is clear. Restart the sorter.' : 'Send a technician. The cord can only be reset at the machine.');
      const z = this.lines[0].zones[1]; this.set('JAM', z.jam, 'A.CV20.JAM', 1, 'Parcel jam at the end of the long belt, Line A', P.jam && P.jam.state === 'ready' ? 'Area is clear. Restart the belt.' : 'Send a technician to free the parcels.');
      this.lines.forEach((q, i) => { const r = this.rootOf(q), n = q.id;
        this.set('READ.' + n, this.readRate(i) < .9, n + '.SC40.READ', 2, `Scanner on ${q.L.name} reads only ${Math.round(this.readRate(i) * 100)}%`, 'Have the scanner window cleaned.', null, 4);
        for (const v of q.zones) { this.set(v.id + '.S', v.block, v.id + '.STOP', 3, `${v.z.name}, Line ${n}, waits for the next machine`, 'No action here.', r, 3); this.set(v.id + '.E', v.eye > 5 && !v.run, v.id + '.PE', 3, `Light barrier blocked at the end of ${v.id}`, 'Look for parcels at the end of the belt.', v.jam ? 'JAM' : r); this.set(v.id + '.V', !v.run && v.cmd, v.id + '.SPEED', 3, `${v.id} is not at its speed`, 'Check the drive.', v.jam ? 'JAM' : r, 6); }
        for (const l of q.lanes) this.set(l.id + '.W', l.list.length > 0 && !l.run && l.list[l.list.length - 1].s < 3, l.id + '.FULL', 3, `Induction ${l.id} is full`, 'Sorter gives no free carrier.', r, 8);
        q.ext.forEach((e, j) => this.set(`${n}.EX${j}`, !e.run, `${n}.EX0${j + 1}.WAIT`, 3, `Extendable belt ${j + 1}, Line ${n}, waits`, 'No action here.', r, 6)); });
      const bad = this.car.find(c => c.bad.filter(t => this.t - t < 600).length >= 3 && !c.lock); this.set('CARRIER', !!bad, 'XB60.CARRIER', 2, `Carrier ${bad ? bad.k + 1 : 47} drops parcels too late, ${bad ? bad.miss : 3} times now`, 'Take the carrier out of use, repair it in the next break.');
      const full = this.ch.filter(h => h.full); this.set('CHFULL', full.length >= 3, 'XB60.CHUTES', 2, `${full.length} chutes are full, parcels go around again`, 'Send someone to change the containers.'); for (const h of this.ch) this.set(h.c.id, h.full, h.c.id + '.FULL', 3, `Chute ${h.c.id} is full`, 'Change the container.', full.length >= 3 ? 'CHFULL' : null, 2);
      this.set('HAND', this.hand.q >= 13, 'HC70.FULL', 2, 'Manual coding lane is full', 'Find out why so many labels are unread.', this.on('READ.B') ? 'READ.B' : null, 3);
      this.set('LOAD', this.load > .72, 'XB60.LOAD', 2, `Sorter is ${Math.round(this.load * 100)}% full`, 'Reduce the inflow and remove the cause.', this.on('CHFULL') ? 'CHFULL' : this.on('READ.B') ? 'READ.B' : this.root(), 10);
      this.set('RATE', this.t > 300 && this.rate < this.plan * .6, 'SITE.RATE', 2, 'Site sorts less than 60% of the plan', 'Work on the first cause in the list.', this.root() || (this.on('CHFULL') ? 'CHFULL' : this.on('READ.B') ? 'READ.B' : null), 10);
    }
    /** first causes on top, each with the alarms that only follow from it */
    grouped() { const all = [...this.al.values()].filter(a => a.on || (!a.ack && a.off)), top = all.filter(a => !a.cause || (!this.al.has(a.cause) && a.on && !(this.last && this.last.k === a.cause && this.t - this.last.t < 150))); return top.map(a => ({ a, more: all.filter(b => b.cause === a.k && b.on) })).sort((x, y) => (y.a.on - x.a.on) || x.a.prio - y.a.prio || y.a.t0 - x.a.t0); }
  }
  SC.Site = Site;

  // ---------- the region: ten sites, two servers, and what the region still knows when a line is cut
  SC.Region = class {
    constructor() { this.sites = SITES.map(s => new Site(s)); this.srv = { A: true, B: true, on: 'A', gap: 0 }; this.seen = this.sites.map(() => ({})); this.nextJam = 50; this.look(); }
    look() { this.sites.forEach((s, i) => { if (s.link && !this.srv.gap && this.srv.on) this.seen[i] = { t: s.t, rate: s.rate, load: s.load, read: Math.min(s.readRate(0), s.readRate(1)), top: s.grouped().filter(g => g.a.on)[0], n: s.active().length }; }); }
    kill(k) { const S = this.srv; S[k] = !S[k]; if (!S[k] && S.on === k) { S.on = null; S.gap = 6; } else if (!S.on) S.gap = S.gap || 6; }
    step(dt, cur) { for (let n = Math.ceil(dt / .1), i = n; i--;) this.sites[cur].step(dt / n); this.acc = (this.acc || 0) + dt; while (this.acc >= .1) { this.acc -= .1; this.sites.forEach((s, i) => { if (i !== cur) s.step(.1); }); } const S = this.srv; if (S.gap > 0) { S.gap -= dt; if (S.gap <= 0) { S.gap = 0; S.on = S.A ? 'A' : S.B ? 'B' : null; } }
      // small everyday faults at the sites nobody looks at. Their own people fix them
      if ((this.nextJam -= dt) <= 0) { this.nextJam = 90 + Math.random() * 120; const f = this.sites.filter((s, i) => i !== cur && !Object.keys(s.prob).length), s = f[Math.floor(Math.random() * f.length)]; if (s) { s.cause(Math.random() < .7 ? 'jam' : 'chutes'); s.auto = true; } }
      this.sites.forEach((s, i) => { if (s.auto && i !== cur) { for (const k in s.prob) { const p = s.prob[k]; if (p.state === 'on' && s.t - p.t > 40) s.send(k); if (p.state === 'ready') s.restart(k); } if (!Object.keys(s.prob).length) s.auto = false; } });
      this.look(); }
  };
})();
