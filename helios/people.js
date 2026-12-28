// Seven people. The sculpted solids come from crew.js; skin, hair, eyes and cloth are finished here, per pixel.
import { THREE } from './kit.js';
import { HDRP, B64P } from './crew.js';
import { cap, locks, scalp, TIGHT } from './hair.js';
import { FD, B64F, ATLAS } from './faces.js';
let BIN = null; const bin = () => BIN ??= Uint8Array.from(atob(B64P), c => c.charCodeAt(0)).buffer;
const raw = n => { const B = bin(), [nv, ni, o] = HDRP[n], U = k => new Uint8Array(B, o + nv * k, nv); return { nv, P: Float32Array.from(new Int16Array(B, o, nv * 3), v => v / 16000), N: new Int8Array(B, o + nv * 6, nv * 3), t: U(9), a: U(10), f: U(11), e: U(12), I: new Uint16Array(B, o + nv * 13, ni) }; };
export const SKINS = [0xd2a78d, 0xe4b99f, 0xe8c0a8, 0xc79d80, 0xdcb397, 0xe8c2ac, 0x73503f];   // seven people, seven complexions
// hands.js, shoes.js, wear.js and hair.js have the rest of each person. The sculpted cap of hair in the pilot is only there to fit new hair from, and is not drawn.
const noCap = r => r.I.filter((_, k) => r.t[r.I[k - k % 3]] !== 2);
// sculpt, hair, shirt, trousers, shoes, jacket or shoulder boards, tie or zip, eye color
export const CREW = [['pilot', 0x3a2416, 0xe9ebee, 0x1b1f27, 0x14161a, 0x14181f, 0x11141a, 0x4a3524], ['pilot', 0x1c120b, 0xe9ebee, 0x1b1f27, 0x14161a, 0x14181f, 0x11141a, 0x4a3524], ['woman', 0x5a351b, 0x8c1a26, 0x2b2f3a, 0x1a1a1e, 0, 0, 0x46684e], ['manB', 0x2b1a10, 0xdfe3e8, 0x8a7a5e, 0xd9dbde, 0x2f4f74, 0x9aa3ad, 0x3f6f96], ['womanB', 0x17100b, 0xf0ece4, 0x27344a, 0x6a4a34, 0xb59a6c, 0x8d8468, 0x57391f], ['man', 0x4a2d18, 0x52604f, 0x35465e, 0x2a2c31, 0, 0, 0x4d6f8c], ['manB', 0x17110c, 0xb9c2cc, 0x34363b, 0xe6e7ea, 0x23262c, 0xb3bac2, 0x52402a]];
// what each one wears. top: 0 dress shirt, 1 knit sweater, 2 fine knit, 3 bomber jacket, 4 cotton jacket. legs: 0 dress trousers with a pressed crease, 1 jeans, 2 chinos
export const WEAR = [[0, 0], [0, 0], [2, 0], [3, 2], [4, 1], [1, 1], [3, 2]];
// the middle line of each sleeve and leg: seams, ribs and creases are drawn along it and around it
const ARM = { lap: [[-.183, .57, .195], [-.179, .50, .215], [-.150, .42, .219], [-.115, .365, .222], [-.055, .315, .220], [0, .286, .206], [.05, .283, .176], [.1335, .2905, .1175]], grip: [[-.183, .57, .195], [-.179, .50, .215], [-.150, .42, .219], [-.108, .365, .223], [-.055, .315, .236], [0, .285, .25], [.1, .286, .262], [.226, .308, .2785]] };
const LEG = [[[-.16, .08, .10], [0, .105, .104], [.1, .133, .09], [.2, .153, .094], [.29, .158, .098], [.35, .128, .1], [.383, .06, .1], [.405, 0, .1], [.4305, -.071, .1005]], [[-.16, .08, .10], [0, .105, .104], [.1, .133, .094], [.2, .153, .102], [.3, .168, .107], [.38, .153, .11], [.44, .11, .113], [.5, .05, .116], [.6075, -.062, .1205]]];
// where a point sits on its sleeve or leg: how far along, how far to the front, how far to the outside
const axis = L => { const p = new THREE.CatmullRomCurve3(L.map(q => new THREE.Vector3(...q)), false, 'centripetal').getSpacedPoints(30), t = p.map((_, i) => p[Math.min(i + 1, p.length - 1)].clone().sub(p[Math.max(i - 1, 0)]).normalize()), s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1])); const a = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3(), f = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return (x, y, z, o, k) => { const sg = z < 0 ? -1 : 1; let b = 1e9; a.set(x, y, z * sg); for (let i = 0; i < p.length - 1; i++) { d.subVectors(p[i + 1], p[i]); const u = Math.max(0, Math.min(1, q.subVectors(a, p[i]).dot(d) / d.lengthSq())), r = q.addScaledVector(d, -u).lengthSq(); if (r < b) { b = r; f.lerpVectors(t[i], t[i + 1], u).normalize(); f.crossVectors(Z, f); o[k] = s[i] + u * (s[i + 1] - s[i]); o[k + 1] = q.dot(f); o[k + 2] = q.z; } } }; };
let CAP = null; const capOf = c => { if (!CAP) { const r = raw('pilot'), m = new Map(), P = [], I = []; for (let k = 0; k < r.I.length; k += 3) if (r.t[r.I[k]] === 2) for (let j = 0; j < 3; j++) { const v = r.I[k + j]; let n = m.get(v); if (n === undefined) { m.set(v, n = P.length / 3); P.push(r.P[v * 3], r.P[v * 3 + 1], r.P[v * 3 + 2]); } I.push(n); } CAP = { P, I }; } return cap(c, CAP.P, CAP.I); };
// ---------- the heads: seven different people, from faces.js ----------
// how each one differs besides the shape: brow [how much, 0 heavy .. 1 fine], stubble, lip color, freckles, warmth in the cheeks, lash length in mm
export const FACE = [[.80, .10, .62, .30, .04, .34, 5.2], [1, .12, .55, .36, .05, .34, 6], [.86, 1, 0, .95, .34, .62, 8.6], [1, 0, .95, .34, .03, .32, 6.4], [.95, .92, 0, .90, .02, .50, 7.4], [.82, .22, .30, .42, .50, .72, 6], [.92, .06, .72, .30, 0, .10, 6]];
let FB = null; const faces = () => { if (FB) return FB; const b = Uint8Array.from(atob(B64F), c => c.charCodeAt(0)).buffer, { nv, ni, nr } = FD, R = nr.reduce((a, c) => a + c, 0), i16 = (o, n) => Float32Array.from(new Int16Array(b, o, n), v => v / 32000); let o = 0; const take = n => { const a = i16(o, n); o += n * 2; return a; }, ref = take(nv * 3), P = SKINS.map(() => take(nv * 3)), L = SKINS.map(() => take(R * 3)), I = new Uint16Array(b, o, ni); o += ni * 2; const A = SKINS.map(() => { const a = new Uint8Array(b, o, nv); o += nv; return a; }); return FB = { nv, ref, P, L, I, A, B: new Int8Array(b, o, nv) }; };
// Start decoding before the first material using the atlas is compiled.
export const prepareFaces = () => atlas().image.decode().catch(() => {});
let AT = null; const atlas = () => { if (AT) return AT; const im = new Image(); AT = new THREE.Texture(im); AT.flipY = false; AT.generateMipmaps = true; AT.minFilter = THREE.LinearMipmapLinearFilter; AT.anisotropy = 4; im.onload = () => { AT.needsUpdate = true; }; im.src = ATLAS; return AT; };
const EYE = [-.098, .7965, .0312];
// one mesh with skin, eyes and lashes. aRf is the same spot on the average head, so paint lands on the right part of every face; its fourth number is how far that point turns when the lids shut
function headGeo(c, ph) {
  const F = faces(), P = [...F.P[c]], R = [], T = [], C = [], I = [...F.I], q = new THREE.Color(SKINS[c]), lash = new THREE.Color(CREW[c][1]).multiplyScalar(.32), eye = new THREE.Color(CREW[c][7]), gr = (eye.r + eye.g + eye.b) / 3, Re = FD.R[c];
  for (let i = 0; i < F.nv; i++) { R.push(F.ref[i * 3], F.ref[i * 3 + 1], F.ref[i * 3 + 2], F.B[i] / 127); T.push(1, 0, .16 + .84 * Math.min(1, F.A[c][i] / 255 * 1.06) ** .72, ph); C.push(q.r, q.g, q.b); }
  scalp(c, P);
  const N = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return [...g.attributes.normal.array]; })();
  // eyeballs, with the clear dome over the iris standing out a little
  for (const s of [-1, 1]) { const n0 = P.length / 3, nr = 22, na = 36; for (let j = 0; j <= nr; j++) { const a = (j / nr) ** 1.25 * 1.75, r = Re - .00018 + .00055 * Math.max(0, 1 - (a * Re / .0068) ** 2) ** .8; for (let i = 0; i < na; i++) { const t = i / na * Math.PI * 2, n = [Math.cos(a), Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t)]; P.push(EYE[0] + n[0] * r, EYE[1] + n[1] * r, EYE[2] * s + n[2] * r); const b = .16 * Math.min(1, a * Re / .0045) * (a * Re < .0068 ? 1 : 0), m = new THREE.Vector3(n[0], n[1] * (1 + b), n[2] * (1 + b)).normalize(); N.push(m.x, m.y, m.z); R.push(n[0], n[1], n[2] * s, 0); T.push(6, 0, 1, ph); C.push(eye.r * .62 + gr * .38, eye.g * .62 + gr * .38, eye.b * .62 + gr * .38); if (j < nr) { const x = n0 + j * na + i, y = n0 + j * na + (i + 1) % na; I.push(x, x + na, y, y, x + na, y + na); } } } }
  // the dark of the mouth, just behind the lips
  { const o = FD.nr.slice(0, 4).reduce((a, b) => a + b, 0), n = FD.nr[4], n0 = P.length / 3; for (let i = 0; i < n; i++) for (const y of [-.0055, .0055]) { const e = 1 - .55 * Math.abs(i / (n - 1) * 2 - 1) ** 3; P.push(F.L[c][(o + i) * 3], F.L[c][(o + i) * 3 + 1] + y * e, F.L[c][(o + i) * 3 + 2]); N.push(1, 0, 0); R.push(0, 0, 0, 0); T.push(5, .5, .5, ph); C.push(.045, .012, .010); } for (let i = 0; i < n - 1; i++) { const k = n0 + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  // lashes: single curved hairs, rooted along the edge of each lid
  { let o = 0, sd = 41 + c * 17; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, len = FACE[c][6] / 1000; for (let e = 0; e < 4; e++) { const n = FD.nr[e], up = !(e & 1), s = e < 2 ? -1 : 1, p = Array.from({ length: n }, (_, i) => new THREE.Vector3(...F.L[c].subarray((o + i) * 3, (o + i) * 3 + 3))); o += n; const cv = new THREE.CatmullRomCurve3(p), M = up ? 58 : 30, ec = new THREE.Vector3(EYE[0], EYE[1], EYE[2] * s);
    for (let i = 0; i < M; i++) { const u = .16 + .82 * (i + .3 + .4 * rnd()) / M, b = cv.getPoint(u), f = b.clone().sub(ec).normalize(), ta = cv.getTangent(u), l = len * (up ? 1 : .52) * (.72 + .4 * rnd()) * (.55 + .55 * Math.sin(Math.PI * Math.min(1, u * .86 + .06)) + .18 * u), sp = (u - .5) * 1.1 * s + (rnd() - .5) * .22, d = f.clone().add(new THREE.Vector3(.35, up ? -.10 : -.62, sp)).normalize(), cu = new THREE.Vector3(0, up ? 1 : -.18, sp * .3), w = .000085 * (up ? 1 : .8), n0 = P.length / 3, bl = up ? -.66 * Math.sin(Math.PI * Math.min(.94, Math.max(.06, u))) ** .6 : 0; b.addScaledVector(f, up ? -.0001 : -.0003);
      for (let k = 0; k < 4; k++) { const t = k / 3, x = b.clone().addScaledVector(d, l * t * (1 - .25 * t * (up ? 1 : 0))).addScaledVector(cu, l * .78 * t * t), hw = w * (1 - .8 * t) * (1.25 - .25 * Math.min(1, k)); for (const m of k < 3 ? [-1, 1] : [0]) { P.push(x.x + ta.x * hw * m, x.y + ta.y * hw * m, x.z + ta.z * hw * m); N.push(f.x, f.y, f.z); R.push(0, 0, 0, bl); T.push(15, 0, t, ph); C.push(lash.r, lash.g, lash.b); } }
      I.push(n0, n0 + 1, n0 + 2, n0 + 1, n0 + 3, n0 + 2, n0 + 2, n0 + 3, n0 + 4, n0 + 3, n0 + 5, n0 + 4, n0 + 4, n0 + 5, n0 + 6); } } }
  return { P, N, C, T, R, I };
}
export const hairGeo = c => locks(c, CREW[c][1], 1.7 + c * 2.63);
export function crewGeo(c) {
  const [n, hr, sh, tr, so, jk, ac, ey] = CREW[c], r = raw(n), L = [0, SKINS[c], hr, sh, tr, so, ey, 0x07080a, 0x15171b, ac, jk, 0xe9ebee, 0x8f7a4a].map(h => new THREE.Color(h)), C = new Float32Array(r.nv * 3), T = new Float32Array(r.nv * 4), ph = 1.7 + c * 2.63;
  const R = new Float32Array(r.nv * 4), al = axis(ARM.lap), ar = c < 2 ? axis(ARM.grip) : al, lg = axis(LEG[c < 2 ? 1 : 0]);
  for (let i = 0; i < r.nv; i++) { const t = r.t[i], q = L[t], k = (r.a[i] / 255) ** .85, w = r.f[i], pc = (t === 3 || t === 4 || t === 10) && r.e[i] < 255 ? w >> 6 : 0; C[i * 3] = q.r; C[i * 3 + 1] = q.g; C[i * 3 + 2] = q.b; T[i * 4] = t; T[i * 4 + 1] = pc ? pc + (w & 63) / 64 : t === 10 ? 0 : w / 255 * (c < 2 ? 1 : .4); T[i * 4 + 2] = pc ? (r.a[i] / 255) ** 1.15 : k; T[i * 4 + 3] = ph;
    const [x, y, z] = r.P.subarray(i * 3, i * 3 + 3); if (pc === 2) (z > 0 ? ar : al)(x, y, z, R, i * 4); else if (pc === 3) lg(x, y, z, R, i * 4); R[i * 4 + 3] = pc ? r.e[i] * .0004 : 1; }
  const h = capOf(c), D = headGeo(c, ph), I0 = noCap(r), m = h.F.length, q = L[2], ct = Array.from({ length: m }, (_, i) => [c === TIGHT ? 14 : 2, h.F[i], 1, ph]).flat(), cc = Array.from({ length: m }, () => [q.r, q.g, q.b]).flat();
  const parts = [[r.P, Float32Array.from(r.N, v => v / 127), C, T, R, I0], [h.Q, h.N, cc, ct, null, h.I], [D.P, D.N, D.C, D.T, D.R, D.I]], np = r.nv + m + D.P.length / 3, A = [3, 3, 3, 4, 4].map(k => new Float32Array(np * k)), I = new Uint32Array(parts.reduce((a, p) => a + p[5].length, 0)); let o = 0, io = 0;
  for (const p of parts) { [3, 3, 3, 4, 4].forEach((k, j) => p[j] && A[j].set(p[j], o * k)); for (let i = 0; i < p[5].length; i++) I[io++] = p[5][i] + o; o += p[0].length / 3; }
  // the scan's own neck, under the collar, gets the same paint as the new head: its own place stands in for the average one
  for (let i = 0; i < r.nv; i++) if (r.t[i] === 1) { const y = r.P[i * 3 + 1], k = Math.max(0, Math.min(1, (y - .572) / .02)); if (y > .5 && k) { const x = A[0][i * 3] + .19, z = A[0][i * 3 + 2], f = 1 - .0035 * k / Math.max(.02, Math.hypot(x, z)); A[0][i * 3] = x * f - .19; A[0][i * 3 + 2] = z * f; } A[4].set([r.P[i * 3], r.P[i * 3 + 1], r.P[i * 3 + 2], 0], i * 4); }
  const g = new THREE.BufferGeometry(); ['position', 'normal', 'color', 'aTg', 'aRf'].forEach((k, j) => g.setAttribute(k, new THREE.BufferAttribute(A[j], j < 3 ? 3 : 4))); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
export function clothMat(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), V = `uniform float uT,uLife;attribute vec4 aTg,aRf;varying vec4 vTg;varying vec4 vRf;varying vec3 vPp,vRn,vVo;varying float vLk;float lfA;`;
  m.userData.U = U;
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, { uT: U.uT, uLife: U.uLife, uCr: U.uCr, uFill: U.uFill, uSks: { value: SKINS.map(h => new THREE.Color(h)) }, uAt: { value: atlas() }, uFa: { value: FACE.map(f => new THREE.Vector4(...f)) }, uBr: { value: CREW.map(c => new THREE.Color(c[1]).multiplyScalar(.42)) }, uWr: { value: WEAR.map(w => new THREE.Vector2(...w)) }, uFb: { value: FACE.map(f => new THREE.Vector2(f[4], f[5])) } });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCr;   // how far a hard landing has pushed the seat down: the feet stay on the floor\n' + V).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
#ifdef USE_SHADOWMAP
if((aTg.x>1.5&&aTg.x<2.5)||aTg.x>12.5)worldPosition.xyz+=normalize(mat3(modelMatrix)*objectNormal)*.014;   // hair: test the shadow a little outside, so strands do not speckle themselves
#endif`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vTg=aTg;vPp=position;vRn=normal;vRf=aRf;vVo=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;float lp=aTg.w,lb=sin(uT*1.35+lp)*.5+.5,ly=uT*.21+lp,lk=smoothstep(-.35,.55,sin(ly)+.5*sin(ly*2.3+1.7))-smoothstep(-.35,.55,sin(ly*.83+2.4)+.5*sin(ly*1.9));
vLk=lk*uLife;float hk=smoothstep(.635,.715,position.y)*uLife;lfA=(lk*.46+.035*sin(uT*.7+lp))*hk;float cA=cos(lfA),sA=sin(lfA);float bA=0.;if((aTg.x>.5&&aTg.x<1.5&&aRf.y>.5||aTg.x>14.5)&&aRf.w!=0.){float bp=fract(uT*.235+lp*.37);bA=1.06*aRf.w*uLife*smoothstep(0.,.012,bp)*(1.-smoothstep(.02,.042,bp));float cb=cos(bA),sb=sin(bA);objectNormal.xy=mat2(cb,sb,-sb,cb)*objectNormal.xy;}objectNormal.xz=mat2(cA,-sA,sA,cA)*objectNormal.xz;`).replace('#include <begin_vertex>', `#include <begin_vertex>
if(bA!=0.){float cb=cos(bA),sb=sin(bA);vec2 ec=vec2(-.098,.7965),bq=transformed.xy-ec;bq*=1.+.05*clamp(-bA*1.6,0.,1.);transformed.xy=ec+mat2(cb,sb,-sb,cb)*bq;}
{vec2 hp=vec2(-.185,0.);vec2 hq=transformed.xz-hp;transformed.xz=hp+mat2(cA,-sA,sA,cA)*hq;float ch=smoothstep(.22,.42,position.y)*(1.-smoothstep(.54,.62,position.y))*smoothstep(-.16,-.02,position.x)*(1.-smoothstep(.12,.2,position.x));transformed+=normalize(objectNormal)*ch*lb*.005*uLife;}
transformed.y+=uCr*(1.-smoothstep(-.12,.10,position.y))*smoothstep(.12,.30,position.x);`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT,uLife,uFill;uniform vec3 uSks[7];uniform vec4 uFa[7];uniform vec2 uFb[7];uniform sampler2D uAt;uniform vec3 uBr[7];vec3 uSk;varying vec3 vVo;varying vec4 vTg;varying vec3 vPp,vRn;varying vec4 vRf;varying float vLk;float pRg,pHt,pMt;uniform vec2 uWr[7];
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float lod(float a){return 1./(1.+pow(fwidth(a)*1.3,2.));}
float weave(vec2 p){return sin(p.x)*sin(p.y)*lod(p.x)*lod(p.y);}
// a line pressed into cloth, and a row of stitches: d is the distance to the line, s runs along it. Both fade out evenly when they get too small to see
float lo2(float a){return smoothstep(1.5,.45,fwidth(a));}
float gro(float d,float w){float a=max(w,fwidth(d)*.9);return exp(-d*d/(a*a))*w/a;}
float sti(float d,float s,float p){float a=fwidth(d)+2e-5,b=fwidth(s)/p,w=.00045,k=smoothstep(w+a*.7,w-a*.7,abs(d))*min(1.,w*2./max(a,1e-6)),f=abs(fract(s/p)-.5);return k*mix(smoothstep(.40,.34,f),.72,clamp(b*1.6-.3,0.,1.));}
float box(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float knit(vec2 p,float s){p/=s;float h=abs(fract(p.x)-.5),q=fract(p.y*1.15+h*1.1),L=lo2(p.x*6.283)*lo2(p.y*7.2);return (sin(3.1416*q)*(1.-pow(abs(h-.25)*4.,3.))-.5)*L;}
vec3 bumpN(vec3 vp,vec3 n,float h,float fd){vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
int tg=int(vTg.x+.5);int who=int(clamp((vTg.w-1.7)/2.63+.5,0.,6.));uSk=uSks[who];float fd=vTg.y,ao=vTg.z;pRg=.82;pHt=0.;pMt=0.;vec3 hd=vPp-vec3(-.168,.79,0.);float az=abs(hd.z);vec3 col=diffuseColor.rgb;vec3 an=abs(vRn);
vec2 sf=an.y>max(an.x,an.z)?vPp.xz:an.x>an.z?vPp.zy:vPp.xy;
if(tg==1){vec4 fa=uFa[who];vec2 fb=uFb[who];vec3 f=vRf.xyz;float z=abs(f.z),y=f.y,dk=1.-uSk.r;   // f: this spot on the average head. fa: brow, how fine it is, stubble, lip color. fb: freckles, warmth
 float n1=vn2(sf*46.),n2=vn2(sf*170.+7.),n3=vn2(sf*620.+3.);
 col*=mix(vec3(1.),vec3(1.035,.93,.90),.55*(n1-.35))*(.955+.06*n2+.035*n3);pRg=.60;
 if(y>.60){float fr=smoothstep(-.135,-.10,f.x);
  vec2 g=vec2((y-.7605)/.021,(z-.041)/.019);float ck=exp(-dot(g,g))*fr;col*=mix(vec3(1.),vec3(1.05,.78,.74),fb.y*ck*(.75+.5*n1));                        // cheeks
  g=vec2((y-.7600)/.0125,z/.0125);float ns=exp(-dot(g,g))*fr;col*=mix(vec3(1.),vec3(1.04,.80,.76),.42*ns);pRg-=.10*ns;                                     // tip of the nose
  g=vec2((y-.815)/.05,z/.045);pRg-=.07*exp(-dot(g,g))*fr*smoothstep(.80,.83,y);                                                                         // forehead shine
  col*=mix(vec3(1.),vec3(1.06,.76,.70),.40*smoothstep(.074,.084,z)*step(y,.835)*step(.735,y));                                                           // ears
  g=vec2((y-.7845)/.0075,(z-.031)/.016);col*=mix(vec3(1.),vec3(.90,.80,.84),.34*exp(-dot(g,g))*fr);                                                     // under the eyes
  g=vec2((y-.7505)/.0026,(z-.0092)/.0040);col*=1.-.72*exp(-dot(g,g))*fr*smoothstep(.25,-.25,vRn.y);                                                      // nostrils
  float yb=.748-.020*smoothstep(.018,.034,z)+.070*smoothstep(.034,.070,z)+.010*(n1-.5),bd=smoothstep(yb+.013,yb-.012,y)*smoothstep(.640,.676,y)*smoothstep(-.200,-.176,f.x),sn=vn2(vPp.zy*2300.+vPp.x*800.),sf2=lod(vPp.y*2300.);
  // lips
  vec2 lu=vec2(z*16000.,(.738-y)*16000.);vec3 L=vec3(0.);if(lu.x<512.&&lu.y>0.&&lu.y<512.&&fr>.5)L=texture2D(uAt,vec2(clamp(lu.x,3.,509.),512.+clamp(lu.y,3.,509.))/1024.).rgb;L*=smoothstep(505.,440.,lu.x)*smoothstep(6.,40.,lu.y)*smoothstep(506.,472.,lu.y);
  float lip=L.r;bd*=1.-lip;col*=mix(vec3(1.),mix(vec3(.66,.68,.72),vec3(.55,.53,.52),mix(.5,smoothstep(.35,.75,sn),sf2)),bd*fa.z*(.95+.35*n1)*(1.-.45*dk));
  col=mix(col,col*mix(vec3(.90,.66,.63),vec3(.86,.44,.46),fa.w),lip*(.42+.58*fa.w));col*=mix(1.,.86+.24*L.g,lip);col*=1.-.80*L.b;pRg=mix(pRg,.40-.06*fa.w,lip);pHt+=.00016*(L.g-.5)*lip*lod(sf.x*900.);
  // brows
  vec2 bu=vec2((z-.004)*16000.,(.832-y)*16000.);if(bu.x>0.&&bu.y>0.&&bu.y<512.&&bu.x<1024.&&fr>.2){vec3 b=texture2D(uAt,vec2(clamp(bu.x,3.,1021.),clamp(bu.y,3.,509.))/1024.).rgb;float bm=mix(b.r,b.g,fa.y);col=mix(col,col*mix(vec3(.62,.55,.52),vec3(.8),fa.y),b.b*fa.x*.55);col=mix(col,uBr[who],clamp(bm*fa.x*mix(1.15,1.75,fa.y),0.,1.)*.94);pHt+=.0001*bm;}
  // lids: the dark line at the lashes, the wet edge, a shade in the fold
  vec2 eu=vec2((z-.013)*12800.,(.819-y)*12800.);if(eu.x>0.&&eu.x<512.&&eu.y>0.&&eu.y<512.&&f.x>-.112){vec3 e=texture2D(uAt,(512.+clamp(eu,3.,509.))/1024.).rgb;float fm=smoothstep(.5,1.,fa.y);col=mix(col,vec3(.62,.27,.23)*(uSk.r*.9+.1),e.g*.62);pRg=mix(pRg,.22,e.g*.8);col*=mix(vec3(1.),mix(vec3(.92,.83,.81),vec3(.74,.60,.58),fm),e.b*.75);col=mix(col,vec3(.026,.016,.012),e.r*(.62+.33*fm));}
  // freckles
  if(fb.x>.1){vec2 q=vPp.zy*330.,i=floor(q);float d=1.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i+vec2(a,b),o=vec2(h2(c),h2(c+9.7));d=min(d,length(q-c-o)/(.16+.30*h2(c+3.1)));}g=vec2((y-.772)/.026,(z-.028)/.034);col*=mix(vec3(1.),vec3(.80,.62,.50),fb.x*smoothstep(1.,.45,d)*(.15+exp(-dot(g,g)))*fr*(1.-lip)*lod(q.x*3.));}
  // pores, and fine lines across the lips and forehead
  pRg=mix(1.,pRg,smoothstep(.22,.5,ao));float pn=vn2(sf*2900.)*lod(sf.x*2900.)+.6*vn2(sf*1500.)*lod(sf.x*1500.);pHt+=.000055*pn*(1.-lip);
 }else{col*=mix(vec3(1.),vec3(1.02,.86,.82),.35*vn2(sf*70.));}
}else if(tg==2){float sd=smoothstep(.45,.8,an.z),c1=hd.z*1500.,c2=(hd.x+hd.y*.28)*1500.,s1=vn2(vec2(c1,hd.x*70.+hd.y*50.)),s2=vn2(vec2(c2,hd.y*60.)),st=mix(s1,s2,sd),hq=dot(hd,vec3(22.,18.,0.)),b1=mix(vn2(vec2(c1*.22,hq)),vn2(vec2(c2*.22,hq)),sd);float ld=mix(lod(c1),lod(c2),sd);st=mix(.5,st,ld);
 float cov=smoothstep(.10,.62,fd+(st-.5)*.42);if(cov<.05+.10*b1)discard;col*=(.74+.46*st)*(.86+.28*b1);col=mix(uSk*(.95+.09*vn2(sf*260.)),col,cov);pHt=.00034*st*ld*cov+.0003*b1;pRg=mix(.56,.74-.1*st,cov);
}else if(tg==13){float id=floor(vTg.y),u=fract(vTg.y),s=vTg.z,L=lod(u*30.),a1=vn2(vec2(u*7.+id*3.7,s*2.2+id)),a2=mix(.5,vn2(vec2(u*24.+id*11.3,s*5.)),L);
 float lg=step(13.2,vTg.x);if(s>mix(.58,.90,lg)+mix(.44,.12,lg)*a1||min(u,1.-u)<.13*a2*smoothstep(.1,.5,s))discard;ao=1.;col*=(.62+.52*a2)*(.84+.32*a1)*mix(.72,1.,smoothstep(0.,.28,min(u,1.-u)));pHt=.00042*a2*L+.0002*a1;pRg=vTg.w>17.?.85:.64-.12*a2;
}else if(tg==14){float c1=mix(.5,vn2(sf*760.+9.*vn2(sf*300.)),lod(sf.x*760.)),c2=mix(.5,vn2(sf*1500.),lod(sf.x*1500.)),cov=smoothstep(.14,.60,fd+(c2-.5)*.5);if(cov<.06)discard;col*=.42+.95*c1*c2+.3*c1;col=mix(uSk*(.95+.09*vn2(sf*260.)),col,cov);pHt=(.0011*c1+.0005*c2)*cov;pRg=mix(.56,.9,cov);
}else if(tg==15){float dz=length(vViewPosition);if(vTg.z>smoothstep(2.6,1.1,dz)*1.02)discard;pRg=.5;ao=1.;
}else if(tg==6){float sg=vPp.z>0.?1.:-1.;vec3 e=normalize(vRf.xyz);e.z*=sg;float ph=vTg.w,k=floor(uT*.55+ph*3.),k2=fract(uT*.55+ph*3.);vec2 g0=vec2(h2(vec2(k,ph)),h2(vec2(ph,k)))-.5,g1=vec2(h2(vec2(k+1.,ph)),h2(vec2(ph,k+1.)))-.5,gz=mix(g0,g1,smoothstep(.0,.06,k2));vec3 gd=normalize(vec3(1.,-.045+gz.y*.09*uLife,(gz.x*.26+vLk*.10)*uLife));
 // the iris sits behind the clear dome, so it shifts a little with where you look from
 vec3 vd=normalize(vVo);vec3 e2=normalize(e+vd*-.0-(vd-e*dot(vd,e))*.085*smoothstep(.45,.2,acos(clamp(dot(e,gd),-1.,1.))));float r=acos(clamp(dot(e2,gd),-1.,1.))*.0166,aw=fwidth(r)+1e-6,an2=atan(e2.y-gd.y,e2.z-gd.z);
 float fi=vn2(vec2(an2*11.,r*500.))*.6+vn2(vec2(an2*26.,r*900.))*.4;vec3 ir=col*(.45+1.05*fi)*mix(1.55,.85,smoothstep(.0022,.0056,r));ir=mix(ir,ir*vec3(1.5,1.1,.7),.5*smoothstep(.0034,.0023,r));ir*=mix(1.,.20,smoothstep(.0050,.0060,r));ir*=.62+.55*smoothstep(-.004,.0045,(gd.y-e2.y)*.0166);
 vec3 sc=mix(vec3(.72,.70,.68),vec3(.66,.43,.39),smoothstep(.0085,.0145,abs(e.z)*.0166)*.65);sc=mix(sc,vec3(.66,.22,.18),.22*smoothstep(.62,.80,vn2(vec2(e.y*90.+3.*vn2(e.zy*60.),e.z*9.)))*smoothstep(.007,.012,abs(e.z)*.0166));
 col=mix(ir,sc,smoothstep(.0058-aw-.0003,.0058+aw+.0003,r));col=mix(vec3(.006),col,smoothstep(.0021-aw,.0021+aw,r));
 // shade from the lids and lashes
 float lt=.7990-.0042*pow((abs(vPp.z)-.0330)/.0125,2.),lb=.7906+.0022*pow((abs(vPp.z)-.0335)/.0125,2.);col*=mix(.30,1.,smoothstep(.0002,.0042,lt+.0012-vPp.y))*mix(.62,1.,smoothstep(-.0004,.0016,vPp.y-lb));pRg=.045;
}else if((tg==3||tg==4||tg==10)&&vTg.y>=1.){                       // real clothes: folds are in the shape, seams and weave are drawn here
 int pc=int(vTg.y),kind=int((tg==4?uWr[who].y:uWr[who].x)+.5);float sm=fract(vTg.y)*.0427,ed=vRf.w,u=vRf.x,fr=vRf.y,ou=vRf.z,rd=length(vRf.yz)+1e-5,ag=atan(ou,fr),nz=vn2(sf*38.);
 vec2 w2=pc==1?(an.z>an.x&&an.z>an.y?vPp.xy:vPp.zy):vec2(ag*.047,u);bool frt=pc==1&&vRn.x>.05;float s3=pc==1?atan(vPp.z,vPp.x+.18)*.15:ag*.047;
 if(tg==4){float ar=smoothstep(.02,.034,rd),sd=ou>0.?abs(fr):1.,ns=ou<0.?abs(fr):1.,wb=step(u,.30);
  if(kind==1){                                                     // jeans: twill, uneven dye, worn at the knee and along the thigh, thick orange thread
   float a=(sf.x+sf.y*.7)*5200.,tw=sin(a)*lo2(a),st=mix(.5,vn2(vec2(w2.x*2300.,w2.y*70.)),lo2(w2.x*2300.)),kn=exp(-pow((u-.52)/.085,2.))*smoothstep(-.02,.055,fr),th=smoothstep(.02,.07,fr)*smoothstep(.12,.24,u)*(1.-smoothstep(.55,.72,u));
   float wo=clamp(.62*kn+.42*th,0.,1.)*(.65+.7*nz);col=mix(col,col*1.55+vec3(.026,.030,.036),wo*.62);col*=.86+.18*st+.05*tw+.10*(nz-.5);pHt=.00012*tw+.00006*st;pRg=.93;
   float g=gro(sd,.0012)*ar+gro(ns,.0012)*ar,q=(sti(sd-.0045,u,.0042)*smoothstep(.12,.20,u)+sti(ns-.0040,u,.0042)+sti(ns-.0085,u,.0042))*ar;g+=gro(ed-.036,.0012)*wb;q+=(sti(ed-.0045,s3,.0042)+sti(ed-.0320,s3,.0042))*wb;
   col*=1.-.42*min(g,1.);col+=vec3(.10,.10,.11)*(gro(sd-.0062,.0016)+gro(ns-.0066,.002))*ar*.5;col=mix(col,vec3(.46,.23,.075),clamp(q,0.,1.)*.92);pHt+=-.0006*g+.0005*q;
  }else{float a=(sf.x+sf.y)*(kind==2?4600.:7000.),tw=sin(a)*lo2(a);pHt=.00010*tw;pRg=kind==2?.88:.80;col*=.95+.05*tw+.10*(nz-.5);
   float g=(gro(sd,.0011)+gro(ns,.0011))*ar;if(kind==2){float q=(sti(sd-.0042,u,.0034)*smoothstep(.12,.20,u)+sti(ns-.0042,u,.0034))*ar+(sti(ed-.004,s3,.0034)+sti(ed-.034,s3,.0034))*wb;col*=1.-.20*clamp(q,0.,1.);pHt+=.0002*q;}
   else{float cr=smoothstep(.0075,.0,abs(ou))*step(0.,fr)*ar*smoothstep(.16,.26,u);pHt+=.0011*cr;col*=1.+.10*gro(ou,.0016)*step(0.,fr)*ar*smoothstep(.16,.26,u);}
   g+=gro(ed-.036,.001)*wb;col*=1.-.38*min(g,1.);pHt-=.0005*g;
   if(who<2&&wb>.5&&ed<.031){float lt=vn2(sf*700.)*lo2(sf.x*700.);col=vec3(.012,.012,.014)*(.8+.5*lt);pRg=.38;pHt=.0011*smoothstep(0.,.0022,min(ed-.001,.031-ed))+.00008*lt;col+=vec3(.05)*(sti(ed-.0045,s3,.0045)+sti(ed-.0265,s3,.0045));}   // a black leather belt
  }
 }else if(kind==1||kind==2){                                       // sweaters: knitted loops, ribs at the neck, cuffs and hem
  float sz=kind==1?.0046:.0026,bw=pc==1&&vPp.y>.45?(kind==1?.021:.013):(kind==1?.046:.030),rb=smoothstep(bw+.0008,bw-.0008,ed),p=pc==1&&vPp.y>.45?atan(vPp.z,vPp.x+.19)*.072:s3,rw=kind==1?.0062:.0036,rl=.5+.5*cos(p/rw*6.283),L=lo2(p/rw*6.283),kt=knit(vec2(s3,w2.y),sz),hz=vn2(sf*420.)*lo2(sf.x*420.);
  col*=mix(.93+.26*kt+.10*(nz-.5)+.08*(hz-.5),mix(.86,.62+.44*rl,L),rb);pHt=mix((kind==1?.0007:.0003)*kt,(kind==1?.0011:.0006)*rl*L,rb)-.0007*gro(ed-bw,.0014);col*=1.-.30*gro(ed-bw,.0014);pRg=.95;
  float g=gro(sm,.0016);col*=1.-.32*g;pHt-=.0006*g;
 }else if(kind==0){                                                // the pilots' shirts: fine cotton, a placket with buttons, two pockets with flaps
  float w=sin(sf.x*4200.)*sin(sf.y*4200.)*lo2(sf.x*4200.)*lo2(sf.y*4200.);pHt=.00006*w;col*=.965+.02*w+.045*(nz-.5);pRg=.80;float g=gro(sm,.0009),q=sti(sm-.004,s3,.003);
  if(frt){float z=vPp.z,y=vPp.y,az2=abs(z);g+=gro(az2-.0165,.0008)*.8;q+=sti(az2-.0128,y,.003);vec2 b=vec2(z,mod(y-.262,.083)-.0415);float bd=length(b),aw=fwidth(bd);float bt=smoothstep(.0056+aw,.0056-aw,bd);
   vec2 pk=vec2(az2-.0815,y-.4260);float bx=box(pk,vec2(.0475,.0530),.007),ix=smoothstep(.0008,-.0008,bx);g+=gro(bx,.0010);q+=sti(bx+.0032,atan(pk.y,pk.x)*.05,.003)*ix;float fl=pk.y-(.0190+.0100*abs(pk.x)/.0475-.004),fi=step(bx,0.);g+=1.5*gro(fl,.0012)*fi;q+=sti(fl-.0034,pk.x,.003)*fi;pHt+=.0009*smoothstep(.0012,-.0012,bx)+.0009*smoothstep(-.0010,.0010,fl)*fi;
   float b2=length(pk-vec2(0.,.0225));bt=max(bt,smoothstep(.0050+aw,.0050-aw,b2));col*=1.-.30*gro(bd-.0062,.0011)-.3*gro(b2-.0056,.0011)*fi;col=mix(col,vec3(.66,.66,.64)*(.8+.4*smoothstep(-.004,.004,b.y)),bt);pRg=mix(pRg,.32,bt);}
  float cf=pc==2?1.:0.;g+=gro(ed-.052,.001)*cf;q+=sti(ed-.049,s3,.003)*cf+sti(ed-.004,s3,.003)*cf;col*=1.-.26*min(g,1.);col*=1.-.10*clamp(q,0.,1.);pHt+=-.0005*g+.00015*q;
 }else{                                                            // jackets: a bomber with ribbed cuffs and hem, or cotton with double stitching
  bool bm=kind==3;float rbz=bm?.047:.0,hm=pc==2||vPp.y<.34?1.:0.,z=vPp.z,y=vPp.y;float zz1=abs(z);
  float a=(sf.x+sf.y*.8)*(bm?5200.:3300.),tw=sin(a)*lo2(a);pHt=(bm?.00004:.00016)*tw;col*=.96+.05*tw+.10*(nz-.5);pRg=bm?.58:.90;
  float g=gro(sm,.0013),q=bm?sti(sm-.0045,s3,.0034):sti(sm-.0040,s3,.0042)+sti(sm-.0100,s3,.0042);
  if(frt){if(bm){vec2 d=normalize(vec2(.040,-.075)),p=vec2(zz1-.100,y-.318);float al=dot(p,d),ac=p.x*d.y-p.y*d.x,in1=smoothstep(.0,.002,al)*smoothstep(.0980,.0960,al),wl=box(vec2(al-.048,ac),vec2(.0500,.0085),.002);g+=1.9*gro(ac,.0014)*in1+gro(wl,.0010);q+=sti(abs(ac)-.0100,al,.0034)*in1;pHt+=.0010*smoothstep(.001,-.001,wl);}
   else{vec2 p=vec2(zz1-.108,y-.302);float bx=box(p,vec2(.0440,.0500),.010),fi=step(bx,0.);g+=gro(bx,.0014);q+=(sti(bx+.0036,atan(p.y,p.x)*.05,.0042)+sti(bx+.0092,atan(p.y,p.x)*.045,.0042))*fi;float fl=p.y-.0210;g+=1.4*gro(fl,.0014)*fi;q+=sti(fl-.0040,p.x,.0042)*fi;pHt+=.0011*smoothstep(.0014,-.0014,bx)+.0009*smoothstep(-.001,.001,fl)*fi;g+=gro(y-.470,.0012);q+=sti(y-.4745,z,.0042);}}
  if(!bm){g+=gro(ed-.030,.0012)*hm;q+=(sti(ed-.0045,s3,.0042)+sti(ed-.0265,s3,.0042))*hm;}
  col*=1.-.34*min(g,1.3);col=mix(col,col*(bm?1.32:1.5)+.01,clamp(q,0.,1.)*.75);pHt+=-.0007*g+.0003*q;
  if(bm&&hm>.5){float rb=smoothstep(rbz+.0008,rbz-.0008,ed),L=lo2(s3/.0052*6.283),rl=.5+.5*cos(s3/.0052*6.283);col=mix(col,diffuseColor.rgb*.62*mix(.80,.50+.52*rl,L),rb);pHt=mix(pHt,.0011*rl*L,rb)-.0008*gro(ed-rbz,.0016);pRg=mix(pRg,.95,rb);}
 }
 col*=mix(.80,1.,smoothstep(.0,.0012,ed));
}else if(tg==3){float w=weave(vec2(sf.x,sf.y)*3000.);pHt=.00022*w;col*=.95+.06*w+.08*(vn2(sf*55.)-.5);pRg=.9;if(fd>.5){col*=.985;pRg=.72;pHt*.5;}
}else if(tg==4){float a=(sf.x+sf.y)*3600.,w=sin(a)*lod(a);pHt=.00018*w;col*=.93+.08*w+.10*(vn2(sf*40.)-.3);pRg=.88;
}else if(tg==5){pRg=fd>.75?.36:fd>.4?.72:.86;col*=.94+.12*vn2(sf*90.);pHt=(fd>.75?.00005:.00012)*vn2(sf*(fd>.75?900.:2200.));
}else if(tg==11){pRg=.75;col*=.92;
}else if(tg==10){{float w=weave(sf*2400.);pHt=.00028*w;col*=.94+.07*w+.12*(vn2(sf*48.)-.5);pRg=.78;}
}else if(tg==9){if(fd>.5){float a=(sf.x+sf.y)*1700.,w=sin(a)*lod(a);pHt=.0001*w;col*=1.+.35*smoothstep(.2,.6,w);pRg=.5;}else{float a=vPp.y*2600.,w=sin(a)*lod(a);pHt=.0005*w;pMt=.9;pRg=.35;}
}else if(tg==8){float w=weave(sf*vec2(2600.,2600.));pHt=.0002*w;col*=1.+.14*w;pRg=.62;
}else if(tg==7){pRg=.05;col*=.5+1.6*smoothstep(.012,-.02,hd.y);
}else if(tg==12){pMt=1.;pRg=.28;}
diffuseColor.rgb=col*mix(ao,1.,tg==6?1.:0.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pRg;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pMt;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(pHt!=0.)normal=bumpN(-vViewPosition,normal,pHt,faceDirection);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uFill;if(tg==1||tg==2||tg==14){float fz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5);totalEmissiveRadiance+=vec3(.34,.10,.06)*fz*(.12+uFill*.5)*ao*uSk.r*(tg==1?1.:1.-smoothstep(.10,.55,vTg.y));}').replace('#include <opaque_fragment>', 'if(tg==1){vec3 sq=vPp;float mo=sin(sq.x*211.+2.*sin(sq.y*173.))*sin(sq.y*193.+2.*sin(sq.z*229.))+.5*sin(sq.z*97.+2.*sin(sq.x*83.))*sin(sq.y*71.+1.7);vec3 al=max(diffuseColor.rgb,vec3(.004)),dl=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;float li=dot(dl/al,vec3(.3333)),nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=dl*(mix(vec3(1.13,.90,.82),vec3(1.),smoothstep(.10,.70,li))*(vec3(1.)+mo*vec3(.030,-.045,-.040))-1.)+al*vec3(.050,.016,.010)*exp(-li*2.4)+vec3(1.,.88,.80)*pow(1.-nv,4.)*.09*min(li,1.);}\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'people8'; return m;
}
// what lies on the chest breathes with it: the same swell as the cloth above, for the belts and the tie. ph is the phase of the person who wears it
export function breathing(m, U, who) {
  const ph = (1.7 + who * 2.63).toFixed(3);
  m.onBeforeCompile = q => { q.uniforms.uT = U.uT; q.uniforms.uLife = U.uLife; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uLife;').replace('#include <begin_vertex>', `#include <begin_vertex>
{float ch=smoothstep(.22,.42,position.y)*(1.-smoothstep(.54,.62,position.y))*smoothstep(-.16,-.02,position.x)*(1.-smoothstep(.12,.2,position.x));transformed+=normalize(objectNormal)*ch*(sin(uT*1.35+${ph})*.5+.5)*.0052*uLife;}`); }; m.customProgramCacheKey = () => 'breath' + ph; return m;
}
