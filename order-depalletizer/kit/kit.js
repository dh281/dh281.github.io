// Shared 3D kit, browser part. Unpacks the models, draws the hall with its stored light, mirrors the floor and adds the glow.
import * as T from 'three';
import { EffectComposer } from './EffectComposer.js';
import { RenderPass } from './RenderPass.js';
import { UnrealBloomPass } from './UnrealBloomPass.js';
import { OutputPass } from './OutputPass.js';
import { Pass, FullScreenQuad } from './Pass.js';
// colour, roughness, metal, glow
export const LOOK = {
  paint: ['#e6e3da', .36, 0], graphite: ['#2b3036', .5, .1], accent: ['#d8501f', .38, 0], steel: ['#c3c8cc', .28, 1], rubber: ['#1b1c1e', .72, 0], warn: ['#f2bd1d', .5, 0], boots: ['#29251f', .65, 0], trousers: ['#2a3648', .9, 0], jacket: ['#4b5c6c', .9, 0], vest: ['#c3d42a', .8, 0], reflex: ['#dfe3df', .35, .2], gloves: ['#3d3f42', .85, 0], skin: ['#b98063', .55, 0], hair: ['#251f1b', .75, 0], helmet: ['#f1f1ee', .28, 0],
  mask: ['#24282d', .24, .1], visor: ['#0d2b1f', .06, .3], tableTop: ['#8b8f94', .36, .9], mat: ['#26282a', .85, 0],
  belt: ['#383c40', .7, 0], cast: ['#a7abad', .46, .55], castCover: ['#cfd1d1', .38, .7], panel: ['#e2e3e1', .4, 0], window: ['#222c33', .08, .1, 0, .5], poly: ['#dfeaee', .06, 0, 0, .13], screenOff: ['#10171d', .2, 0], board: ['#14643f', .4, 0], gold: ['#e3b75f', .3, 1], paper: ['#bcd3e0', .8, 0], esd: ['#2f6f88', .6, 0], raw: ['#6d625a', .55, .6], chip: ['#17191b', .4, 0], film: ['#dcebf2', .16, 0], accent2: ['#ea6414', .5, 0],
  dark: ['#1c1f23', .25, .1], screen: ['#2a86c9', .3, 0, 1.1], plate: ['#8d9499', .42, .85], copper: ['#d59667', .3, 1], glass: ['#cfe0e4', .08, 0, 0, .35], red: ['#c4201a', .4, 0], green: ['#2fbf57', .4, 0, 1.4], wood: ['#b48b5c', .85, 0], carton: ['#b88f62', .9, 0], tape: ['#cdb48a', .4, 0], rack: ['#2c5a87', .5, .1], beam: ['#dd7424', .5, .1], curtain: ['#b3341c', .28, 0, .07, .72], blue: ['#2c5d97', .42, 0], wall: ['#cdd3d6', .7, 0], low: ['#7d8992', .7, 0],
  truss: ['#ccd1d4', .6, .1], deck: ['#dadddd', .7, 0], duct: ['#c2c8cb', .35, .7], sprinkler: ['#a92e24', .5, 0], lampw: ['#fff6e6', .5, 0, 3.2], yellow: ['#eab022', .5, 0], floor: ['#a9adab', .3, 0],
};
const lin = c => new T.Color(c), raw = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
export const DIR = { url: 'kit/assets/' };
const got = {};
/** loads one asset file. In a packed page it is already there */
export function need(name) { return got[name] ||= window.KIT_LOAD ? window.KIT_LOAD(name) : new Promise((ok, no) => { const done = () => { const a = window.KIT?.[name]; a ? ok(a) : no(Error('missing ' + name)); }; if (window.KIT?.[name]) return done(); const s = document.createElement('script'); s.src = DIR.url + name + '.js'; s.onload = done; s.onerror = () => no(Error('could not load ' + name)); document.head.append(s); }); }

