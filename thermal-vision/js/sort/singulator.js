// Matrix singulator: a grid of short belts, each with its own speed, turns a pile into a single line. Camera frame above it.
// Reusable: const m = matrixSingulator(builder, {...}); m.update(cellSpeeds, dt)
import * as T from 'three';
import { rounded, detail } from './parts.js';
export function matrixSingulator(b, { x, z, y, nx = 9, nz = 6, cx = .74, cz = .36 }) {
  const L = nx * cx, W = nz * cz, xc = x + L / 2;
  b.box('plastic', L, .1, W, xc, y - .2, z, { t: 5 }); for (const s of [-1, 1]) { b.box('frame', L + .1, .42, .08, xc, y - .19, z + s * (W / 2 + .08), { t: 1 }); b.box('chute', L + .1, .3, .03, xc, y + .19, z + s * (W / 2 + .06), { t: 1 }); b.box('yellow', L + .1, .03, .09, xc, y + .35, z + s * (W / 2 + .07)); }
  // one small motor for each belt, hanging below in rows
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const X = x + (i + .5) * cx, Z = z - W / 2 + (k + .5) * cz; b.cyl('motor', .06, .24, X + .12, y - .36, Z, 'z', { t: 14 }); b.box('navy', .14, .14, .1, X - .06, y - .35, Z, { t: 9 }); }
  for (let i = 0; i <= 4; i++) { const X = x + .2 + i * (L - .4) / 4; for (const s of [-1, 1]) { b.box('leg', .11, y - .4, .11, X, (y - .4) / 2, z + s * (W / 2 + .06)); b.box('leg', .28, .025, .28, X, .013, z + s * (W / 2 + .06)); } b.box('leg', .08, .08, W, X, y - .5, z); if (i < 4) b.bar('leg', .05, [X, .4, z + W / 2 + .06], [X + (L - .4) / 4, y - .6, z + W / 2 + .06]); }
  // camera and light frame
  const H = y + 2; for (const X of [x + .3, x + L - .3]) for (const s of [-1, 1]) b.box('white', .1, 2.2, .1, X, y + .9, z + s * (W / 2 + .2)); for (const s of [-1, 1]) b.box('white', L - .5, .1, .1, xc, H, z + s * (W / 2 + .2)); for (const X of [x + .3, xc, x + L - .3]) b.box('white', .1, .1, W + .4, X, H, z);
  for (const X of [x + L * .28, x + L * .72]) { b.box('plastic', .3, .16, .16, X, H - .14, z, { t: 10 }); b.cyl('lens', .05, .06, X, H - .25, z, 'y', { t: 8 }); b.box('glow', .1, .04, W * .8, X + .5, H - .06, z, { t: 12, noShade: 1 }); }
  // the drive cabinets along the side
  for (let i = 0; i < 3; i++) { b.box('cab', .7, .8, .24, x + 1.1 + i * 2.2, y - .75, z - W / 2 - .3, { t: 6 }); b.box('plastic', .3, .2, .02, x + 1.1 + i * 2.2, y - .6, z - W / 2 - .43, { t: 7 }); b.cyl('green', .02, .02, x + 1.35 + i * 2.2, y - .6, z - W / 2 - .43, 'z', { t: 8 }); }
  const cells = b.live(rounded(cx - .045, .09, cz - .035, .035), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .66 }), nx * nz, 6), ribs = b.live(new T.BoxGeometry(.018, .008, cz - .06), new T.MeshStandardMaterial({ color: '#8d979c', roughness: .7 }), nx * nz * 4, 6), M = new T.Matrix4(), run = new Float32Array(nx * nz), c = new T.Color(), slow = new T.Color('#33383c'), fast = new T.Color('#1f8f80');
  for (let i = 0; i < nx * nz; i++) { cells.setMatrixAt(i, new T.Matrix4().makeTranslation(x + (Math.floor(i / nz) + .5) * cx, y - .045, z - W / 2 + (i % nz + .5) * cz)); cells.setColorAt(i, slow); }
  return { x, z, y, nx, nz, cx, cz, L, W, index: (i, k) => i * nz + k, update(speed, dt) {
    for (let i = 0; i < nx * nz; i++) { const v = speed[i]; run[i] = (run[i] + v * dt) % ((cx - .1) / 4); const X = x + Math.floor(i / nz) * cx + .05, Z = z - W / 2 + (i % nz + .5) * cz; for (let k = 0; k < 4; k++) ribs.setMatrixAt(i * 4 + k, M.makeTranslation(X + run[i] + k * (cx - .1) / 4, y + .001, Z)); cells.setColorAt(i, c.lerpColors(slow, fast, Math.min(1, Math.max(0, v - .9)))); }
    ribs.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true; } };
}
/** narrowing rollers after the matrix that pull the line to the middle */
export function aligner(b, { x0, x1, y, z, w0, w1 }) {
  const n = Math.round((x1 - x0) / .13), L = x1 - x0; b.box('plastic', L, .06, w0 - .1, (x0 + x1) / 2, y - .22, z); for (let i = 0; i < n; i++) { const X = x0 + (i + .5) * L / n; for (const s of [-1, 1]) b.cyl('steel', .045, w0 / 2 - .02, X, y - .048, z + s * w0 / 4, 'z', { t: 3 }); }
  for (const s of [-1, 1]) { b.box('frame', L, .34, .07, (x0 + x1) / 2, y - .15, z + s * (w0 / 2 + .06), { t: 1 }); b.bar('chute', .06, [x0, y + .12, z + s * w0 / 2], [x1, y + .12, z + s * w1 / 2], { t: 1 }); b.bar('yellow', .05, [x0, y + .22, z + s * w0 / 2], [x1, y + .22, z + s * w1 / 2]); for (const X of [x0 + .3, x1 - .3]) { b.box('leg', .1, y - .3, .1, X, (y - .3) / 2, z + s * (w0 / 2 + .06)); } }
}
/** six sided label reader */
export function scanTunnel(b, { x, y, z, w }) {
  const L = 1.7; for (const X of [x, x + L]) for (const s of [-1, 1]) b.box('white', .1, y + 1.9, .1, X, (y + 1.9) / 2, z + s * (w / 2 + .5)); for (const s of [-1, 1]) { b.box('white', L, .1, .1, x + L / 2, y + 1.9, z + s * (w / 2 + .5)); b.box('white', L, .1, .1, x + L / 2, y + .1, z + s * (w / 2 + .5)); b.box('plastic', .2, .5, .3, x + .5, y + .75, z + s * (w / 2 + .42), { t: 10 }); b.box('plastic', .2, .5, .3, x + 1.2, y + .75, z + s * (w / 2 + .42), { t: 10 }); b.box('red', .02, .3, .04, x + .85, y + .75, z + s * (w / 2 + .3), { t: 9 }); }
  for (const X of [x, x + L]) b.box('white', .1, .1, w + 1, X, y + 1.9, z); b.box('plastic', .5, .24, .36, x + .5, y + 1.72, z, { t: 11 }); b.box('plastic', .3, .24, .7, x + 1.2, y + 1.72, z, { t: 11 }); b.box('glow', .05, .03, w, x + .86, y + 1.72, z, { t: 10, noShade: 1 }); b.box('screen', .02, .3, .42, x + L + .06, y + 1.5, z + w / 2 + .4, { t: 9 });
}
