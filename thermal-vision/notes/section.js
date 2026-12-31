/* Two page sections for every portfolio project, from one data file:
     #project-intro  the quick opening: what it is, why, what is different, my role. Goes right under the top picture.
     #project-notes  achievements, goals, skills, technical data, questions and answers. Goes near the end.
   Plain script, no installs. A page may hold one of them or both. Scripts go last:
     <div id="project-intro"></div> ... <div id="project-notes"></div>
     <script src="notes/data.js"></script><script src="notes/section.js"></script>
   Colors and fonts come from `theme` in the data file. Styles are sealed in, so they never touch the rest of the page. */
(function () {
  'use strict';
  var D = window.PROJECT_NOTES, notes = document.getElementById('project-notes'), top = document.getElementById('project-intro');
  if (!D) return;

  var CSS = [
    ':host{display:block;--bg:#fff;--ink:#1b2022;--soft:#566063;--line:#d2d7d8;--tint:#f1f3f3;--accent:#a5301f;--on:#fff;--head:inherit;--body:inherit;--weight:700;--r:6px;background:var(--bg);color:var(--ink);font-family:var(--body);font-size:17px;line-height:1.55;text-align:left}',
    '*{box-sizing:border-box;min-width:0}h2,h3,h4,p,ul,ol,dl,dd,table{margin:0;padding:0}ul,ol{list-style:none}button,input{font:inherit;color:inherit}[hidden]{display:none!important}',
    'h2,h3,summary b{font-family:var(--head);font-weight:var(--weight);line-height:1.12;text-wrap:balance}h2{font-size:clamp(29px,3.6vw,44px)}h3{font-size:22px}',
    ':focus-visible{outline:3px solid var(--accent);outline-offset:2px}',
    'section{scroll-margin-top:20px;max-width:1180px;margin:auto;padding:clamp(44px,6vw,84px) clamp(18px,4vw,40px) 0}section:last-of-type{padding-bottom:clamp(56px,7vw,96px)}',
    '.quick{padding-block:clamp(40px,5vw,68px)!important;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:32px clamp(32px,6vw,88px)}.quick h2{font-size:clamp(27px,3vw,40px)}.why{margin-top:14px;font-size:19px;color:var(--soft);max-width:46ch}',
    '.nums{display:flex;flex-wrap:wrap;gap:16px 28px;margin-top:26px}.nums div{display:flex;flex-direction:column}.nums dd{order:-1;font-family:var(--head);font-weight:var(--weight);font-size:32px;line-height:1.1;font-variant-numeric:tabular-nums}.nums dt{font-size:15px;color:var(--soft);max-width:20ch}',
    '.pts>div{padding:16px 0;border-top:1px solid var(--line)}.pts>div:last-child{border-bottom:1px solid var(--line)}.pts dt{font-size:15px;font-weight:600;color:var(--accent)}.pts dd b{display:block;font-size:20px;line-height:1.3;margin:2px 0 4px}.pts dd p{color:var(--soft)}',
    '.go{display:flex;flex-wrap:wrap;gap:8px 24px;margin-top:26px}.go button{border:0;background:none;padding:10px 0;min-height:44px;font-weight:600;cursor:pointer;color:var(--accent);text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}.go button:hover{color:var(--ink)}',
    '.lead{max-width:64ch;margin-top:12px;color:var(--soft)}.role{margin-top:12px;font-size:19px;max-width:60ch}',
    '.me{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:36px clamp(32px,6vw,88px);margin-top:34px}.me h3{margin-bottom:14px}',
    '.did li{padding:15px 0;border-top:1px solid var(--line);max-width:66ch}.did li:last-child{border-bottom:1px solid var(--line)}',
    '.did b{display:block;font-size:19px;line-height:1.3;margin-bottom:3px}.did span{color:var(--soft)}',
    '.aim li{position:relative;padding:0 0 10px 20px}.aim li::before{content:"";position:absolute;left:0;top:.6em;width:9px;height:2px;background:var(--accent)}',
    '.can{margin-top:32px}.can dt{font-weight:700;margin-top:12px}.can dd{color:var(--soft)}',
    '.key{display:flex;flex-wrap:wrap;gap:6px 24px;margin-top:18px;font-size:15px;color:var(--soft)}.src{white-space:nowrap}.src::before{content:"";display:inline-block;width:10px;height:10px;margin-right:8px;border:2px solid var(--accent);border-radius:50%;vertical-align:-1px}.src.real::before{background:var(--accent)}.src.calculated::before{border-radius:0}',
    'details{border-top:1px solid var(--line)}.list>details:last-child,.group>details:last-child{border-bottom:1px solid var(--line)}',
    'summary{cursor:pointer;list-style:none;position:relative;padding:16px 44px 16px 0;min-height:48px}summary::-webkit-details-marker{display:none}summary:hover{color:var(--accent)}',
    'summary::after{content:"";position:absolute;right:10px;top:25px;width:9px;height:9px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}details[open]>summary::after{transform:rotate(-135deg);top:29px}',
    '.list{margin-top:28px}.list summary b{font-size:23px;display:block}.list summary span{color:var(--soft);display:block;margin-top:3px}.in{padding:4px 0 34px}.in>*+*{margin-top:16px}.say{max-width:70ch}',
    'table{border-collapse:collapse;width:100%;font-size:16px;line-height:1.45}th,td{text-align:left;vertical-align:top;padding:10px 18px 10px 0;border-bottom:1px solid var(--line)}th{font-size:15px;color:var(--soft);font-weight:600}tbody th{color:var(--ink);font-size:16px}td.s{font-size:15px;color:var(--soft);width:1%}tr:last-child>*{border-bottom:0}',
    '.steps{counter-reset:s}.steps li{counter-increment:s;display:grid;grid-template-columns:34px minmax(0,1.5fr) minmax(0,1fr);gap:0 18px;padding:11px 0;border-bottom:1px solid var(--line)}.steps li:last-child{border:0}.steps li::before{content:counter(s);font-weight:700;color:var(--accent)}.steps b{display:block}.steps i{font-style:normal;color:var(--soft)}.steps i::before{content:"Moves on when: ";color:var(--ink)}',
    '.time{display:grid;grid-template-columns:minmax(96px,190px) minmax(0,1fr);gap:9px 16px;align-items:center;font-size:15px;line-height:1.3}.bar{height:26px;background:var(--tint);position:relative;border-radius:3px}.bar i{position:absolute;top:0;bottom:0;background:var(--accent);border-radius:3px;min-width:3px}.bar.b i{background:none;border:2px solid var(--accent)}.axis{display:flex;justify-content:space-between;color:var(--soft)}',
    '.eq{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:10px 28px}.eq dt{font-weight:700;font-variant-numeric:tabular-nums}.eq dd{color:var(--soft)}',
    '.calc{background:var(--tint);border-radius:var(--r);padding:22px clamp(16px,2.6vw,30px);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px clamp(24px,4vw,56px)}.calc h4{font-size:18px;line-height:1.3;grid-column:1/-1}.calc label{display:block;margin-bottom:12px}.calc label span{display:flex;justify-content:space-between;gap:12px;font-size:16px}.calc output{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.calc input{width:100%;height:32px;margin:0;accent-color:var(--accent);cursor:pointer}',
    '.out div{padding-bottom:12px}.out dt{font-size:16px;color:var(--soft)}.out dd{font-size:25px;line-height:1.2;font-weight:700;font-variant-numeric:tabular-nums}.out p{border-top:1px solid var(--line);padding-top:12px}',
    '.tools{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px;align-items:center}.tools input{flex:1 1 280px;max-width:440px;height:48px;padding:0 14px;border:1.5px solid var(--ink);border-radius:var(--r);background:var(--bg)}.tools input::placeholder{color:var(--soft);opacity:1}.tools button{min-height:48px;padding:0 18px;border:1.5px solid var(--ink);border-radius:var(--r);background:none;cursor:pointer;font-weight:600}.tools button:hover{background:var(--tint)}.tools p{color:var(--soft);font-size:16px}',
    '.group{display:grid;grid-template-columns:230px minmax(0,1fr);column-gap:clamp(24px,4vw,56px);margin-top:38px}.group h3{grid-row:1/span 60;position:sticky;top:20px;align-self:start;padding-top:14px}.group details{grid-column:2}.group summary{font-weight:600;font-size:18px;line-height:1.4;padding-block:14px}.group summary::after{top:21px}.group details[open]>summary::after{top:26px}.a{max-width:68ch;padding:0 44px 20px 0}.a p+p{margin-top:6px;color:var(--soft)}.a.two p:first-child{font-weight:600}.a .src{display:block;margin-top:10px;font-size:15px;color:var(--soft)}',
    '@media(max-width:760px){:host{font-size:16.5px}.me,.calc,.quick{grid-template-columns:minmax(0,1fr)}.group{display:block}.group h3{position:static;padding:0 0 10px}.a{padding-right:0}.eq{grid-template-columns:1fr;gap:2px}.eq dd{margin-bottom:12px}',
    'thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}table,tbody,tr,th,td{display:block;width:auto!important}tr{padding:12px 0;border-bottom:1px solid var(--line)}tr:last-child{border:0}tbody th,tbody td{padding:0;border:0}td[data-h]::before{content:attr(data-h) ": ";color:var(--soft)}td.s{margin-top:3px}.steps li{grid-template-columns:26px minmax(0,1fr)}.steps i{grid-column:2}.time{grid-template-columns:minmax(0,1fr);gap:4px}.time .bar{margin-bottom:9px}.time .void{display:none}}',
    '@media print{.tools{display:none}}'
  ].join('');

  var SRC = { real: 'From the real project', demo: 'Example on this page', calc: 'Calculated' };
  function el(tag, at) {
    var e = document.createElement(tag), k, i;
    for (k in at || {}) if (at[k] != null && at[k] !== false) k === 'cls' ? e.className = at[k] : e.setAttribute(k, at[k] === true ? '' : at[k]);
    for (i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
    return e;
  }
  function all(tag, at, items, f) { var e = el(tag, at); items.forEach(function (x, i) { e.append(f(x, i)); }); return e; }
  function src(s) { return el('span', { cls: 'src ' + (s === 'calc' ? 'calculated' : s) }, SRC[s]); }

  /* ---------- the kinds of technical blocks ---------- */
  var KIND = {
    text: function (b) { return el('p', { cls: 'say' }, b.text); },
    // rows: [name, value, ..., source]. The source is real, demo or calc, or left out with noSource
    table: function (b) {
      var heads = b.noSource ? b.head : b.head.concat('Source');
      return el('table', null, el('thead', null, all('tr', null, heads, function (h) { return el('th', { scope: 'col' }, h); })),
        all('tbody', null, b.rows, function (r) {
          return all('tr', null, r, function (c, i) {
            if (i === 0) return el('th', { scope: 'row' }, c);
            return !b.noSource && i === r.length - 1 ? el('td', { cls: 's' }, src(c)) : el('td', { 'data-h': b.head.length > 2 ? b.head[i] : null }, c);
          });
        }));
    },
    // items: [title, what happens, moves on when]
    steps: function (b) { return all('ol', { cls: 'steps' }, b.items, function (s) { return el('li', null, el('div', null, el('b', null, s[0]), s[1]), s[2] ? el('i', null, s[2]) : null); }); },
    // bars: [name, start, end, outline?], total and unit
    time: function (b) {
      var box = el('div', { cls: 'time' });
      b.bars.forEach(function (r) {
        var i = el('i'); i.style.left = 100 * r[1] / b.total + '%'; i.style.width = 100 * (r[2] - r[1]) / b.total + '%';
        box.append(el('span', null, r[0] + ', ' + (r[2] - r[1]).toFixed(2) + ' ' + b.unit), el('div', { cls: 'bar' + (r[3] ? ' b' : ''), 'aria-hidden': 'true' }, i));
      });
      box.append(el('span', { cls: 'void' }), el('div', { cls: 'axis', 'aria-hidden': 'true' }, el('span', null, '0'), el('span', null, b.total / 2 + ' ' + b.unit), el('span', null, b.total + ' ' + b.unit)));
      return box;
    },
    // items: [formula, meaning]
    eq: function (b) { var d = el('dl', { cls: 'eq' }); b.items.forEach(function (x) { d.append(el('dt', null, x[0]), el('dd', null, x[1])); }); return d; },
    // inputs: {id,label,min,max,step,value,unit}, result(v) returns {rows:[[label,value]], say}
    calc: function (b) {
      var v = {}, out = el('dl', { cls: 'out' }), say = el('p', { 'aria-live': 'polite' }), left = el('div');
      function show() {
        var r = b.result(v); out.textContent = '';
        r.rows.forEach(function (x) { out.append(el('div', null, el('dt', null, x[0]), el('dd', null, x[1]))); });
        say.textContent = r.say;
      }
      b.inputs.forEach(function (n) {
        v[n.id] = n.value;
        var o = el('output', null, n.value + ' ' + n.unit), i = el('input', { type: 'range', min: n.min, max: n.max, step: n.step, value: n.value });
        i.addEventListener('input', function () { v[n.id] = +i.value; o.textContent = i.value + ' ' + n.unit; i.setAttribute('aria-valuetext', o.textContent); show(); });
        left.append(el('label', null, el('span', null, n.label, o), i));
      });
      show();
      return el('div', { cls: 'calc' }, el('h4', null, b.title), left, el('div', { cls: 'out' }, out, say));
    }
  };

  /* ---------- the parts ---------- */
  // intro: { what, why, nums: [[value, label]], usual, here, more, role, did }
  function quick() {
    var n = D.intro, go = el('div', { cls: 'go' });
    function row(name, big, small) { return el('div', null, el('dt', null, name), el('dd', null, el('b', null, big), small ? el('p', null, small) : null)); }
    if (notes) [['Technical data', 'tech'], ['Questions and answers', 'qa']].forEach(function (x) {
      var b = el('button', { type: 'button' }, x[0]);
      b.addEventListener('click', function () {
        var to = notes.shadowRoot.querySelector('.' + x[1]); to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true });
        to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      go.append(b);
    });
    return el('section', { cls: 'quick', 'aria-label': 'The project in short' },
      el('div', null, el('h2', null, n.what), el('p', { cls: 'why' }, n.why), n.nums ? all('dl', { cls: 'nums' }, n.nums, function (x) { return el('div', null, el('dt', null, x[1]), el('dd', null, x[0])); }) : null, go),
      el('dl', { cls: 'pts' }, row('The usual way', n.usual), row('What is different here', n.here, n.more), row('My role', n.role, n.did)));
  }
  function me() {
    var m = D.me, can = el('dl');
    m.skills.forEach(function (s) { can.append(el('dt', null, s[0]), el('dd', null, s[1])); });
    return el('section', { 'aria-label': m.title }, el('h2', null, m.title), m.role ? el('p', { cls: 'role' }, m.role) : null,
      el('div', { cls: 'me' },
        el('div', null, el('h3', null, m.didTitle || 'Achievements'), all('ul', { cls: 'did' }, m.did, function (x) { return el('li', null, el('b', null, x[0]), x[1] ? el('span', null, x[1]) : null); })),
        el('div', null, el('h3', null, m.goalsTitle || 'Goals'), all('ul', { cls: 'aim' }, m.goals, function (g) { return el('li', null, g); }), el('div', { cls: 'can' }, el('h3', null, 'Skills used'), can))));
  }
  function tech() {
    var t = D.tech, has = {};
    t.parts.forEach(function (p) { p.blocks.forEach(function (b) { if (b.kind === 'table' && !b.noSource) b.rows.forEach(function (r) { has[r[r.length - 1]] = 1; }); }); });
    var used = ['real', 'calc', 'demo'].filter(function (k) { return has[k]; });
    return el('section', { cls: 'tech', 'aria-label': t.title }, el('h2', null, t.title), el('p', { cls: 'lead' }, t.lead),
      used.length ? all('p', { cls: 'key' }, used, src) : null,
      all('div', { cls: 'list' }, t.parts, function (p, i) {
        return el('details', { open: i === 0 }, el('summary', null, el('b', null, p.title), el('span', null, p.about)),
          all('div', { cls: 'in' }, p.blocks, function (b) { return KIND[b.kind](b); }));
      }));
  }
  function qa() {
    var q = D.qa, n = 0, items = [], groups = [], count = el('p', { role: 'status' });
    var find = el('input', { type: 'search', placeholder: q.hint || 'Search the questions', 'aria-label': 'Search the questions' }), open = el('button', { type: 'button' }, 'Open all');
    var s = el('section', { cls: 'qa', 'aria-label': q.title }, el('h2', null, q.title), el('p', { cls: 'lead' }, q.lead), el('div', { cls: 'tools' }, find, open, count));
    q.groups.forEach(function (g) {
      var box = el('div', { cls: 'group' }, el('h3', null, g.title)), mine = [];
      g.items.forEach(function (x) {
        var a = el('div', { cls: [].concat(x.a).length > 1 ? 'a two' : 'a' }); [].concat(x.a).forEach(function (p) { a.append(el('p', null, p)); });
        if (x.real) a.append(src('real'));
        var d = el('details', null, el('summary', null, x.q), a);
        mine.push(d); items.push({ d: d, text: (x.q + ' ' + [].concat(x.a).join(' ') + ' ' + g.title).toLowerCase() }); box.append(d); n++;
      });
      groups.push({ box: box, mine: mine }); s.append(box);
    });
    function filter() {
      var words = find.value.toLowerCase().split(/\s+/).filter(Boolean), seen = 0;
      items.forEach(function (i) { var ok = words.every(function (w) { return i.text.indexOf(w) >= 0; }); i.d.hidden = !ok; if (ok) seen++; });
      groups.forEach(function (g) { g.box.hidden = g.mine.every(function (d) { return d.hidden; }); });
      count.textContent = !words.length ? n + ' questions' : seen ? seen + ' of ' + n + ' questions' : 'No question matches. Try a shorter word.';
    }
    find.addEventListener('input', filter);
    open.addEventListener('click', function () { var on = open.textContent === 'Open all'; items.forEach(function (i) { i.d.open = on; }); open.textContent = on ? 'Close all' : 'Open all'; });
    filter(); return s;
  }

  function put(host, parts) {
    if (!host || host.shadowRoot) return;
    var root = host.attachShadow({ mode: 'open' }), th = D.theme || {}, k;
    for (k in th) host.style.setProperty('--' + k, th[k]);
    root.append(el('style', null, CSS)); parts.forEach(function (p) { root.append(p()); });
  }
  put(notes, [me, tech, qa]);
  if (D.intro) put(top, [quick]);
})();
