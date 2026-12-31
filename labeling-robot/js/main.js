import { Cell, CFG } from 'app/engine';
import { createScene } from 'app/scene';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const small = matchMedia('(max-width: 860px)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const set = { speed: .38, rate: 1800, delay: .35, mode: 'normal' };
let cell, scene, pace = 1, playing = !calm, seed = 7, lastPlan = null;
const num = (v, d = 2) => (v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(d);

function restart() {
  cell = new Cell({ ...set, seed: seed++ });
  scene.attach(cell); lastPlan = null;
  cell.listeners.push((k, d) => { if (k === 'go') showPlan(d); if (k === 'label') showResult(d); if (k === 'label' || k === 'person') showStats(); });
  for (let i = 0; i < 60 * 5.2 / set.speed; i++) cell.step(1 / 60);      // start with work already on the belt
  showStats();
}
function showPlan(p) {
  lastPlan = p; $('#vX').textContent = num(p.X); $('#vY').textContent = num(p.Y); $('#vZ').textContent = num(p.Z); $('#vT').textContent = num(p.T);
  const box = $('#rounds'); box.replaceChildren(...p.steps.slice(0, 5).map((s, i) => {
    const r = document.createElement('li'), miss = Math.abs(s.next - s.T) * p.v * 1000;
    r.innerHTML = `<b>${i + 1}</b><span>guess ${s.T.toFixed(3)} s</span><span>robot says ${s.next.toFixed(3)} s</span><i style="--w:${Math.min(100, miss * 1.1 + 1)}%"></i>`; r.style.animationDelay = i * 90 + 'ms'; return r;
  }));
  const sum = document.createElement('li'); sum.innerHTML = `<b></b><span>${p.steps.length} loops, ${Math.round(p.cost * 1000)} ms</span><span>close enough, go</span>`; sum.style.animationDelay = '400ms'; box.append(sum);
  $('#state').textContent = p.spot.face === 'side' ? 'Going for the side' : 'Going for the top'; $('#miss').textContent = '';
}
function showResult(p) { $('#state').textContent = `${p.code.text} is on`; $('#miss').textContent = `${Math.round(p.error * 1000)} mm from the planned spot`; }
function showStats() {
  const s = cell.stats, e = s.errs, ok = e.filter(x => x <= .02).length;
  $('#sDone').textContent = s.done; $('#sPerson').textContent = s.person; $('#sErr').textContent = e.length ? Math.round(e.reduce((a, b) => a + b, 0) / e.length * 1000) + ' mm' : '0 mm'; $('#sOk').textContent = e.length ? Math.round(100 * ok / e.length) + ' %' : '100 %';
  $('#dots').innerHTML = e.slice(-40).map((x, i, a) => `<circle cx="${(Math.min(x, .06) / .06 * 300 + 4).toFixed(1)}" cy="${14 + (i * 7) % 17}" r="3.2" class="${x <= .02 ? 'in' : 'out'}" opacity="${(.3 + .7 * (i + 1) / a.length).toFixed(2)}"/>`).join('');
}
function readouts() {
  $('#oSpeed').textContent = `${set.speed.toFixed(2)} m/s, ${Math.round(set.speed * 2362.2 / 10) * 10} in/min`; $('#oRate').textContent = `${set.rate} per hour`; $('#oDelay').textContent = `${Math.round(set.delay * 1000)} ms`;
}
async function start() {
$('#oops').textContent = 'Loading the 3D picture.';
try { scene = await createScene($('#stage'), { small, calm }); } catch (e) { $('#oops').textContent = 'This window cannot show 3D (' + e.message + '). Please open the page in Chrome or Safari.'; throw e; }
restart(); readouts();
for (const [id, key] of [['#iSpeed', 'speed'], ['#iRate', 'rate'], ['#iDelay', 'delay']]) $(id).addEventListener('input', ev => { set[key] = +ev.target.value; cell[key] = set[key]; readouts(); });
$('#iSpeed').addEventListener('change', restart);
const group = (sel, fn) => $$(sel).forEach(b => b.addEventListener('click', () => { $$(sel).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v); }));
group('[data-g=mode]', v => { set.mode = v; restart(); }); group('[data-g=view]', v => { scene.setView(v); $('.show').classList.toggle('near', v !== 'cell'); }); group('[data-g=pace]', v => { pace = +v; });
const play = () => { $('#play').textContent = playing ? 'Pause' : 'Play'; }; play(); $('#play').addEventListener('click', () => { playing = !playing; play(); });
let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe($('#stage'));
let prev = performance.now(), left = 0, slowSum = 0, slowN = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000); prev = now; if (!seen || document.hidden) return;
  if (playing) { left += dt * pace; const h = 1 / 120; while (left >= h) { cell.step(h); left -= h; } }
  scene.draw(dt);
  if (dt < .1) { slowSum += dt; if (++slowN === 50) { if (slowSum / 50 > .024) scene.lighter(); slowSum = slowN = 0; } }   // too slow here: draw fewer points
}
scene.draw(0); document.documentElement.dataset.ready = 1;     // first picture at once
requestAnimationFrame(frame);
window.__cell = { jobs: () => scene.jobs, get cell() { return cell; }, scene, run(s) { for (let i = 0; i < s * 120; i++) cell.step(1 / 120); }, pause() { playing = false; play(); } };
}
start();
