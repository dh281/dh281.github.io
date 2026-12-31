// How a robot knows where it is: count the wheel turns, then correct at every floor code.
import { rng } from 'app/engine';

// The floor code is our own small pattern: a solid corner to find it, 5 bits column, 5 bits row, 6 check bits. Not a real product code.
function codeBits(x, y) {
  const v = (x << 5) | y, chk = (v * 37 + 11) % 64, bits = ((v << 6) | chk).toString(2).padStart(16, '0'), m = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) m.push(c === 0 || r === 5 ? 1 : r === 0 ? (c + 1) % 2 : c === 5 ? r % 2 : +bits[(r - 1) * 4 + c - 1]);
  return m;
}
function drawCode(g, x, y, px, py, size, dark = '#1c1210', light = '#fff') {
  const q = size / 8; g.fillStyle = light; g.fillRect(px - size / 2, py - size / 2, size, size); g.fillStyle = dark;
  codeBits(x, y).forEach((b, i) => { if (b) g.fillRect(px - size / 2 + q * (1 + i % 6), py - size / 2 + q * (1 + (i / 6 | 0)), q * 1.04, q * 1.04); });
}
// What the camera under robot `no` measured on this square (illustrative, a few millimetres).
function reading(no, x, y) { const r = rng(no * 7919 + x * 613 + y * 97); return { mm: (r() - .5) * 11, across: (r() - .5) * 9, deg: (r() - .5) * 1.4 }; }

// One straight drive. The wheels slip and pull a little to one side. Returns the true sideways error along the way, in mm.
const LENGTH = 60, SLOT = 25;
function drive(spacing, seed = 5) { // spacing in metres, 0 = no codes
  const r = rng(seed), n = () => (r() + r() + r() + r() - 2) * 1.73, d = .1, out = [], reads = []; let off = 0, ang = 0, since = 0;
  for (let s = 0; s <= LENGTH + 1e-9; s += d) {
    out.push({ s, e: off }); ang += .010 * d + .05 * Math.sqrt(d) * n(); off += Math.tan(ang * Math.PI / 180) * d * 1000 ; since += d; // pull 0.01 deg per m, wander 0.05 deg per root m
    if (spacing && since >= spacing - 1e-9) { reads.push({ s, e: off }); off = .8 * n(); ang = .05 * n(); since = 0; }
  }
  return { path: out, reads, worst: Math.max(...out.map(p => Math.abs(p.e))) };
}

export { codeBits, drawCode, reading, LENGTH, SLOT, drive };
