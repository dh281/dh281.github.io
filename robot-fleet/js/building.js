// What is painted and written in the hall: floor codes, squares, walkway, signs. And the fork truck behind the docks.
// The hall itself is a finished model with stored light: kit/assets/scene-fleet.js, made in the shared 3D kit.
import * as T from 'three';
import * as K from 'app/kit';
import { W, H, CELL as U, WALK_X, WALK_Y, PLACES, PARKS, WRAPPER, ARMS, cx, cy, isFloor } from 'app/engine';
import { codeBits } from 'app/nav';

const X = x => (x - (W - 1) / 2) * U, Z = y => (y - (H - 1) / 2) * U; // squares to metres
const NAVY = '#22345a', RED = '#b3402b', YEL = '#e3a915', BONE = '#ece8df';
const face = (x, s, w = 700) => x.font = `${w} ${s}px "DIN Alternate",Bahnschrift,"Avenir Next",Arial,sans-serif`;

function paint(hall, aniso) { // everything on the floor that is not concrete. It takes its light from the stored light of the floor
  const S = 100, c = document.createElement('canvas'), x0 = X(-.5), z0 = Z(-.5), w = W * U, h = (H + .3) * U; c.width = w * S; c.height = h * S; const g = c.getContext('2d'), sq = (q, col, m, lw) => { g.strokeStyle = col; g.lineWidth = lw * S; const a = (cx(q) + m) * U * S, b = (cy(q) + m) * U * S, s = (1 - 2 * m) * U * S; g.strokeRect(a, b, s, s); };
  for (const q of PLACES) if (q.y < 12) sq(q.cell, q.type === 'buffer' ? BONE : YEL, .035, .05); for (const q of PARKS) sq(q, '#2b9a68', .05, .06); sq(WRAPPER, '#2f7fd6', .035, .07);
  g.fillStyle = BONE; for (let y = 0; y < (WALK_Y + 1) * 3; y++) if (y % 2 === 0) g.fillRect((WALK_X + .1) * U * S, y * U * S / 3, .8 * U * S, U * S / 3 * .92);
  const y1 = 11.36 * U * S, y2 = 11.5 * U * S - 8; g.save(); g.beginPath(); g.rect(0, y1, c.width, y2 - y1); g.clip(); g.fillStyle = YEL; g.fillRect(0, y1, c.width, y2 - y1); g.fillStyle = '#17191c'; for (let x = -40; x < c.width; x += 44) { g.beginPath(); g.moveTo(x, y2); g.lineTo(x + 22, y2); g.lineTo(x + 44, y1); g.lineTo(x + 22, y1); g.fill(); } g.restore();
  // worn by wheels
  g.globalCompositeOperation = 'destination-out'; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(0,0,0,${.12 + r() * .4})`; g.fillRect(r() * c.width, r() * c.height, 2 + r() * 26, 1 + r() * 3); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso;
  const D = new Uint8Array(W * 6 * H * 6 * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; if (isFloor(q) || PLACES.some(p => p.cell === q) || PARKS.includes(q) || q === WRAPPER) codeBits(x, y).forEach((b, i) => { const k = ((y * 6 + (i / 6 | 0)) * W * 6 + x * 6 + i % 6) * 4; D[k] = b * 255; D[k + 1] = 255; D[k + 3] = 255; }); }
  const d = new T.DataTexture(D, W * 6, H * 6); d.needsUpdate = true; const f = hall.floor.material.uniforms;
  const m = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uL: f.uL, uB: f.uB, uP: { value: t }, uD: { value: d } }, vertexShader: 'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `precision highp float;varying vec2 vU;varying vec3 vP;uniform sampler2D uL,uP,uD;uniform vec4 uB;
void main(){vec3 l=texture2D(uL,vec2((vP.x-uB.x)/(uB.y-uB.x),(uB.w-vP.z)/(uB.w-uB.z))).rgb;l=l*l*4.;vec4 p=texture2D(uP,vU);vec3 c=p.rgb;float a=p.a*.86;
vec2 g=vec2(vP.x,vP.z)/${U.toFixed(2)}+vec2(${(W / 2).toFixed(1)},${(H / 2).toFixed(1)}),q=floor(g),k=fract(g)-.5;float fw=max(fwidth(g.x),fwidth(g.y));
if(q.y<12.){vec2 e=.5-abs(k);float n=min(e.x,e.y),b=(1.-smoothstep(.003,.003+fw,n))*min(1.,.006/fw)*.34;c=mix(c,vec3(.85),b*(1.-a));a=max(a,b);}
if(q.x>=0.&&q.x<${W}.&&q.y>=0.&&q.y<${H}.&&texelFetch(uD,ivec2(q)*6,0).g>.5){vec2 v=k/.185*8.+4.;float o=max(abs(v.x-4.),abs(v.y-4.)),z=fw/.185*8.,m=1.-smoothstep(4.-z*.5,4.+z*.5,o);
ivec2 i=ivec2(floor(v))-1;float s=(i.x>=0&&i.x<6&&i.y>=0&&i.y<6)?texelFetch(uD,ivec2(q)*6+i,0).r:0.;s=mix(s,o<3.?.55:0.,smoothstep(.45,1.3,z));c=mix(c,mix(vec3(.86),vec3(.02),s),m);a=max(a,m*.97);}
gl_FragColor=vec4(c*l,a);}` })); m.position.set(x0 + w / 2, 0.0045, z0 + h / 2); m.renderOrder = 1; return m;
}
const board = (bg, a, b, ink = '#fff') => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = ink; x.textBaseline = 'middle'; face(x, h * .66); x.fillText(a, h * .3, h * .54); if (b) { face(x, h * .36, 600); x.textAlign = 'right'; x.fillText(b, w - h * .32, h * .55); } };
const danger = (x, w, h) => { x.fillStyle = '#f2bd1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#17191c'; x.fillRect(0, h * .62, w, h * .38); x.beginPath(); x.moveTo(w / 2, h * .07); x.lineTo(w * .78, h * .55); x.lineTo(w * .22, h * .55); x.closePath(); x.fill(); x.fillStyle = '#f2bd1d'; face(x, h * .34, 800); x.textAlign = 'center'; x.fillText('!', w / 2, h * .515); x.fillStyle = '#fff'; face(x, h * .115); x.fillText('ROBOT AREA', w / 2, h * .79, w * .9); face(x, h * .08, 500); x.fillText('Starts without warning', w / 2, h * .91, w * .92); };

function signs(G) {
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; G.add(o); return o; }, back = new T.MeshStandardMaterial({ color: '#2b3036', roughness: .5 });
  const both = (w, h, f, x, y, z) => { put(new T.Mesh(new T.BoxGeometry(w + .04, h + .04, .03), back), x, y, z).castShadow = true; put(K.sticker(w, h, f, { px: 500 }), x, y, z + .018); put(K.sticker(w, h, f, { px: 500 }), x, y, z - .018, Math.PI); };
  const FZ = Z(11.5); ARMS.forEach((a, i) => { const un = a.type === 'unload', x = X(a.x); both(1.3, .30, board(un ? '#1d5a9e' : RED, un ? 'Unload ' + (i + 1) : 'Stack ' + (i - 1), 'R' + (i + 1)), x, 1.78, FZ); });
  for (const [t, xs] of [['Goods in', [2, 4, 6, 8]], ['Goods out', [19, 21, 23, 25]]]) xs.forEach((x, i) => put(K.sticker(1.5, .17, board(NAVY, t, String(i + 1)), { px: 600 }), X(x), 2.262, -15.95 + .752));
  put(K.sticker(8.6, .86, board(RED, 'Pallet robots', 'Cross only at the walkway'), { px: 140 }), 1.0, 6.0, -19.84);
  for (let i = 0; i < 6; i++) put(K.sticker(.62, .62, (x, w, h) => { x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, w, h); x.fillStyle = NAVY; face(x, h * .8); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, w / 2, h * .54); }, { px: 260 }), -15 + i * 6, 4.75, -19.83);
  for (const [x, z, r] of [[X(5.4), FZ + .04, 0], [X(18.6), FZ + .04, 0], [X(9.9), 11.14, 0], [X(18), 11.14, 0], [X(WALK_X) - 1.5, FZ + .04, 0]]) { put(K.sticker(.33, .44, danger), x, .92, z, r); }
  const p = K.sticker(1.05, .17, (x, w, h) => { x.fillStyle = NAVY; face(x, h * .95); x.textBaseline = 'middle'; x.fillText('Packing', 0, h * .55); }, { px: 600 }); put(p, X(14) - .95, 2.36, Z(14) + .756); put(K.sticker(.9, .16, (x, w, h) => { x.fillStyle = NAVY; face(x, h * .95); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Wrapper', w / 2, h * .55); }, { px: 600 }), X(cx(WRAPPER)) + .7, 2.935, Z(cy(WRAPPER)) + .214);
}
/** the fork truck drives up and down behind the docks and turns at each end */
function drive(o, t) { const L = 34, V = 1.9, R = 5, P = 2 * (L / V + R), s = t % P, A = L / V, e = u => u * u * (3 - 2 * u); let x, r; if (s < A) [x, r] = [17 - s * V, 0]; else if (s < A + R) [x, r] = [-17, e((s - A) / R)]; else if (s < 2 * A + R) [x, r] = [-17 + (s - A - R) * V, 1]; else [x, r] = [17, 1 + e((s - 2 * A - R) / R)]; o.position.set(x, 0, -18.15); o.rotation.y = r * Math.PI; }
export { paint, signs, drive, board, face };