/* ---------- things that move: real materials, real shadows ---------- */
const NOISE = `float kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/* Nothing may stand between the visitor and the machine: what is closer to the camera than the plane uCut dissolves. Off until a page calls clear(). */
const CUT = { uCut: { value: new T.Vector4(0, 0, 0, 1e9) }, uCutW: { value: .5 } }, cutN = new T.Vector3();
const CUTS = 'uniform vec4 uCut;uniform float uCutW;\nvoid cutAway(vec3 p,float more){float d=dot(p,uCut.xyz)-uCut.w-more;if(d>0.&&d/uCutW>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}\n';
/** call before drawing. keep = metres around the point `at` that always stay, everything nearer to the camera fades out over `soft` metres. Without keep nothing is cut. The floor always stays */
// wall: a cell with closed sides at x = -wall and +wall. Seen from the side, the cut runs along that wall
export function clear(cam, at, keep, soft = .35, wall) { const u = CUT.uCut.value; if (!(keep < 1e6)) return void u.set(0, 0, 0, 1e9); cutN.copy(cam.position).sub(at).normalize(); if (wall) { const t = Math.max(0, Math.min(1, (Math.abs(cutN.x) / Math.hypot(cutN.x, cutN.z) - .42) / .3)), side = Math.sign(cutN.x); cutN.multiplyScalar(1 - t); cutN.x += t * side; cutN.normalize(); keep += t * (wall - side * at.x - keep); soft += t * (.06 - soft); } u.set(cutN.x, cutN.y, cutN.z, cutN.dot(at) + keep); CUT.uCutW.value = soft; }
/** a page's own flat material (a screen, a sign) joins the cut, so that it does not float when its post has faded */
export function cut(m) { m.onBeforeCompile = s => { Object.assign(s.uniforms, CUT); s.vertexShader = 'varying vec3 vCw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCw=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec3 vCw;\n' + CUTS + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncutAway(vCw,0.);'); }; m.customProgramCacheKey = () => 'cut'; return m; }
const CLOTH = new Set(['trousers', 'jacket', 'vest', 'gloves']), mc = {};
export function material(name, tint) {
  const k = name + (tint || ''); if (mc[k]) return mc[k]; const [c, r, m, e = 0, o = 1] = LOOK[name] || LOOK.paint;
  const M = new T.MeshPhysicalMaterial({ color: tint || c, roughness: r, metalness: m, transparent: o < 1, opacity: o, side: o < 1 ? 2 : 0, clearcoat: name === 'paint' || name === 'accent' || name === 'helmet' ? .35 : 0, clearcoatRoughness: .25 }); if (e) { M.emissive = lin(c); M.emissiveIntensity = e; }
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, CUT);
    s.vertexShader = 'attribute float ao;varying float vAo;varying vec3 vO,vCw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vO=position;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 cw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ncw=instanceMatrix*cw;\n#endif\nvCw=(modelMatrix*cw).xyz;');
    s.fragmentShader = 'varying float vAo;varying vec3 vO,vCw;\n' + NOISE + '\n' + CUTS + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncutAway(vCw,.1);')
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
const FRAG = `precision highp float;varying vec2 vL;varying vec3 vP,vN;uniform sampler2D uL;uniform samplerCube uE;uniform float uEnv;uniform vec3 uC;uniform vec4 uM;` + NOISE + FN + CUTS + `
void main(){cutAway(vP,0.);vec3 l=texture2D(uL,vL).rgb;l=l*l*4.;vec3 n=normalize(vN),v=normalize(cameraPosition-vP);float nv=dot(n,v);if(nv<0.){n=-n;nv=-nv;}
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
/** the hall around the cell. tint = { accent: '#...' }, shade = [width, depth, x, z] of the floor area that catches moving shadows. lines = [[x, z, half width, half length, colour], ...] painted on the floor */
export async function hall(r, name, { lines = [], eye = [.7, 1.6, .6], tint = {}, shade = [10, 10, 0, 0] } = {}) {
  const A = await need(name), H = A.meta.far ? null : await need('hall'), root = new T.Group(), sets = [A, H].filter(Boolean).flatMap(Q => { Q.buf = Q.buf || raw(Q.bin); Q.bin = ''; return Object.keys(Q.maps).filter(k => k !== 'floor').map(k => [k, Q]); }), [Lg, ...Ls] = await Promise.all([A.maps.floor, ...sets.map(([k, Q]) => Q.maps[k])].map(picture));
  const S = { uHaze: { value: lin('#c9d4db').multiplyScalar(.9) }, uHazeD: { value: .0055 }, uArc: { value: new T.Vector4() }, uE: { value: null }, uEnv: { value: 0 } };
  for (const [k, Q, tex] of sets.map(([k, Q], i) => [k, Q, Ls[i]])) { const M = Q.meta[k], B = Q.buf, lo = new T.Vector3(...M.lo), sc = new T.Vector3(...M.sc); for (const p of M.L) { const g = new T.BufferGeometry(), [c, ro, me, em = 0, op = 1] = LOOK[p.m] || LOOK.paint;
    g.setAttribute('position', new T.BufferAttribute(new Uint16Array(B, p.o, p.v * 3), 3, true)); g.setAttribute('lm', new T.BufferAttribute(new Uint16Array(B, p.u, p.v * 2), 2, true)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(B, p.n, p.v * 4), 4), 3, 0, true)); g.setIndex(new T.BufferAttribute(p.b ? new Uint32Array(B.slice(p.x, p.x + p.i * 4)) : new Uint16Array(B, p.x, p.i), 1));
    const o = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: op < 1, depthWrite: p.m !== 'window' && p.m !== 'poly', side: op < 1 || k !== 'near' ? T.DoubleSide : T.FrontSide, uniforms: { ...S, ...CUT, uL: { value: tex }, uLo: { value: lo }, uSc: { value: sc }, uC: { value: lin(tint[p.m] || c) }, uM: { value: new T.Vector4(ro, me, em, op) } } })); o.frustumCulled = false; root.add(o); } }
  // floor with mirror
  const [X0, X1, Z0, Z1] = A.meta.floor, rt = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0 }), mc = new T.PerspectiveCamera(), TM = new T.Matrix4(), L = [...lines], pad = [0, 0, -1, -1, '#000']; while (L.length < 8) L.push(pad);
  const fm = new T.ShaderMaterial({ vertexShader: 'uniform mat4 uT;varying vec3 vP;varying vec4 vS;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vS=uT*vec4(vP,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: FLOOR, uniforms: { ...S, uL: { value: Lg }, uR: { value: rt.texture }, uB: { value: new T.Vector4(X0, X1, Z0, Z1) }, uT: { value: TM }, uMir: { value: 0 }, uLine: { value: L.map(l => new T.Vector4(l[0], l[1], l[2], l[3])) }, uLC: { value: L.map(l => lin(l[4])) } } });
  const fg = new T.PlaneGeometry(X1 - X0, Z1 - Z0); fg.rotateX(-Math.PI / 2); fg.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const floor = new T.Mesh(fg, fm); root.add(floor);
  { const g = new T.PlaneGeometry(160, 160); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#a4a8a8' })); m.position.set((X0 + X1) / 2, -.02, (Z0 + Z1) / 2); m.castShadow = m.receiveShadow = false; root.add(m); }   // plain ground around the hall, so that no white hole shows where the floor ends
  const sg = new T.PlaneGeometry(shade[0], shade[1]); sg.rotateX(-Math.PI / 2); sg.translate(shade[2], 0, shade[3]); const sh = new T.Mesh(sg, new T.ShadowMaterial({ opacity: .42, color: '#0b1014' })); sh.position.y = .003; sh.receiveShadow = true; root.add(sh);
  // what shiny things see
  const sc = new T.Scene(); sc.background = lin('#e9f3fb').multiplyScalar(1.7); sc.add(root); sh.visible = false; const cr = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.15, 60, cr); cc.position.set(...eye); const cutW = CUT.uCut.value.w; CUT.uCut.value.w = 1e9; cc.update(r, sc); CUT.uCut.value.w = cutW; const pm = new T.PMREMGenerator(r), env = pm.fromCubemap(cr.texture).texture; pm.dispose(); sh.visible = true; S.uE.value = cr.texture; S.uEnv.value = 1; sc.remove(root);
  const clip = new T.Vector4(), q = new T.Vector4(), pl = new T.Plane();
  /** call before drawing: draws the scene upside down for the floor */
  const mirror = (scene, cam, hide = [], k = .5) => { const s = r.getDrawingBufferSize(new T.Vector2()), w = Math.max(64, Math.round(s.x * k)), h = Math.max(64, Math.round(s.y * k)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cam.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix); const R = new T.Matrix4().makeScale(1, -1, 1); mc.matrixWorld.copy(R).multiply(cam.matrixWorld).multiply(new T.Matrix4().makeScale(1, -1, 1)); mc.matrixAutoUpdate = false; mc.matrixWorldAutoUpdate = false; mc.matrixWorldInverse.copy(mc.matrixWorld).invert(); mc.matrix.copy(mc.matrixWorld); mc.far = cam.far; mc.near = cam.near;
    TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), new T.Vector3(0, .001, 0)).applyMatrix4(mc.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = mc.projectionMatrix, e = P.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; mc.projectionMatrixInverse.copy(P).invert();
    const off = [floor, sh, ...hide].filter(o => o?.visible); off.forEach(o => o.visible = false); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(); r.render(scene, mc); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; off.forEach(o => o.visible = true); fm.uniforms.uMir.value = 1; };
  return { root, env, floor, mirror, arc(p, i) { S.uArc.value.set(p.x, p.y, p.z, i); }, noMirror() { fm.uniforms.uMir.value = 0; } };
}
/* ---------- camera look: far things go soft, corners a little darker ---------- */
class Lens extends Pass {
  constructor(cam) { super(); this.cam = cam; this.mat = new T.ShaderMaterial({ uniforms: { tD: { value: null }, tZ: { value: null }, uN: { value: new T.Vector4(.1, 60, 4, 1) }, uP: { value: new T.Vector2(1, 1) }, uK: { value: .6 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 v;uniform sampler2D tD,tZ;uniform vec4 uN;uniform vec2 uP;uniform float uK;
float lz(vec2 p){float z=texture2D(tZ,p).r*2.-1.;return 2.*uN.x*uN.y/(uN.y+uN.x-z*(uN.y-uN.x));}
float co(float z){return clamp((z-uN.z*1.22)/z,0.,1.)*uK;}
void main(){float z=lz(v),c=co(z);vec3 s=texture2D(tD,v).rgb;float w=1.;if(c>.02){for(int i=1;i<22;i++){float r=sqrt(float(i)/22.),a=float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*r*c*uP;float k=co(lz(q));k=smoothstep(r*c-.12,r*c+.02,k);s+=min(texture2D(tD,q).rgb,vec3(6.))*k;w+=k;}}
s/=w;vec2 e=v-.5;s*=1.-.62*dot(e,e);gl_FragColor=vec4(s,1.);}` }); this.quad = new FullScreenQuad(this.mat); }
  render(r, out, inp) { const u = this.mat.uniforms; u.tD.value = inp.texture; u.tZ.value = inp.depthTexture; u.uN.value.set(this.cam.near, this.cam.far, this.focus || 4, 0); r.setRenderTarget(this.renderToScreen ? null : out); this.quad.render(r); }
  setSize(w, h) { this.mat.uniforms.uP.value.set(.011 * h / w, .011); }
}
/** picture finish: soft distance, glow on bright spots, film colours */
export function finish(r, scene, cam, { glow = .2, samples = 4 } = {}) {
  const t = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }), c = new EffectComposer(r, t); c.addPass(new RenderPass(scene, cam)); const l = new Lens(cam); c.addPass(l); const b = new UnrealBloomPass(new T.Vector2(256, 256), glow, .5, 1.6); c.addPass(b); c.addPass(new OutputPass()); return { render: () => c.render(), size(w, h, p) { c.setPixelRatio(p); c.setSize(w, h); }, bloom: b, lens: l };
}

/* ---------- signs, labels and screens ---------- */
/** a flat picture drawn with draw(context, width, height). w, h in metres. lit = false for screens. It faces +z */
export function sticker(w, h, draw, { lit = true, px = 900, glow = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'); draw(x, c.width, c.height); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const o = new T.Mesh(new T.PlaneGeometry(w, h), cut(lit ? new T.MeshStandardMaterial({ map: t, roughness: .5, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }) : new T.MeshBasicMaterial({ map: t, color: new T.Color(glow, glow, glow) }))); return o;
}

/* ---------- a worker with arms that reach for things ---------- */
const UPA = .285, FOR = .262, HIP = .98;
/** the pose is { l, r: Vector3 of each hand, lean, yaw, nod, look }. The figure faces +x, hands are given in its own space */
export async function worker(tint, hat = 'head') { // hat: head (welding helmet), cap, clean
  const m = await Promise.all(['rig_legs', 'rig_body', 'rig_' + hat, 'rig_uarm', 'rig_farm', 'rig_uarm', 'rig_farm'].map(n => model('worker', n, tint))), root = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(m[0], body); body.position.y = HIP; m[1].position.y = -HIP; body.add(m[1], head); head.position.set(0, 1.5 - HIP, 0); m[2].position.y = -1.5; head.add(m[2]);
  const arms = [[-1, m[3], m[4]], [1, m[5], m[6]]].map(([s, u, f]) => { const U = new T.Group(), F = new T.Group(); U.add(u); F.add(f); u.scale.z = f.scale.z = -s; body.add(U, F); return { s, U, F }; });
  const S = new T.Vector3(), H = new T.Vector3(), E = new T.Vector3(), d = new T.Vector3(), h = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), M = new T.Matrix4(), inv = new T.Matrix4();
  const aim = (g, from, to, ux, uy, uz) => { g.position.copy(from); y.copy(from).sub(to).normalize(); x.set(ux, uy, uz).addScaledVector(y, -(ux * y.x + uy * y.y + uz * y.z)).normalize(); z.crossVectors(x, y); g.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); };
  return { root, body, set(p) {
    root.rotation.y = p.yaw || 0; body.rotation.set(0, p.twist || 0, -(p.lean || 0)); body.updateMatrix(); inv.copy(body.matrix).invert(); head.rotation.set(0, p.look || 0, -(p.nod || 0));
    for (const a of arms) { S.set(0, 1.43 - HIP, a.s * .178); H.copy(a.s < 0 ? p.l : p.r).applyMatrix4(inv); d.copy(H).sub(S); let L = Math.min(d.length(), (UPA + FOR) * .995); d.normalize(); H.copy(S).addScaledVector(d, L); const q = (UPA * UPA - FOR * FOR + L * L) / (2 * L), k = Math.sqrt(Math.max(0, UPA * UPA - q * q)); h.set(-.35, -1, a.s * .55); h.addScaledVector(d, -h.dot(d)).normalize(); E.copy(S).addScaledVector(d, q).addScaledVector(h, k);
      aim(a.U, S, E, 1, .3, 0); const g = p.grip || 0; aim(a.F, E, H, .25 * (1 - g), 1 - g * .75, a.s * (.15 + g * .85)); } } };
}

/* ---------- the same hand control on every page: finger, mouse, keys ---------- */
/** One finger or the mouse turns, two fingers zoom, up and down still scrolls the page. Ctrl or Cmd + wheel zooms, double tap zooms in and back, arrow keys turn.
 *  Returns { reset() }: call it when a button flies to another view. say = false hides the short hint */
// plus and minus at the right edge of the picture. A page moves them with the css values --zoom-right and --zoom-top on the picture's box. ?nomenu leaves them out, for filming
function zoomers(el, zoom, max, by) {
  if (new URLSearchParams(location.search).has('nomenu')) return () => {};
  if (!document.getElementById('kit-zoom')) { const s = document.createElement('style'); s.id = 'kit-zoom'; s.textContent = `.kitzoom{position:absolute;z-index:3;pointer-events:none;overflow:hidden}.kitzoom>div{position:absolute;right:var(--zoom-right,12px);top:var(--zoom-top,50%);transform:translateY(-50%);border-radius:10px;overflow:hidden;background:rgba(16,22,24,.72);pointer-events:auto}
.kitzoom button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:38px;height:40px;color:#fff;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.kitzoom button+button{border-top:1px solid rgba(255,255,255,.24)}.kitzoom button:focus-visible{outline:3px solid #ffd23e;outline-offset:-3px}.kitzoom button[aria-disabled=true]{color:rgba(255,255,255,.38);cursor:default}@media(hover:hover){.kitzoom button:not([aria-disabled=true]):hover{background:rgba(255,255,255,.18)}}@media print{.kitzoom{display:none}}`; document.head.append(s); }
  const w = document.createElement('div'), g = document.createElement('div'); w.className = 'kitzoom'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Zoom the 3D picture'); w.append(g);
  const [a, b] = [['Zoom in', 'M3 9h12M9 3v12', 1.45], ['Zoom out', 'M3 9h12', 1 / 1.45]].map(([t, d, k]) => { const e = document.createElement('button'); e.type = 'button'; e.setAttribute('aria-label', t); e.title = t; e.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`; e.onclick = () => { if (e.getAttribute('aria-disabled') !== 'true') by(k); }; g.append(e); return e; });
  const mark = () => { const z = zoom(); a.setAttribute('aria-disabled', z > max - .02); b.setAttribute('aria-disabled', z < 1.02); };
  // the picture can move to another box of the page, the buttons go with it
  const lay = () => { const p = el.parentElement; if (!p || !el.isConnected) return; if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; if (w.parentElement !== p) p.append(w); const q = el.getBoundingClientRect(), r = p.getBoundingClientRect(); w.style.left = q.left - r.left - p.clientLeft + 'px'; w.style.top = q.top - r.top - p.clientTop + 'px'; w.style.width = q.width + 'px'; w.style.height = q.height + 'px'; };
  new ResizeObserver(lay).observe(el); new IntersectionObserver(lay, { threshold: [0, .5] }).observe(el); mark(); lay(); return mark;
}
// a chosen button in a sideways sliding row moves to the middle, so the next ones show
let slides = false; function rows() { if (slides) return; slides = true; document.addEventListener('click', e => { const b = e.target.closest?.('button'); for (let r = b?.parentElement, i = 0; r && i < 3; r = r.parentElement, i++) if (r.scrollWidth > r.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(r).overflowX)) { const q = b.getBoundingClientRect(), w = r.getBoundingClientRect(); r.scrollBy({ left: q.left + q.width / 2 - w.left - w.width / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; } }); }
export function hands(ctl, cam, { max = 3, say = true } = {}) { rows();
  const el = ctl.domElement, coarse = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.enableZoom = false; ctl.enablePan = false; el.style.touchAction = 'pan-y'; if (!el.hasAttribute('tabindex')) el.tabIndex = 0; if (!el.hasAttribute('aria-label')) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', '3D picture. Arrow keys turn it, plus and minus zoom.'); }
  let want = 1, run = 0, pinch = 0, tap = 0, tx = 0, ty = 0, note = null, mark = () => {}; const put = z => { cam.zoom = z; cam.updateProjectionMatrix(); mark(); }, lim = z => Math.max(1, Math.min(max, z));
  const ease = () => { run = 0; const d = want - cam.zoom; if (calm || Math.abs(d) < .004) return put(want); put(cam.zoom + d * .18); run = requestAnimationFrame(ease); }, to = z => { want = lim(z); run ||= requestAnimationFrame(ease); }, now = z => { cancelAnimationFrame(run); run = 0; put(want = lim(z)); };
  const gone = () => { if (note) { const n = note; note = null; n.style.opacity = 0; setTimeout(() => n.remove(), 400); } say = false; };
  const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); let z0 = 1;
  el.addEventListener('touchstart', e => { if (e.touches.length === 2) { e.preventDefault(); pinch = gap(e); z0 = cam.zoom; ctl.enableRotate = false; tap = 0; gone(); } }, { passive: false });
  el.addEventListener('touchmove', e => { if (e.touches.length < 2) return; e.preventDefault(); if (pinch) now(z0 * gap(e) / pinch); }, { passive: false });
  for (const k of ['touchend', 'touchcancel']) el.addEventListener(k, e => { if (pinch && !e.touches.length) { pinch = 0; ctl.enableRotate = true; return; }
    if (k === 'touchend' && !e.touches.length && e.changedTouches.length === 1) { const q = e.changedTouches[0], t = e.timeStamp; if (t - tap < 320 && Math.hypot(q.clientX - tx, q.clientY - ty) < 28) { e.preventDefault(); to(want > 1.05 ? 1 : 1.9); tap = 0; } else { tap = t; tx = q.clientX; ty = q.clientY; } } }, { passive: false });
  el.addEventListener('dblclick', () => { if (!coarse) to(want > 1.05 ? 1 : 1.9); });
  el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); now(cam.zoom * Math.exp(-e.deltaY * (Math.abs(e.deltaY) > 40 ? .0022 : .011))); gone(); }, { passive: false });
  const o = new T.Vector3(), s = new T.Spherical(); el.addEventListener('keydown', e => {
    const a = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.09], ArrowDown: [0, .09] }[e.key]; if (a && ctl.enabled && ctl.enableRotate) { e.preventDefault(); ctl.dispatchEvent({ type: 'start' }); s.setFromVector3(o.copy(cam.position).sub(ctl.target)); s.theta += a[0]; s.phi = Math.max(ctl.minPolarAngle, Math.min(ctl.maxPolarAngle, s.phi + a[1])); s.makeSafe(); cam.position.setFromSpherical(s).add(ctl.target); ctl.update(); ctl.dispatchEvent({ type: 'end' }); gone(); }
    else if (e.key === '+' || e.key === '=') to(want * 1.3); else if (e.key === '-') to(want / 1.3); else if (e.key === '0') to(1); });
  ctl.addEventListener('start', gone);
  if (say) new IntersectionObserver((L, io) => { if (!L[0].isIntersecting || !say) return; io.disconnect(); const p = el.parentElement; if (!p) return; note = document.createElement('div'); note.setAttribute('aria-hidden', 'true'); note.textContent = coarse ? 'Drag to turn, two fingers to zoom' : `Drag to turn, ${/Mac/.test(navigator.platform) ? '\u2318' : 'Ctrl'} + scroll to zoom`;
    note.style.cssText = 'position:absolute;transform:translate(-50%,-50%);z-index:3;pointer-events:none;white-space:nowrap;background:rgba(16,22,24,.78);color:#fff;font:500 14px/1.2 system-ui,sans-serif;padding:9px 15px;border-radius:99px;opacity:0;transition:opacity .4s'; if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; { const q = el.getBoundingClientRect(), w = p.getBoundingClientRect(); note.style.left = q.left + q.width / 2 - w.left - p.clientLeft + 'px'; note.style.top = q.top + q.height / 2 - w.top - p.clientTop + 'px'; } p.append(note); requestAnimationFrame(() => { if (note) note.style.opacity = 1; }); setTimeout(gone, 4200); }, { threshold: .6 }).observe(el);
  mark = zoomers(el, () => cam.zoom, max, k => { gone(); to(want * k); });
  const most = ctl.maxPolarAngle;
  return { reset() { to(1); ctl.maxPolarAngle = most; }, low(a) { ctl.maxPolarAngle = Math.max(a, Math.min(ctl.maxPolarAngle, ctl.getPolarAngle())); }, get zoom() { return cam.zoom; } };
}
