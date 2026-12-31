(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], q = new URLSearchParams(location.search);
  let moving = !matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData;

  // films play only while they are on screen
  const loops = $$('.loop'), visible = new Set();
  const play = v => { if (!v.dataset.src) return; if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); };
  const apply = () => { loops.forEach(v => moving && visible.has(v) ? play(v) : v.pause()); $('#motion').textContent = moving ? 'Pause motion' : 'Play motion'; document.documentElement.classList.toggle('still', !moving); };
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)); apply(); }, { threshold: .15 });
  loops.forEach(v => io.observe(v)); 

  // the yellow floor line: comes out of the leadership section and passes every stop. A small robot follows it while you scroll.
  const floor = $('.floor'), svg = $('#line'), track = $('#track'), bot = $('#bot'); let keys = [], y0 = 0, y1 = 1, len = 0, now = 0, raf = 0;
  function lay() {
    const F = floor.getBoundingClientRect(), W = F.width, H = F.height, box = e => { const r = e.getBoundingClientRect(); return { x: r.left - F.left, y: r.top - F.top, r: r.right - F.left, b: r.bottom - F.top }; }, narrow = innerWidth <= 900, stops = $$('.stop').map(box), pad = parseFloat(getComputedStyle($('.path')).paddingLeft), L = narrow ? pad * .5 + 4 : pad + 10, R = W - pad - 10, pts = [];
    if (narrow) pts.push([L, box($('.path')).y], [L, H]);
    else { pts.push([L, -10]); let x = L;
      stops.forEach((s, i) => { if (!i) return; const m = (stops[i - 1].b + s.y) / 2; pts.push([x, m]); x = i % 2 ? R : L; pts.push([x, m]); }); const e = (stops.at(-1).b + H) / 2; pts.push([x, e], [W / 2, e], [W / 2, H + 10]); }
    let d = `M${pts[0]}`; for (let i = 1; i < pts.length; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]]; if (!c) { d += `L${b}`; break; } const u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(38, u / 2, v / 2); d += `L${b[0] - (b[0] - a[0]) / u * r},${b[1] - (b[1] - a[1]) / u * r}Q${b},${b[0] + (c[0] - b[0]) / v * r},${b[1] + (c[1] - b[1]) / v * r}`; }
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); track.setAttribute('d', d); len = track.getTotalLength(); y0 = pts[0][1]; y1 = H; keys = []; let k = 0, l = track.getPointAtLength(0);
    for (let s = 0; s <= len; s += 10) { const p = track.getPointAtLength(s); k += Math.abs(p.y - l.y) + Math.abs(p.x - l.x) * .2; keys.push(k); l = p; } draw(true);
  }
  function want() { const p = Math.max(0, Math.min(1, (innerHeight * .62 - floor.getBoundingClientRect().top - y0) / (y1 - y0))), k = p * keys.at(-1); let a = 0, b = keys.length - 1; while (a < b) { const m = a + b >> 1; keys[m] < k ? a = m + 1 : b = m; } return Math.min(len, a * 10); }
  function draw(jump) {
    raf = 0; const t = moving ? want() : len; now = jump || !moving ? t : now + (t - now) * .14; if (Math.abs(t - now) < 1) now = t;
    track.style.strokeDasharray = `${now} ${len + 20}`; const p = track.getPointAtLength(now), b = track.getPointAtLength(Math.max(0, now - 6)); bot.setAttribute('transform', `translate(${p.x},${p.y}) rotate(${Math.atan2(p.y - b.y, p.x - b.x) * 57.3 || 90}) scale(${innerWidth <= 900 ? .62 : 1})`); if (now !== t) ask();
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(() => draw()); };
  addEventListener('scroll', ask, { passive: true }); new ResizeObserver(lay).observe(floor); document.fonts?.ready.then(lay);
  $('#motion').onclick = () => { moving = !moving; apply(); ask(); }; apply();

  // choose projects by job; ?for=leadership opens the page with that choice
  function show(f, keep) {
    const btn = $$('.filter button'), all = $$('.list article'); if (!btn.some(b => b.dataset.for === f)) f = '';
    btn.forEach(b => b.setAttribute('aria-pressed', b.dataset.for === f)); all.forEach(a => a.hidden = !!f && !a.dataset.for.split(' ').includes(f));
    const on = all.filter(a => !a.hidden); all.forEach(a => a.classList.toggle('first', a === on[0] && on.length % 3 === 1));
    $('#count').textContent = f ? `${all.filter(a => !a.hidden).length} of ${all.length} projects` : ''; $('#copyView').hidden = !f;
    if (!keep) { const u = new URL(location); f ? u.searchParams.set('for', f) : u.searchParams.delete('for'); try { history.replaceState(null, '', u); } catch {} }
  }
  $$('.filter button').forEach(b => b.onclick = () => show(b.dataset.for)); show(q.get('for') || '', true);

  let tt; const say = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); };
  const copy = async u => { try { await navigator.clipboard.writeText(u); say('Link copied'); } catch { prompt('Copy this link', u); } };
  $$('[data-copy]').forEach(b => b.onclick = () => copy(new URL(b.dataset.copy, location.href.split(/[?#]/)[0]).href)); $('#copyView').onclick = () => copy(location.href.split('#')[0]);
})();
