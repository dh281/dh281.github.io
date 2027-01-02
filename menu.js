// The menu that appears while scrolling: Home, all projects, back to top. One file for every page.
// On a computer it is a slim bar at the left edge, on a phone or tablet a small bar at the bottom that steps aside while you read on.
// A computer page whose own text would sit under the left bar gets the small bar too: decided once for each page and window width.
// Such text near the top only (buttons under the first picture) makes the left bar come a little later instead.
// It lives in a shadow root, so no page can disturb it and it disturbs no page. tools/build.mjs fills in PAGES from projects.json.
(() => {
  if (new URLSearchParams(location.search).has('nomenu')) return; // tools/capture.mjs films without it
  const PAGES = [["labeling-robot","Labeling robot"],["sort-center-controls","Ten sort centers"],["item-picker","Small item picker"],["regional-applications","Robotics applications"],["order-depalletizer","Order depalletizer"],["palletizing-cell","Palletizing cell"],["thermal-vision","Thermal maintenance pilot"],["warehouse-scada","Control room"],["robot-fleet","Mobile robot fleet"],["ehouse-digitalization","Electrical house in a trailer"]]; // [folder, short name]
  const BUILDS = []; // group "Virtual builds": [address, name, picture or nothing]. No entries, no group
  const root = new URL('.', document.currentScript.src), here = new URL('.', location.href).pathname.replace(root.pathname, '').split('/')[0], main = !here;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 1200px) and (hover: hover) and (pointer: fine)');
  const host = document.createElement('div'); host.id = 'site-menu'; const $ = host.attachShadow({ mode: 'open' });
  const icon = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const entry = ([dir, name]) => `<li><a href="${root}${dir}/"${dir === here ? ' aria-current="page"' : ''}><img alt="" width="64" height="40" data-src="${root}media/${dir}.jpg"><span>${name}</span></a></li>`;
  const more = ([to, name, pic]) => { const u = new URL(to, root); return `<li><a${pic ? '' : ' class="plain"'} href="${u}"${location.href.startsWith(u) ? ' aria-current="page"' : ''}>${pic ? `<img alt="" width="64" height="40" data-src="${new URL(pic, root)}">` : ''}<span>${name}</span></a></li>`; };
  $.innerHTML = `<style>
:host{all:initial}
*{box-sizing:border-box;margin:0;padding:0}
nav{--bg:#131a1d;--line:rgba(255,255,255,.2);--on:#fff;font:600 12px/1.1 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;position:fixed;z-index:2147483000;visibility:hidden;opacity:0;transition:opacity .2s,transform .2s,visibility 0s .2s}
nav.on{visibility:visible;opacity:1;transition:opacity .2s,transform .2s}
.bar{display:flex;background:var(--bg);border:1px solid var(--line);box-shadow:0 4px 18px rgba(0,0,0,.28)}
.bar a,.bar button{display:flex;align-items:center;justify-content:center;color:inherit;background:none;border:0;font:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
a:focus-visible,button:focus-visible{outline:3px solid #ffd23e;outline-offset:-3px}
.list{position:absolute;background:var(--bg);border:1px solid var(--line);border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.36);overflow:auto;overscroll-behavior:contain;padding:8px}
.list[hidden]{display:none}
ul{list-style:none}
.list a{display:flex;align-items:center;gap:12px;min-height:48px;padding:4px 12px 4px 4px;border-radius:9px;color:#fff;text-decoration:none;font-size:15px;line-height:1.25}
.list img{width:64px;height:40px;object-fit:cover;border-radius:6px;background:#2b363a;flex:none}
.list .plain{padding-left:12px}
.list h2{font-size:13px;font-weight:600;color:#b9c4c7;padding:14px 12px 6px;margin-top:6px;border-top:1px solid var(--line)}
.list a[aria-current]{background:#fff;color:#131a1d}
@media (hover:hover){.bar a:hover,.bar button:hover{background:rgba(255,255,255,.14)}.list a:not([aria-current]):hover{background:rgba(255,255,255,.14)}}
nav.side{left:0;top:50%;transform:translate(-100%,-50%)}
nav.side.on{transform:translate(0,-50%)}
.side .bar{flex-direction:column;border-left:0;border-radius:0 14px 14px 0;overflow:hidden}
.side .bar a,.side .bar button{flex-direction:column;gap:5px;width:50px;height:56px;font-size:11px}
.side .list{left:60px;top:50%;transform:translateY(-50%);width:292px;max-height:calc(100vh - 24px)}
nav.foot{left:50%;bottom:calc(10px + var(--lift,0px) + env(safe-area-inset-bottom));transform:translate(-50%,70px)}
nav.foot.on{transform:translate(-50%,0)}
.foot .bar{border-radius:99px;overflow:hidden}
.foot .bar a,.foot .bar button{gap:7px;height:44px;padding:0 15px;font-size:14px;white-space:nowrap}
.foot .bar svg{width:19px;height:19px}
.foot .list{bottom:54px;left:50%;transform:translateX(-50%);width:min(340px,calc(100vw - 20px));max-height:min(620px,calc(100vh - 130px));max-height:min(620px,calc(100dvh - 130px))}
@media (prefers-reduced-motion:reduce){nav,nav.on{transition:none}}
@media print{nav{display:none}}
</style><nav aria-label="Site"><div class="list" id="list" hidden><ul><li><a class="plain" href="${root}"${main ? ' aria-current="page"' : ''}>Home</a></li><li><a class="plain" href="${root}leadership/"${here === 'leadership' ? ' aria-current="page"' : ''}>Leadership</a></li>${PAGES.map(entry).join('')}</ul>${BUILDS.length ? `<h2>Virtual builds</h2><ul>${BUILDS.map(more).join('')}</ul>` : ''}</div>
<div class="bar"><a href="${root}">${icon('M4 11.5 12 5l8 6.5M6.5 10v9h11v-9')}Home</a><button type="button" id="open" aria-expanded="false" aria-controls="list">${icon('M5 6h14M5 12h14M5 18h14')}Projects</button><button type="button" id="up">${icon('M12 19V6M6 11.5 12 5.5l6 6')}Top</button></div></nav>`;
  const nav = $.querySelector('nav'), list = $.getElementById('list'), open = $.getElementById('open'); let side = false, from = 0, decided = 0, shown = false, aside = false, last = scrollY, timer = 0, held = false;
  // how far down the page has words, buttons or fields where the left bar stands. Words not faded in yet count, cut off ones do not
  const lowest = () => {
    const edge = 56, seen = new Map(); let low = 0;
    const view = e => { if (!e || e === document.body || e === document.documentElement) return [0, innerWidth]; if (seen.has(e)) return seen.get(e); let [l, r] = view(e.parentElement); const s = getComputedStyle(e); if (s.overflowX !== 'visible' && s.display !== 'inline') { const b = e.getBoundingClientRect(); l = Math.max(l, b.left); r = Math.min(r, b.right); } seen.set(e, [l, r]); return [l, r]; };
    const see = (b, e) => { if (b.width < 2 || b.height < 2 || b.left >= edge || b.right <= 0 || b.bottom + scrollY <= low) return; const [l, r] = view(e); if (Math.min(b.right, r) - Math.max(b.left, l) > 2 && Math.max(b.left, l) < edge) low = b.bottom + scrollY; };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE|DESC)$/i.test(e.tagName)) continue; range.selectNodeContents(n); for (const b of range.getClientRects()) see(b, e); }
    document.querySelectorAll('button,input,select,textarea').forEach(e => see(e.getBoundingClientRect(), e.parentElement)); return low;
  };
  // a page with its own bar at the bottom edge: the small bar sits above it
  const lift = () => { let up = 0; if (!side) for (let e = document.elementsFromPoint(innerWidth / 2, innerHeight - 4).find(e => e !== host); e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) { const r = e.getBoundingClientRect(); if (r.height < innerHeight * .3) up = innerHeight - r.top; break; } nav.style.setProperty('--lift', up + 'px'); };
  const draw = () => { if (shown && decided !== document.documentElement.clientWidth && !shape()) return; const on = shown && scrollY > from && !held && (!aside || !list.hidden); if (on && !nav.classList.contains('on')) lift(); nav.classList.toggle('on', on); };
  const room = () => { const e = [...document.querySelectorAll('footer,main>section')].filter(e => e.offsetHeight).at(-1); if (!e) return; e.style.paddingBottom = ''; if (!side) e.style.setProperty('padding-bottom', parseFloat(getComputedStyle(e).paddingBottom) + 60 + 'px', 'important'); }; // the last lines of a page stay readable
  const toggle = (yes, back) => { if (yes === !list.hidden) return; list.hidden = !yes; open.setAttribute('aria-expanded', yes); if (yes) { list.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); const c = list.querySelector('[aria-current]'); if (c) list.scrollTop = c.offsetTop - list.clientHeight / 2; } else if (back) open.focus(); draw(); };
  const shape = () => { // false: a computer page still loading, its text is not in place yet
    if (wide.matches && document.readyState !== 'complete') return false;
    decided = document.documentElement.clientWidth; const later = wide.matches ? lowest() - innerHeight / 2 + 96 : 0; side = wide.matches && later < innerHeight; from = side ? later : 0; nav.classList.toggle('side', side); nav.classList.toggle('foot', !side); aside = false; room(); return true;
  };
  const scrolled = () => {
    const y = scrollY, d = y - last, was = shown; shown = y > Math.min(600, innerHeight * .6); if (!shown && was || y <= from) toggle(false);
    if (Math.abs(d) < 6 && shown === was && !side) return; last = y;
    if (!side) { if (d > 0) { aside = true; clearTimeout(timer); timer = setTimeout(() => { aside = false; draw(); }, 700); } else aside = false; } // reading on: out of the way, back when the page rests
    draw();
  };
  addEventListener('scroll', scrolled, { passive: true }); addEventListener('load', draw); addEventListener('resize', draw); wide.addEventListener('change', () => { decided = 0; draw(); });
  // a finger on a 3D picture or a slider: the small bar waits until it is lifted
  addEventListener('pointerdown', e => { if (e.composedPath().includes(host)) return; toggle(false); if (!side && e.target.closest?.('canvas,input[type=range]')) { held = true; draw(); } }, { capture: true, passive: true });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (held) { held = false; draw(); } }, { capture: true, passive: true });
  $.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); toggle(false, true); } });
  open.onclick = () => toggle(list.hidden); if (main) $.querySelector('.bar a').onclick = e => { e.preventDefault(); top(); };
  const top = () => { toggle(false); scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); }; $.getElementById('up').onclick = top;
  nav.classList.add('foot'); document.body.append(host); scrolled();
})();
