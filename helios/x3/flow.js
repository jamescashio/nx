// Airflow you can see: ribbons that hug the skin, a smoke sheet you can slide, and the curl at each wing tip.
// Velocity = free stream + body sources + 24 bound vortices with their trailing wake (elliptical loading). Ribbons wobble and turn orange where the skin flow trips.
import { THREE, D2R, clamp, lerp, sstep } from './kit.js';
import { sect, wingAt, wingY, W, H, U } from './x3.js';
import { FANS, X3 } from './aero.js';
const B2 = X3.b / 2, NV = 12, V = [];
{ const e = []; for (let i = 0; i <= NV; i++) e.push(B2 * Math.sin(i / NV * Math.PI / 2)); for (const s of [1, -1]) for (let i = 0; i < NV; i++) { const zm = (e[i] + e[i + 1]) / 2, w = wingAt(Math.max(.6, zm)); V.push({ z0: s * e[i], z1: s * e[i + 1], x: w.le - w.c * .25, y: w.y, g: Math.sqrt(1 - (zm / B2) ** 2), s }); } }
const SRC = []; { let pa = 0; for (let i = 0; i <= 40; i++) { const x = 5.95 - i * .28, s = sect(x), a = Math.PI * s.w * (s.t + s.b) / 2; SRC.push([x + .14, s.y + (s.t - s.b) / 2, (a - pa) / (4 * Math.PI)]); pa = a; } }
export function vel(x, y, z, al, G, o) {
  let vx = -Math.cos(al), vy = Math.sin(al), vz = 0; const tx = -Math.cos(al), ty = Math.sin(al);
  for (const s of SRC) { const dx = x - s[0], dy = y - s[1], r2 = dx * dx + dy * dy + z * z + .04, k = s[2] / (r2 * Math.sqrt(r2)); vx += k * dx; vy += k * dy; vz += k * z; }
  for (const v of V) { const g = G * v.g / (4 * Math.PI);
    { const a = x - v.x, b = y - v.y, r2 = a * a + b * b + .05, d0 = z - v.z0, d1 = z - v.z1, c = (d0 / Math.sqrt(r2 + d0 * d0) - d1 / Math.sqrt(r2 + d1 * d1)) * g / r2 * Math.sign(v.z1 - v.z0); vx += -c * b; vy += c * a; }
    for (const [z0, q] of [[v.z0, -1], [v.z1, 1]]) { const px = x - v.x, py = y - v.y, pz = z - z0, l = px * tx + py * ty, nx = px - l * tx, ny = py - l * ty, r2 = nx * nx + ny * ny + pz * pz + .03, c = q * v.s * g * (1 + l / Math.sqrt(l * l + r2)) / r2; vy += c * -tx * pz; vx += c * ty * pz; vz += c * (tx * ny - ty * nx); } }
  o[0] = vx; o[1] = vy; o[2] = vz;
}
const ease = (a, b, x) => sstep(a, b, x);
// where the skin flow trips at span z on one face of the wing, matching the map painted on the skin
function tripAt(z, sd, f0, A, bugs) { let f = f0; if (A.trip) for (const q of FANS) if (Math.abs(q[2] - z) < q[3]) { const w = wingAt(z); f = Math.min(f, Math.max(.02, (w.le - (q[1] + Math.sqrt(q[3] ** 2 - (q[2] - z) ** 2))) / w.c)); } const v = Math.abs(z) / 9.2; for (let i = 0; i < bugs; i++) { const b = U.uBug.value[i]; if (b.z !== Math.sign(z) || sd < 0) continue; const dv = Math.abs(v - b.y) * 8.6; if (dv < .24) f = Math.min(f, b.x + Math.max(0, (dv - .012) / .13 / 1.75)); } return f; }
export function lines(q, A, opt) {
  const al = q.al * D2R, G = 2 * X3.S * A.CL / (Math.PI * X3.b), out = [], ta = Math.tan(al), dw = 2 * A.CL / (Math.PI * X3.AR), st = A.st;
  if (opt.skin) {
    for (const sd of [1, -1]) for (let i = 0; i < 25; i++) for (const s of [1, -1]) { const z = s * (1.12 + i * .31), w = wingAt(z); if (!w) continue; const L = [], ft = tripAt(z, sd, sd > 0 ? A.up : A.lo, A, q.bugs || 0), y0 = w.y, yt = wingY(w.le - w.c, z, sd > 0);
      for (let x = w.le + 3.4; x > w.le + .05; x -= .24) { const d = x - w.le; L.push([x, y0 - d * ta + sd * .03 * Math.min(1, d * 3), z, 0]); }
      for (let k = 0; k <= 26; k++) { const f = (k / 26) ** 1.35, sep = st && sd > 0 ? Math.max(0, f - .12) * w.c * .34 : 0; L.push([w.le - f * w.c, wingY(w.le - f * w.c, z, sd > 0) + sd * .022 + sep, z, f > ft ? (f - ft) * w.c * (st && sd > 0 ? 5 : 1) + .05 : 0]); }
      const tb = Math.max(.1, (1 - ft) * w.c) * (st && sd > 0 ? 5 : 1), sp = st && sd > 0 ? .88 * w.c * .34 : 0; for (let d = .2; d < 5; d += .28) L.push([w.le - w.c - d, yt + sd * .02 + sp + d * (ta - dw), z, tb + d * .12]); out.push({ p: L, k: 0 }); }
    for (let a = 0; a < 360; a += 12) { if ((a > 84 && a < 132) || (a > 228 && a < 276)) continue; const L = [], r = a * D2R, at = (x, off) => { const s = sect(x), e = 2 / s.e, sn = Math.sin(r), cs = Math.cos(r); return [x, s.y + Math.sign(cs) * Math.pow(Math.abs(cs), e) * ((cs > 0 ? s.t : s.b) + off), Math.sign(sn) * Math.pow(Math.abs(sn), e) * (s.w + off)]; };
      const n = at(5.9, .03); for (let d = 3.4; d > .1; d -= .28) L.push([5.9 + d, n[1] - d * ta, n[2], 0]); const xt = 6 - A.eff.bd * 12.2;
      for (let x = 5.9; x > -4.9; x -= .22) { const p = at(x, .03); p.push(x < xt ? (xt - x) * .5 + .05 : 0); L.push(p); }
      const l = L[L.length - 1], cy = Math.cos(r), sy = Math.sin(r); for (let d = .25; d < 5.5; d += .28) { const k = ease(0, 1, d), rr = lerp(Math.hypot(l[1] - 1.8, l[2]), .5, k); L.push([-4.9 - d, 1.8 + cy * rr + d * (ta * .5), sy * rr, l[3] * (1 - k) + .12 * k]); } out.push({ p: L, k: 0 }); }
  }
  const o = [0, 0, 0], run = (x, y, z, k) => { const L = []; let tb = 0, side = 0; for (let i = 0; i < 118; i++) { L.push([x, y, z, tb]); vel(x, y, z, al, G, o); const m = Math.hypot(...o), h = .17 / Math.max(.3, m); x += o[0] * h; y += o[1] * h; z += o[2] * h; if (x < -11) break;
    const w = wingAt(z), s = x < 6 && x > -6.2 ? sect(x) : null; if (w && x < w.le + .05 && x > w.le - w.c) { const yu = wingY(Math.min(x, w.le), z, true) + .03, yl = wingY(Math.min(x, w.le), z, false) - .03; if (y < yu && y > yl) { if (!side) side = y > w.y ? 1 : -1; y = side > 0 ? yu : yl; } }
    if (s) { const dy = y - s.y, h2 = (dy > 0 ? s.t : s.b) + .05, ww = s.w + .05, qn = Math.pow(Math.pow(Math.abs(dy) / h2, s.e) + Math.pow(Math.abs(z) / ww, s.e), 1 / s.e); if (qn < 1) { const f = 1 / Math.max(qn, .05); y = s.y + (dy || .02) * Math.min(f, 6); z = (z || .02) * Math.min(f, 6); } } }
    out.push({ p: L, k }); };
  if (opt.sheet) for (let i = 0; i < 26; i++) run(9, -1.3 + i * .22 - 8.4 * ta, opt.z, 1);
  if (opt.tips) for (const s of [1, -1]) for (let i = 0; i < 14; i++) { const n = i / 14 * Math.PI * 2, r = i % 2 ? .16 : .34; run(3, 1.78 + Math.sin(n) * r - 2.8 * ta, s * (8.78 + Math.cos(n) * r), 2); }
  return out;
}
export class Flow {
  constructor(add) {
    this.u = { uT: { value: 0 }, uR: { value: new THREE.Vector2(1400, 900) }, uA: { value: 1 }, uW: { value: 1 }, uL: { value: new THREE.Color(.35, .8, 1.6) }, uS: { value: new THREE.Color(.85, .95, 1.1) }, uO: { value: new THREE.Color(2.1, .62, .08) } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 nx;attribute vec4 at;attribute float kd;uniform float uT,uW;uniform vec2 uR;varying float vS,vTb,vE,vK,vF;
vec3 jit(vec3 p,float a,float s){float t=uT*9.;return a*vec3(sin(p.x*5.1+t*1.1+s*40.)*.5,sin(p.x*4.3+t*1.7+s*17.)+.6*sin(p.x*8.+t*2.3+s*9.),sin(p.x*3.7+t*1.3+s*71.)+.5*sin(p.x*7.-t*1.9));}
void main(){vE=at.x;vS=at.y;vTb=at.z;vK=kd;vF=at.w;float a=.02*min(at.z,5.);vec3 P=position+jit(position,a,at.w),Q=nx+jit(nx,a,at.w);
vec4 c=projectionMatrix*modelViewMatrix*vec4(P,1.),d=projectionMatrix*modelViewMatrix*vec4(Q,1.);vec2 v=(d.xy/d.w-c.xy/c.w)*uR;v=length(v)<1e-4?vec2(1,0):normalize(v);
float w=uW*(kd<.5?1.5:1.9)*clamp(22./c.w,.7,1.7);c.xy+=vec2(-v.y,v.x)*at.x*w/uR*c.w*2.;gl_Position=c;
#include <logdepthbuf_vertex>
}`, fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uT,uA;uniform vec3 uL,uS,uO;varying float vS,vTb,vE,vK,vF;
void main(){
#include <logdepthbuf_fragment>
float f=fract(vS/2.6-uT*1.15+vF*7.),p=pow(f,3.5);float tb=smoothstep(0.,.25,vTb);vec3 c=mix(vK<.5?uL:uS,uO,tb);float e=1.-vE*vE;gl_FragColor=vec4(c,uA*e*(1.-.45*tb)*((vK<.5?.13:.3)+.75*p)*(1.-smoothstep(.0,1.,max(0.,vS-18.)*.25)));}` });
    this.geo = new THREE.BufferGeometry(); this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.userData.kind = 'fx';
  }
  build(q, A, opt) {
    const L = lines(q, A, opt); let n = 0, m = 0; for (const l of L) { n += l.p.length * 2; m += (l.p.length - 1) * 6; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 4), K = new Float32Array(n), I = new Uint32Array(m); let v = 0, j = 0, id = 0;
    for (const l of L) { const sd = (id++ * .618) % 1; let s = 0; for (let i = 0; i < l.p.length; i++) { const a = l.p[i], b = l.p[i + 1] || [2 * a[0] - l.p[i - 1][0], 2 * a[1] - l.p[i - 1][1], 2 * a[2] - l.p[i - 1][2]]; for (const e of [-1, 1]) { P.set([a[0], a[1], a[2]], v * 3); N.set([b[0], b[1], b[2]], v * 3); T.set([e, s, a[3], sd], v * 4); K[v] = l.k; v++; } if (i < l.p.length - 1) { const t = v - 2; I.set([t, t + 1, t + 2, t + 1, t + 3, t + 2], j); j += 6; s += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); } } }
    this.geo.dispose(); const g = this.geo; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('nx', new THREE.BufferAttribute(N, 3)); g.setAttribute('at', new THREE.BufferAttribute(T, 4)); g.setAttribute('kd', new THREE.BufferAttribute(K, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.n = L.length;
  }
}
// Streaks pulled down through each open bay, then out across the floor
export class Wash {
  constructor(bays) {
    const n = 170, R = bays.length * n, P = new Float32Array(R * 6), A = new Float32Array(R * 8), F = new Float32Array(R * 2), Bc = new Float32Array(R * 8); let v = 0;
    bays.forEach((b, i) => { for (let k = 0; k < n; k++) { const a = [Math.random(), Math.random(), Math.random()]; for (const e of [0, 1]) { A.set([...a, e], v * 4); Bc.set([b.x, b.z, b.r, b.y], v * 4); F[v] = i; v++; } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4)); g.setAttribute('bc', new THREE.BufferAttribute(Bc, 4)); g.setAttribute('fi', new THREE.BufferAttribute(F, 1));
    this.u = { uT: { value: 0 }, uH: { value: 3 }, uF: { value: [0, 0, 0, 0, 0, 0] }, uC: { value: new THREE.Color(.5, .85, 1.5) }, uA: { value: 1 } };
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 a,bc;attribute float fi;uniform float uT,uH;uniform float uF[6];varying float vA;
void main(){float th=uF[int(fi+.5)];float sp=.3+.35*sqrt(th);float u=fract(a.z+uT*sp*(.8+.4*a.y))-a.w*.035*(.6+sp);float r=bc.z*.93*sqrt(a.x),q=a.y*6.2832+u*1.2,y=bc.w+uH;vec3 p;float fl=.08;
if(u<.22){float k=1.-u/.22;r*=1.+1.5*k*k;p=vec3(bc.x+cos(q)*r,y+2.4*k*k,bc.y+sin(q)*r);}
else if(u<.6){float k=(u-.22)/.38;r*=1.-.12*k;p=vec3(bc.x+cos(q)*r,mix(y,fl+.25,k),bc.y+sin(q)*r);}
else{float k=(u-.6)/.4;vec2 o=normalize(bc.xy*.5+vec2(cos(q),sin(q))*1.3);p=vec3(bc.x+cos(q)*r*.88,fl+.25*(1.-k)+.5*k*k*a.x,bc.y+sin(q)*r*.88);p.xz+=o*k*(2.+k*5.);}
vA=smoothstep(0.,.06,u)*(1.-smoothstep(.72,1.,u))*clamp(th*1.2,0.,1.)*(1.-a.w*.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
#include <logdepthbuf_vertex>
}`, fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uC;uniform float uA;varying float vA;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(uC,vA*uA);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.userData.kind = 'fx';
  }
}
