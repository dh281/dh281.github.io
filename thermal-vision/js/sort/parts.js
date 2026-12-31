// Building blocks for large machines. Thousands of parts become a few fast batches.
// Every part has a normal look and a thermal look. Reusable: needs only three.js.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/roundedbox';
// colour, roughness, metal, glow
export const PAL = {
  galv: ['#b4bcc1', .38, .8], steel: ['#c9ced1', .26, .95], frame: ['#3c6b8c', .42, .15], navy: ['#24425a', .45, .15], leg: ['#7d8a93', .5, .45], rubber: ['#1d1f22', .78, 0], plastic: ['#2b3035', .5, 0], white: ['#e9ebea', .42, 0], cab: ['#d5d7d4', .45, .05], yellow: ['#efb41c', .42, 0], orange: ['#e06a1f', .42, 0], red: ['#c4261c', .4, 0], green: ['#2f9e5b', .45, 0],
  chute: ['#d2d8db', .24, .75], deck: ['#8f989d', .55, .6], motor: ['#2a5f7d', .4, .25], copper: ['#cf8a55', .3, .95], wood: ['#b18a5b', .85, 0], board: ['#bd9264', .88, 0], wall: ['#d9dddf', .75, 0], low: ['#7e8b94', .7, 0], door: ['#eef0ef', .55, 0], asphalt: ['#4c5053', .95, 0], trailer: ['#f2f4f4', .4, .05], glow: ['#fff8ea', .5, 0, 2.6], lens: ['#4a1a66', .08, .4], glass: ['#bcd3db', .05, 0], screen: ['#2f8fd0', .3, 0, 1.2], blue: ['#2b62a3', .45, 0],
};
const EV = `#ifdef USE_INSTANCING
varying vec3 bP,bH,bN,bX,bY,bZ,bW;
#endif
`, EF = `varying vec3 bP,bH,bN,bX,bY,bZ,bW;
float eh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float en(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(eh(i),eh(i+vec3(1,0,0)),f.x),mix(eh(i+vec3(0,1,0)),eh(i+vec3(1,1,0)),f.x),f.y),mix(mix(eh(i+vec3(0,0,1)),eh(i+vec3(1,0,1)),f.x),mix(eh(i+vec3(0,1,1)),eh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/** adds a soft bevel to every box edge and a little wear, without extra geometry */
export function detail(m, bevel = .014) {
  m.onBeforeCompile = s => {
    s.vertexShader = EV + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 bs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));bP=position*bs;bH=bs*.5;bN=normal;mat3 br=normalMatrix*mat3(instanceMatrix[0].xyz/bs.x,instanceMatrix[1].xyz/bs.y,instanceMatrix[2].xyz/bs.z);bX=br[0];bY=br[1];bZ=br[2];bW=(instanceMatrix*vec4(position,1.)).xyz;
#endif`);
    s.fragmentShader = EF + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float ew=en(bW*vec3(3.1,2.3,7.));roughnessFactor=clamp(roughnessFactor+(ew-.5)*.2,.05,1.);diffuseColor.rgb*=.92+.14*ew;diffuseColor.rgb*=mix(.8,1.,smoothstep(0.,.5,bW.y));`)
      .replace('#include <normal_fragment_maps>', bevel ? `#include <normal_fragment_maps>
{vec3 bb=min(vec3(${bevel}),bH*.45);vec3 an=abs(bN);vec3 e=smoothstep(bH-bb,bH,abs(bP))*sign(bP)*(1.-an);float px=length(fwidth(bP));e*=clamp(${bevel}/(px+1e-5)-.4,0.,1.);vec3 ln=normalize(bN+e*.85);normal=normalize(bX*ln.x+bY*ln.y+bZ*ln.z);}` : '#include <normal_fragment_maps>');
  };
  m.customProgramCacheKey = () => 'part' + bevel; return m;
}
const mats = {};
export const look = (name, bevel = .014) => mats[name + bevel] ||= (() => { const [c, r, m, e = 0] = PAL[name], M = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); if (e) { M.emissive = new T.Color(c); M.emissiveIntensity = e; } return detail(M, bevel); })();
export class Builder {
  /** heat(base) returns the thermal material for a part that is `base` degrees above the room */
  constructor(scene, heat) { this.scene = scene; this.heat = heat; this.sets = {}; this.parts = []; this.M = new T.Matrix4(); this.belts = []; }
  at(x, y, z, ry, fn, rz = 0) { const old = this.M.clone(); this.M.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, rz)), new T.Vector3(1, 1, 1))); fn(); this.M.copy(old); return this; }
  put(kind, mat, sx, sy, sz, x, y, z, o = {}) { const k = [kind, mat, o.t || 0, o.noShade ? 1 : 0].join('|'); (this.sets[k] ||= []).push([new T.Matrix4().multiplyMatrices(this.M, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(sx, sy, sz))), o.c]); return this; }
  box(mat, w, h, d, x, y, z, o) { return this.put('box', mat, w, h, d, x, y, z, o); }
  /** cylinder along x, y or z */
  cyl(mat, r, l, x, y, z, axis = 'y', o = {}) { return this.put('cyl', mat, r * 2, l, r * 2, x, y, z, { ...o, rx: axis === 'z' ? Math.PI / 2 : o.rx || 0, rz: axis === 'x' ? Math.PI / 2 : o.rz || 0 }); }
  /** a bar between two points */
  bar(mat, w, a, b, o = {}) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), k = ['box', mat, o.t || 0, o.noShade ? 1 : 0].join('|'); (this.sets[k] ||= []).push([new T.Matrix4().multiplyMatrices(this.M, new T.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new T.Vector3(w, d.length(), w))), o.c]); return this; }
  mesh(m, t = 0) { m.userData.v = m.material; m.userData.t = this.heat(t); this.parts.push(m); return m; }
  add(geo, material, x, y, z, t = 0, shade = true) { const m = new T.Mesh(geo, material); m.position.set(x, y, z); m.applyMatrix4(this.M); m.castShadow = shade; m.receiveShadow = true; this.scene.add(m); return this.mesh(m, t); }
  /** a batch whose parts move every frame */
  live(geo, material, n, t = 0) { const m = new T.InstancedMesh(geo, material, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.scene.add(m); return this.mesh(m, t); }
  /** a moving belt surface: length along x, width along z */
  belt(l, w, x, y, z, speed, o = {}) { const g = new T.PlaneGeometry(l, w); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * l / 4); const tex = beltPicture().clone(); tex.needsUpdate = true; const m = this.add(g, new T.MeshStandardMaterial({ map: tex, roughness: .72 }), 0, 0, 0, o.t ?? 4, false); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.applyMatrix4(new T.Matrix4().multiplyMatrices(this.M, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, o.rz || 0)), new T.Vector3(1, 1, 1)))); this.belts.push([tex, speed / 4]); return m; }
  run(dt) { for (const [t, v] of this.belts) t.offset.x = (t.offset.x - v * dt) % 1; }
  done() { const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(.5, .5, 1, 22), c = new T.Color(); for (const k in this.sets) { const [kind, mat, t, ns] = k.split('|'), zones = {}; for (const q of this.sets[k]) (zones[Math.floor(q[0].elements[12] / 13)] ||= []).push(q); for (const L of Object.values(zones)) { const m = new T.InstancedMesh(kind === 'box' ? box : cyl, look(mat, kind === 'box' ? .014 : 0), L.length); L.forEach(([M, col], i) => { m.setMatrixAt(i, M); if (L.some(q => q[1])) m.setColorAt(i, c.set(col || '#ffffff')); }); m.castShadow = ns !== '1' && mat !== 'glow'; m.receiveShadow = true; m.computeBoundingSphere(); this.scene.add(m); this.mesh(m, +t); } } this.sets = {}; }
}
let bp = null;
export function canvas(w, h, f) { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d'), w, h); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
export function beltPicture() { return bp ||= canvas(1024, 256, (g, w, h) => { g.fillStyle = '#2e3134'; g.fillRect(0, 0, w, h); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.5)'); q.addColorStop(.1, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(200,205,210,.10)'); q.addColorStop(.9, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < .5 ? '225,225,220' : '0,0,0'},${r() * .08})`; g.fillRect(r() * w, r() * h, 20 + r() * 160, 1 + r() * 2); } for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 2, h); }
  for (let y = 4; y < h; y += 10) { g.fillStyle = '#7c8388'; g.fillRect(506, y, 14, 5); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(511, 0, 3, h); g.fillStyle = 'rgba(240,240,235,.28)'; g.fillRect(200, 0, 9, h); g.fillRect(780, 0, 9, h); }); }
export const rounded = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, r);
