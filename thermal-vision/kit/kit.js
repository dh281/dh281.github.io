// Shared 3D kit, browser part. Unpacks the models, draws the hall with its stored light, mirrors the floor and adds the glow.
import * as T from 'three';
import { EffectComposer } from './EffectComposer.js';
import { RenderPass } from './RenderPass.js';
import { UnrealBloomPass } from './UnrealBloomPass.js';
import { OutputPass } from './OutputPass.js';
// colour, roughness, metal, glow
export const LOOK = {
  paint: ['#e6e3da', .36, 0], graphite: ['#2b3036', .5, .1], accent: ['#d8501f', .38, 0], steel: ['#c3c8cc', .28, 1], rubber: ['#1b1c1e', .72, 0], warn: ['#f2bd1d', .5, 0], boots: ['#29251f', .65, 0], trousers: ['#2a3648', .9, 0], jacket: ['#4b5c6c', .9, 0], vest: ['#ec6f1c', .8, 0], reflex: ['#dfe3df', .35, .2], gloves: ['#3d3f42', .85, 0], skin: ['#b98063', .55, 0], hair: ['#251f1b', .75, 0], helmet: ['#f1f1ee', .28, 0],
  dark: ['#1c1f23', .25, .1], screen: ['#2a86c9', .3, 0, 1.1], plate: ['#8d9499', .42, .85], copper: ['#d59667', .3, 1], glass: ['#cfe0e4', .08, 0, 0, .35], red: ['#c4201a', .4, 0], green: ['#2fbf57', .4, 0, 1.4], wood: ['#b48b5c', .85, 0], carton: ['#b88f62', .9, 0], tape: ['#cdb48a', .4, 0], rack: ['#2c5a87', .5, .1], beam: ['#dd7424', .5, .1], curtain: ['#b3341c', .28, 0, .07, .72], blue: ['#2c5d97', .42, 0], wall: ['#cdd3d6', .7, 0], low: ['#7d8992', .7, 0],
  truss: ['#ccd1d4', .6, .1], deck: ['#dadddd', .7, 0], duct: ['#c2c8cb', .35, .7], sprinkler: ['#a92e24', .5, 0], lampw: ['#fff6e6', .5, 0, 3.2], yellow: ['#eab022', .5, 0], floor: ['#a9adab', .3, 0],
};
const lin = c => new T.Color(c), raw = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
export const DIR = { url: 'kit/assets/' };
const got = {};
/** loads one asset file. In a packed page it is already there */
export function need(name) { return got[name] ||= new Promise((ok, no) => { const done = () => { const a = window.KIT?.[name]; a ? ok(a) : no(Error('missing ' + name)); }; if (window.KIT?.[name]) return done(); const s = document.createElement('script'); s.src = DIR.url + name + '.js'; s.onload = done; s.onerror = () => no(Error('could not load ' + name)); document.head.append(s); }); }

