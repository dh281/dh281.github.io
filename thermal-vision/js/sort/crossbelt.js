// Loop crossbelt sorter: a train of carriers on an oval track, each with its own small belt across the travel direction.
// Reusable: const s = crossbelt(builder, {...}); s.cars[i].p = parcel; s.update(dt, spin)
import * as T from 'three';
import { rounded, detail } from './parts.js';
export function crossbelt(b, { L = 17, R = 5, y = 2.6, pitch = .9 } = {}) {
  const len = 4 * L + 2 * Math.PI * R, N = Math.floor(len / pitch), P = len / N, H = Math.PI * R;
  /** position on the loop, metres from the north west corner: [x, z, heading] */
  const path = s => { s = ((s % len) + len) % len; if (s < 2 * L) return [-L + s, -R, 0]; s -= 2 * L; if (s < H) return [L + R * Math.sin(s / R), -R * Math.cos(s / R), s / R]; s -= H; if (s < 2 * L) return [L - s, R, Math.PI]; s -= 2 * L; return [-L - R * Math.sin(s / R), R * Math.cos(s / R), Math.PI + s / R]; };
  // track: rails, side covers, drive under the carriers
  const seg = (s0, s1) => { const [xa, za] = path(s0), [xb, zb, h] = path((s0 + s1) / 2), d = s1 - s0; b.at(xb, y, zb, -h, () => {
    for (const q of [-1, 1]) { b.box('steel', d + .05, .07, .07, 0, -.33, q * .4, { t: 4 }); b.box('navy', d + .08, .4, .05, 0, -.28, q * .74, { t: 2 }); b.box('frame', d + .08, .05, .16, 0, -.07, q * .73, { t: 2 }); b.box('yellow', d + .08, .012, .05, 0, -.04, q * .74, { t: 2 }); } b.box('deck', d + .05, .04, 1.4, 0, -.46, 0, { t: 2 }); b.box('copper', d * .9, .05, .1, 0, -.39, 0, { t: 9 }); }); };
  for (let i = 0; i < 17; i++) { seg(i * 2 * L / 17, (i + 1) * 2 * L / 17); seg(2 * L + H + i * 2 * L / 17, 2 * L + H + (i + 1) * 2 * L / 17); } for (let i = 0; i < 26; i++) { seg(2 * L + i * H / 26, 2 * L + (i + 1) * H / 26); seg(4 * L + H + i * H / 26, 4 * L + H + (i + 1) * H / 26); }
  for (let s = 0; s < len; s += 2.83) { const [x, z, h] = path(s); b.at(x, 0, z, -h, () => { for (const q of [-1, 1]) { b.box('leg', .12, y - .48, .12, 0, (y - .48) / 2, q * .62); b.box('leg', .3, .025, .3, 0, .013, q * .62); } b.box('leg', .1, .12, 1.36, 0, y - .54, 0); b.bar('leg', .05, [0, .5, -.62], [0, y - .7, .62]); b.box('leg', .06, .06, 1.2, 0, .45, 0); }); }
  // carriers
  const body = b.live(rounded(P * .84, .13, 1.12, .035), new T.MeshStandardMaterial({ color: '#c6ccd0', roughness: .35, metalness: .7 }), N, 3), top = b.live(rounded(P * .74, .05, 1.04, .02), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .7 }), N, 5), link = b.live(new T.BoxGeometry(P * .3, .04, .9), new T.MeshStandardMaterial({ color: '#15171a', roughness: .9 }), N, 3), ends = b.live(rounded(P * .84, .12, .07, .025), new T.MeshStandardMaterial({ color: '#e8a81c', roughness: .45 }), N * 2, 3), rib = b.live(new T.BoxGeometry(P * .68, .008, .025), new T.MeshStandardMaterial({ color: '#71797e', roughness: .75 }), N * 5, 5);
  const wheel = b.live(new T.CylinderGeometry(.075, .075, .05, 18).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#4a5157', roughness: .4, metalness: .4 }), N * 2, 7);
  const cars = Array.from({ length: N }, (_, i) => ({ n: i, s: i * P, p: null, spin: 0, on: 0, held: false })), O = new T.Object3D(), Q = new T.Object3D(); O.rotation.order = 'YXZ'; const c = new T.Color();
  const local = (m, i, x, yy, z) => { Q.position.set(x, yy, z); Q.updateMatrix(); Q.matrix.premultiply(O.matrix); m.setMatrixAt(i, Q.matrix); };
  return { path, len, cars, pitch: P, N, L, R, y, update() {
    for (const k of cars) { const [x, z, h] = path(k.s); O.position.set(x, y, z); O.rotation.set(0, -h, 0); O.updateMatrix(); local(body, k.n, 0, -.11, 0); local(top, k.n, 0, -.025, 0); local(link, k.n, P / 2, -.1, 0); for (const q of [0, 1]) { local(ends, k.n * 2 + q, 0, -.07, q ? .57 : -.57); local(wheel, k.n * 2 + q, -P * .3, -.24, q ? .4 : -.4); }
      for (let i = 0; i < 5; i++) local(rib, k.n * 5 + i, 0, .002, (((i * .2 + k.spin) % 1) + 1) % 1 - .5); top.setColorAt(k.n, c.set(k.on ? '#1f8f80' : '#33383c')); }
    for (const m of [body, top, link, ends, rib, wheel]) m.instanceMatrix.needsUpdate = true; top.instanceColor.needsUpdate = true; } };
}
/** slide from the sorter into a box. s = side of travel, box = 'gaylord' or 'bag' */
export function chute(b, { x, z0, side, y, w = 1.5, len = 2.6, drop = 1.35 }) {
  const a = Math.atan2(drop, len), sl = Math.hypot(drop, len), zc = z0 + side * len / 2, yc = y - drop / 2; b.box('chute', w, .03, sl, x, yc, zc, { rx: side * a, t: 1 }); for (const s of [-1, 1]) { b.box('chute', .03, .3, sl, x + s * w / 2, yc + .14, zc, { rx: side * a, t: 1 }); b.box('blue', .05, .05, sl, x + s * w / 2, yc + .3, zc, { rx: side * a }); }
  for (const s of [-1, 1]) b.box('leg', .07, y - drop - .1, .07, x + s * w * .42, (y - drop - .1) / 2, z0 + side * (len - .25)); b.box('leg', w, .06, .06, x, y - drop - .12, z0 + side * (len - .25));
}
/** large carton box on a pallet, open on top */
export function gaylord(b, x, z, h = 1.05, w = 1.15, d = 1.05, tone = '#ffffff') {
  for (const s of [-1, 0, 1]) b.box('wood', w + .05, .03, .22, x, .135, z + s * .4, { t: -1 }); for (const s of [-1, 0, 1]) b.box('wood', .1, .09, d, x + s * .5, .07, z, { t: -1 }); for (const s of [-1, 1]) { b.box('board', .03, h, d, x + s * w / 2, .16 + h / 2, z, { t: 0, c: tone }); b.box('board', w, h, .03, x, .16 + h / 2, z + s * d / 2, { t: 0, c: tone }); } b.box('white', .34, .24, .01, x + .2, .16 + h * .7, z + d / 2 + .02);
}
