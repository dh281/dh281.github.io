// Straight belts, long transition belts that climb, and the extendable belts that reach into a trailer.
// Reusable: beltLine(builder, options), transition(builder, options), extendable(builder, options)
const legs = (b, x, z, h, w) => { for (const s of [-1, 1]) { b.box('leg', .1, h, .1, x, h / 2, z + s * w); b.box('leg', .26, .025, .26, x, .013, z + s * w); for (const q of [-1, 1]) b.cyl('steel', .018, .05, x + q * .09, .04, z + s * w); } b.box('leg', .07, .07, w * 2, x, h * .3, z); if (h > 1.6) { b.bar('leg', .045, [x, h * .32, z - w], [x, h * .92, z + w]); b.box('leg', .07, .07, w * 2, x, h * .92, z); } };
/** one flight from (x0, y0) to (x1, y1) at z, w wide, speed in metres per second */
export function beltLine(b, { x0, x1, y0, y1 = y0, z = 0, w = 1, speed = 1, legEvery = 3, guards = true, color = 'frame', motor = false, heat = 4 }) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx), W = w / 2 + .06;
  b.at((x0 + x1) / 2, (y0 + y1) / 2, z, 0, () => {
    b.belt(L - .06, w, 0, 0, 0, speed, { t: heat }); b.box('deck', L - .2, .03, w, 0, -.05, 0, { t: 3 }); b.box('rubber', L - .2, .02, w - .1, 0, -.3, 0, { t: 3 });
    for (const s of [-1, 1]) { b.box(color, L, .3, .06, 0, -.14, s * W, { t: 1 }); b.box('galv', L, .035, .1, 0, .025, s * W, { t: 1 }); for (let x = -L / 2 + .5; x < L / 2; x += 1) b.box('navy', .07, .26, .02, x, -.14, s * (W + .04)); if (guards) { b.box('galv', L, .16, .025, 0, .2, s * (W + .02), { t: 1 }); for (let x = -L / 2 + .4; x < L / 2; x += 1.2) b.box('leg', .04, .3, .04, x, .14, s * (W + .055)); } }
    for (const e of [-1, 1]) b.cyl('steel', .1, w, e * (L / 2 - .1), -.11, 0, 'z', { t: 5 }); for (let x = -L / 2 + .7; x < L / 2 - .4; x += .9) b.cyl('steel', .035, w + .06, x, -.33, 0, 'z', { t: 2 });
  }, a);
  for (let x = x0 + .5; x < x1 - .1; x += legEvery) legs(b, x, z, y0 + dy * (x - x0) / dx - .3, W);
  if (motor) driveMotor(b, x1 - .35, y1 - .42, z + W + .06);
}
/** gear motor hanging at the side of a belt */
export function driveMotor(b, x, y, z) {
  b.box('navy', .4, .44, .28, x, y, z + .14, { t: 12 }); b.box('navy', .3, .34, .1, x, y, z + .32, { t: 13 }); b.cyl('motor', .17, .5, x, y, z + .62, 'z', { t: 16 }); for (let i = 0; i < 11; i++) b.cyl('motor', .188, .014, x, y, z + .42 + i * .04, 'z', { t: 15 }); b.cyl('plastic', .165, .1, x, y, z + .92, 'z', { t: 10 }); b.box('plastic', .18, .1, .2, x, y + .2, z + .6, { t: 10 }); b.cyl('rubber', .018, .7, x + .1, y - .3, z + .62, 'y', { t: 8 }); b.box('leg', .5, .04, .5, x, y - .24, z + .3, { t: 4 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.cyl('steel', .02, .03, x + s * .15, y + q * .17, z + .29, 'z', { t: 10 });
}
/** long transition: flat, climb, flat. Carries the whole pile up to the singulator */
export function transition(b, { x0, xa, xb, x1, y0, y1, z, w, speed }) {
  beltLine(b, { x0, x1: xa, y0, z, w, speed }); beltLine(b, { x0: xa + .04, x1: xb, y0, y1, z, w, speed }); beltLine(b, { x0: xb + .04, x1, y0: y1, z, w, speed, motor: true });
  for (const x of [xa, xb]) b.box('yellow', .06, .4, w + .5, x + .02, (x === xa ? y0 : y1) - .2, z);
  // emergency pull cord and stop buttons
  for (const s of [1]) { const Z = z + s * (w / 2 + .17); b.bar('red', .014, [x0, y0 + .42, Z], [xa, y0 + .42, Z]); b.bar('red', .014, [xa, y0 + .42, Z], [xb, y1 + .42, Z]); b.bar('red', .014, [xb, y1 + .42, Z], [x1, y1 + .42, Z]); for (const x of [x0 + 1, xa, xb, x1 - 1]) { const y = x <= xa ? y0 : y1; b.box('yellow', .14, .2, .12, x, y + .42, Z); b.cyl('red', .045, .05, x, y + .44, Z + .08, 'z'); } }
}
/** telescopic belt: three sections that slide into each other, with lights at the tip */
export function extendable(b, { x0, x1, y, z, speed }) {
  const L = x1 - x0, w = .8; b.box('yellow', L * .5, .5, 1.24, x1 - L * .25, y - .42, z); b.box('navy', L * .5, .1, 1.3, x1 - L * .25, y - .72, z); b.box('orange', L * .42, .34, 1.06, x1 - L * .6, y - .36, z); b.box('orange', L * .35, .22, .94, x0 + L * .2, y - .28, z);
  b.belt(L, w, (x0 + x1) / 2, y, z, speed); for (const s of [-1, 1]) { b.box('galv', L, .06, .06, (x0 + x1) / 2, y - .01, z + s * (w / 2 + .05)); b.box('leg', .5, y - .7, .16, x1 - .6, (y - .7) / 2, z + s * .5); b.cyl('rubber', .13, .1, x1 - L * .45, .13, z + s * .55, 'z'); b.box('leg', .1, y - .7, .1, x1 - L * .45, (y - .5) / 2, z + s * .5); }
  b.box('plastic', .1, .3, 1.02, x0 + .1, y - .22, z); for (const s of [-1, 1]) b.cyl('glow', .06, .04, x0 + .04, y - .2, z + s * .42, 'x', { t: 20 }); for (let i = 0; i < 8; i++) b.box(i % 2 ? 'plastic' : 'yellow', .14, .5, .01, x1 - .1 - i * .14, y - .42, z + .63);
}