/* ---------- things that move: real materials, real shadows ---------- */
const NOISE = `float kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const CLOTH = new Set(['trousers', 'jacket', 'vest', 'gloves']), mc = {};
export function material(name, tint) {
  const k = name + (tint || ''); if (mc[k]) return mc[k]; const [c, r, m, e = 0, o = 1] = LOOK[name] || LOOK.paint;
  const M = new T.MeshPhysicalMaterial({ color: tint || c, roughness: r, metalness: m, transparent: o < 1, opacity: o, side: o < 1 ? 2 : 0, clearcoat: name === 'paint' || name === 'accent' || name === 'helmet' ? .35 : 0, clearcoatRoughness: .25 }); if (e) { M.emissive = lin(c); M.emissiveIntensity = e; }
  M.onBeforeCompile = s => {
    s.vertexShader = 'attribute float ao;varying float vAo;varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vO=position;');
    s.fragmentShader = 'varying float vAo;varying vec3 vO;\n' + NOISE + '\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat kd=kn(vO*9.)*.6+kn(vO*31.)*.4;roughnessFactor=clamp(roughnessFactor+(kd-.5)*${CLOTH.has(name) ? '.05' : '.14'},.05,1.);diffuseColor.rgb*=mix(1.,.9+.16*kd,.6)*mix(.62,1.,smoothstep(.15,.75,vAo));`)
      .replace('#include <normal_fragment_maps>', CLOTH.has(name) ? `#include <normal_fragment_maps>\n{vec3 q=vO*vec3(13.,7.,13.);float e=.09;float b=kn(q);vec3 g=vec3(kn(q+vec3(e,0,0))-b,kn(q+vec3(0,e,0))-b,kn(q+vec3(0,0,e))-b)/e;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.42);}` : '#include <normal_fragment_maps>')
      .replace('#include <aomap_fragment>', `float ambientOcclusion=vAo*vAo;reflectedLight.indirectDiffuse*=ambientOcclusion;reflectedLight.indirectSpecular*=mix(.25,1.,ambientOcclusion);reflectedLight.directDiffuse*=mix(.55,1.,vAo);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=ambientOcclusion;\n#endif`);
  };
  M.customProgramCacheKey = () => CLOTH.has(name) ? 'kit-cloth' : 'kit'; return mc[k] = M;
}
const models = {};
/** a model as a group of meshes. Geometry is shared between copies. tint = { accent: '#...' } */
export async function model(file, name, tint = {}) {
  const A = await need(file), B = A.buf ||= raw(A.bin), key = file + '/' + name;
  const parts = models[key] ||= A.meta[name].map(p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint16Array(B, p.o, p.v * 4), 4), 3, 0, true));
    // three needs real sizes for shadows and culling, so the positions are unpacked once
    const q = new Uint16Array(B, p.o, p.v * 4), P = new Float32Array(p.v * 3); for (let i = 0; i < p.v; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = q[i * 4 + k] / 65535 * p.sc[k] + p.lo[k]; g.setAttribute('position', new T.BufferAttribute(P, 3));
    const nb = p.o + p.v * 8, n = new T.InterleavedBuffer(new Int8Array(B, nb, p.v * 4), 4), sh = new Uint8Array(B, nb, p.v * 4), ao = new Uint8Array(p.v); for (let i = 0; i < p.v; i++) ao[i] = sh[i * 4 + 3]; g.setAttribute('normal', new T.InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('ao', new T.BufferAttribute(ao, 1, true));
    g.setIndex(new T.BufferAttribute(p.b ? new Uint32Array(B.slice(nb + p.v * 4, nb + p.v * 4 + p.i * 4)) : new Uint16Array(B, nb + p.v * 4, p.i), 1)); return [p.m, g]; });
  const G = new T.Group(); for (const [m, g] of parts) { const o = new T.Mesh(g, material(m, tint[m])); o.castShadow = (LOOK[m]?.[4] ?? 1) === 1; o.receiveShadow = true; G.add(o); } return G;
}
/** a robot whose parts follow the six matrices of fk() */
export async function robot(size, tint) {
  const f = 'robot' + size, root = new T.Group(), base = await model(f, `robot${size}_base`, tint); root.add(base); const parts = [];
  for (let i = 0; i < 6; i++) { const g = await model(f, `robot${size}_${i}`, tint); g.matrixAutoUpdate = false; root.add(g); parts.push(g); }
  return { root, parts, set(F) { F.forEach((m, i) => { parts[i].matrix.copy(m); parts[i].matrixWorldNeedsUpdate = true; }); } };
}
/** a soft hose between two moving points; a, b points, da, db directions with length */
export function hose(r, m = 'rubber', N = 28, K = 9) {
  const g = new T.BufferGeometry(), P = new Float32Array((N + 1) * K * 3), Q = new Float32Array(P.length), I = []; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K; I.push(a, b, a + K, b, b + K, a + K); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('ao', new T.BufferAttribute(new Uint8Array((N + 1) * K).fill(235), 1, true)); g.setIndex(I); const o = new T.Mesh(g, material(m)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const p = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(0, 0, 1), b = new T.Vector3();
  o.set = (A, dA, B, dB) => { n.set(.31, .12, .94); for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u, c = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u], d = [-3 * v * v, 3 * v * v - 6 * v * u, 6 * v * u - 3 * u * u, 3 * u * u]; const X = k => c[0] * A[k] + c[1] * (A[k] + dA[k]) + c[2] * (B[k] + dB[k]) + c[3] * B[k], D = k => d[0] * A[k] + d[1] * (A[k] + dA[k]) + d[2] * (B[k] + dB[k]) + d[3] * B[k]; p.set(X('x'), X('y'), X('z')); t.set(D('x'), D('y'), D('z')).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
    for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), j = (i * K + k) * 3; for (const [q, w] of [['x', 0], ['y', 1], ['z', 2]]) { Q[j + w] = n[q] * x + b[q] * y; P[j + w] = p[q] + Q[j + w] * r; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  return o;
}

/* ---------- the hall: light was calculated once in Blender and is stored in pictures ---------- */
const HAZE = 'vec3 haze(vec3 c,vec3 p){float d=distance(p,cameraPosition);return mix(c,uHaze,1.-exp(-d*uHazeD));}\nuniform vec3 uHaze;uniform float uHazeD;uniform vec4 uArc;\nvec3 arc(vec3 p,vec3 n){vec3 l=uArc.xyz-p;float d=dot(l,l);return vec3(.62,.8,1.)*uArc.w*max(dot(n,l)/sqrt(d),0.)/(d+.12);}\n';
const hazeFix = HAZE.split('\n'), FN = hazeFix[1] + '\n' + hazeFix[0] + '\n' + hazeFix[2] + '\n';
const VERT = 'uniform vec3 uLo,uSc;attribute vec2 lm;varying vec2 vL;varying vec3 vP,vN;void main(){vec3 p=position*uSc+uLo;vL=lm;vP=p;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
const FRAG = `precision highp float;varying vec2 vL;varying vec3 vP,vN;uniform sampler2D uL;uniform samplerCube uE;uniform float uEnv;uniform vec3 uC;uniform vec4 uM;` + NOISE + FN + `
void main(){vec3 l=texture2D(uL,vL).rgb;l=l*l*4.;vec3 n=normalize(vN),v=normalize(cameraPosition-vP);float nv=dot(n,v);if(nv<0.){n=-n;nv=-nv;}
float k=kn(vP*2.3)*.5+kn(vP*11.)*.3+kn(vP*37.)*.2;vec3 a=uC*(.965+.07*k);vec3 L=l+arc(vP,n);
vec3 c=a*L*(1.-.55*uM.y);float r=clamp(uM.x+(k-.5)*.12,.06,1.);
vec3 e=textureLod(uE,reflect(-v,n)*vec3(-1.,1.,1.),r*6.5).rgb*uEnv;vec3 f0=mix(vec3(.04),a,uM.y);vec3 F=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);float oc=clamp(dot(L,vec3(.4))*1.4,.12,1.);c+=e*F*oc;
c+=uC*uM.z;gl_FragColor=vec4(haze(c,vP),uM.w);}`;
const FLOOR = `precision highp float;varying vec3 vP;varying vec4 vS;uniform sampler2D uL,uR;uniform vec4 uB;uniform float uMir;uniform vec4 uLine[8];uniform vec3 uLC[8];` + NOISE + FN + `
void main(){vec2 u=vec2((vP.x-uB.x)/(uB.y-uB.x),(uB.w-vP.z)/(uB.w-uB.z));vec3 l=texture2D(uL,u).rgb;l=l*l*4.;
float k=kn(vP*vec3(.45))*.34+kn(vP*2.1)*.2+kn(vP*13.)*.2+kn(vP*70.)*.26;vec3 a=vec3(.30,.315,.32)*(.84+.32*k);
vec2 j=abs(fract(vP.xz/vec2(6.,6.)+.5)-.5)*6.;a*=mix(.62,1.,smoothstep(.004,.012,min(j.x,j.y)));
float w=smoothstep(.62,.80,kn(vP*vec3(1.3,1.,4.)+7.))*.05;a*=1.-w;float pt=0.;
for(int i=0;i<8;i++){vec4 b=uLine[i];vec2 d=abs(vP.xz-b.xy)-b.zw;float m=1.-smoothstep(-.004,.004,max(d.x,d.y));m*=.82+.18*step(.25,kn(vP*24.));a=mix(a,uLC[i],m);pt=max(pt,m);}
vec3 v=normalize(cameraPosition-vP);float nv=max(v.y,0.);vec2 s=vS.xy/vS.w;float rr=.55+k*.9;
vec2 o=vec2((kn(vP*9.)-.5)*.006,(kn(vP*9.+31.)-.5)*.010);vec3 r=vec3(0.);
for(int i=0;i<5;i++){float t=float(i)-2.;r+=textureLod(uR,s+o+vec2(t*.0016,t*.006)*rr,1.6+rr*1.3).rgb;}r/=5.;
float F=.09+.75*pow(1.-nv,2.5);F*=mix(1.15,.7,k)*(1.-.3*pt);vec3 c=a*(l+arc(vP,vec3(0.,1.,0.)))*(1.-F*.6)+r*F*uMir;gl_FragColor=vec4(haze(c,vP),1.);}`;
const picture = b => new Promise(ok => { const i = new Image(), t = new T.Texture(i); t.generateMipmaps = false; t.minFilter = T.LinearFilter; i.onload = () => { t.needsUpdate = true; ok(t); }; i.src = 'data:image/jpeg;base64,' + b; });
/** the hall around the cell. lines = [[x, z, half width, half length, colour], ...] painted on the floor */
export async function hall(r, name, { lines = [], eye = [.7, 1.6, .6] } = {}) {
  const A = await need(name), B = raw(A.bin), root = new T.Group(), sets = Object.keys(A.maps).filter(k => k !== 'floor'), [Lg, ...Ls] = await Promise.all([A.maps.floor, ...sets.map(k => A.maps[k])].map(picture)); A.bin = '';
  const S = { uHaze: { value: lin('#c9d4db').multiplyScalar(.9) }, uHazeD: { value: .0055 }, uArc: { value: new T.Vector4() }, uE: { value: null }, uEnv: { value: 0 } };
  for (const [k, tex] of sets.map((k, i) => [k, Ls[i]])) { const M = A.meta[k], lo = new T.Vector3(...M.lo), sc = new T.Vector3(...M.sc); for (const p of M.L) { const g = new T.BufferGeometry(), [c, ro, me, em = 0, op = 1] = LOOK[p.m] || LOOK.paint;
    g.setAttribute('position', new T.BufferAttribute(new Uint16Array(B, p.o, p.v * 3), 3, true)); g.setAttribute('lm', new T.BufferAttribute(new Uint16Array(B, p.u, p.v * 2), 2, true)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(B, p.n, p.v * 4), 4), 3, 0, true)); g.setIndex(new T.BufferAttribute(p.b ? new Uint32Array(B.slice(p.x, p.x + p.i * 4)) : new Uint16Array(B, p.x, p.i), 1));
    const o = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: op < 1, side: op < 1 || k !== 'near' ? T.DoubleSide : T.FrontSide, uniforms: { ...S, uL: { value: tex }, uLo: { value: lo }, uSc: { value: sc }, uC: { value: lin(c) }, uM: { value: new T.Vector4(ro, me, em, op) } } })); o.frustumCulled = false; root.add(o); } }
  // floor with mirror
  const [X0, X1, Z0, Z1] = A.meta.floor, rt = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0 }), mc = new T.PerspectiveCamera(), TM = new T.Matrix4(), L = [...lines], pad = [0, 0, -1, -1, '#000']; while (L.length < 8) L.push(pad);
  const fm = new T.ShaderMaterial({ vertexShader: 'uniform mat4 uT;varying vec3 vP;varying vec4 vS;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vS=uT*vec4(vP,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: FLOOR, uniforms: { ...S, uL: { value: Lg }, uR: { value: rt.texture }, uB: { value: new T.Vector4(X0, X1, Z0, Z1) }, uT: { value: TM }, uMir: { value: 0 }, uLine: { value: L.map(l => new T.Vector4(l[0], l[1], l[2], l[3])) }, uLC: { value: L.map(l => lin(l[4])) } } });
  const fg = new T.PlaneGeometry(X1 - X0, Z1 - Z0); fg.rotateX(-Math.PI / 2); fg.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const floor = new T.Mesh(fg, fm); root.add(floor);
  const sg = new T.PlaneGeometry(10, 10); sg.rotateX(-Math.PI / 2); const sh = new T.Mesh(sg, new T.ShadowMaterial({ opacity: .42, color: '#0b1014' })); sh.position.y = .003; sh.receiveShadow = true; root.add(sh);
  // what shiny things see
  const sc = new T.Scene(); sc.background = lin('#e9f3fb').multiplyScalar(1.7); sc.add(root); sh.visible = false; const cr = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.15, 60, cr); cc.position.set(...eye); cc.update(r, sc); const pm = new T.PMREMGenerator(r), env = pm.fromCubemap(cr.texture).texture; pm.dispose(); sh.visible = true; S.uE.value = cr.texture; S.uEnv.value = 1; sc.remove(root);
  const clip = new T.Vector4(), q = new T.Vector4(), pl = new T.Plane();
  /** call before drawing: draws the scene upside down for the floor */
  const mirror = (scene, cam, hide = [], k = .5) => { const s = r.getDrawingBufferSize(new T.Vector2()), w = Math.max(64, Math.round(s.x * k)), h = Math.max(64, Math.round(s.y * k)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cam.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix); const R = new T.Matrix4().makeScale(1, -1, 1); mc.matrixWorld.copy(R).multiply(cam.matrixWorld).multiply(new T.Matrix4().makeScale(1, -1, 1)); mc.matrixAutoUpdate = false; mc.matrixWorldAutoUpdate = false; mc.matrixWorldInverse.copy(mc.matrixWorld).invert(); mc.matrix.copy(mc.matrixWorld); mc.far = cam.far; mc.near = cam.near;
    TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), new T.Vector3(0, .001, 0)).applyMatrix4(mc.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = mc.projectionMatrix, e = P.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; mc.projectionMatrixInverse.copy(P).invert();
    const off = [floor, sh, ...hide].filter(o => o?.visible); off.forEach(o => o.visible = false); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(); r.render(scene, mc); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; off.forEach(o => o.visible = true); fm.uniforms.uMir.value = 1; };
  return { root, env, floor, mirror, arc(p, i) { S.uArc.value.set(p.x, p.y, p.z, i); }, noMirror() { fm.uniforms.uMir.value = 0; } };
}
/** picture finish: smooth edges, glow on bright spots, film colours */
export function finish(r, scene, cam, { glow = .2, samples = 4 } = {}) {
  const t = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples }), c = new EffectComposer(r, t); c.addPass(new RenderPass(scene, cam)); const b = new UnrealBloomPass(new T.Vector2(256, 256), glow, .5, 1.6); c.addPass(b); c.addPass(new OutputPass()); return { render: () => c.render(), size(w, h, p) { c.setPixelRatio(p); c.setSize(w, h); }, bloom: b };
}
