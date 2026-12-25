// Moving air, and the path the pull takes through the machine.
import { THREE, TAU, clamp, lerp, rng } from './kit.js';
import { YU, YL, PX, PY, LOCK, R, flexU } from './craft.js';
// Ribbons of light that always face the camera: from the Silent Lab.
export function ribbons(L, o = {}) {
  const P = [], N = [], S = [], Q = [], C = [], I = []; let b = 0; for (const l of L) { const n = l.p.length; let len = 0; for (let i = 0; i < n; i++) { const a = l.p[i], e = l.p[Math.min(n - 1, i + 1)], d = l.p[Math.max(0, i - 1)]; if (i) len += Math.hypot(a[0] - d[0], a[1] - d[1], a[2] - d[2]); const c = typeof l.c === 'function' ? l.c(i / (n - 1), a) : l.c; for (const s of [-1, 1]) { P.push(...a); N.push(e[0] - d[0], e[1] - d[1], e[2] - d[2]); S.push(s * (l.w || 1)); Q.push(len, l.s || 1, l.o || 0); C.push(...c); } if (i < n - 1) I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); b += 2; } }
  const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); A('position', P, 3); A('dirv', N, 3); A('side', S, 1); A('q', Q, 3); A('col', C, 3); g.setIndex(I);
  const u = { uT: { value: 0 }, uW: { value: 1 }, uR: { value: new THREE.Vector2(1280, 760) }, uA: { value: 1 }, uLn: { value: o.len ?? 1.2 }, uC: { value: new THREE.Vector3(1, 1, 1) }, uF: o.bend ? flexU.uF : { value: new THREE.Vector2() } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: 2, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 dirv,q,col;attribute float side;uniform float uW;uniform vec2 uR,uF;varying vec3 vC,vQ;varying float vS;vec3 bn(vec3 p){float r=length(p.xz);p.y+=uF.x*r+uF.y*r*r/4.8;return p;}void main(){vC=col;vQ=q;vS=sign(side);vec4 a=projectionMatrix*modelViewMatrix*vec4(bn(position),1.),b=projectionMatrix*modelViewMatrix*vec4(bn(position+normalize(dirv+1e-5)*.05),1.);vec2 d=(b.xy/b.w-a.xy/a.w)*uR;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);a.xy+=vec2(-d.y,d.x)*side*uW/uR*a.w*2.;gl_Position=a;
#include <logdepthbuf_vertex>
}`, fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uT,uA,uLn;uniform vec3 uC;varying vec3 vC,vQ;varying float vS;void main(){
#include <logdepthbuf_fragment>
float w=fract(vQ.x/uLn-uT*vQ.y+vQ.z);float p=smoothstep(.45,1.,w);float e=1.-vS*vS;gl_FragColor=vec4(vC*uC*(.28+1.7*p*p)*pow(max(e,0.),.8),uA);}` });
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 8; e.userData.kind = 'fx'; e.u = u; return e;
}
const line = (pts, n = 26) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .12); return c.getPoints(n).map(p => [p.x, p.y, p.z]); };
// rotors, still post, thrust bearing, four struts, four corner locks, spreader, cargo
export function loadPath(spin) {
  const L = [], bl = [1, 0].map(up => { const q = []; for (const z of [1, -1]) for (let k = 0; k < 2; k++) q.push({ p: line([[.02, .03, z * 4.5], [.01, .03, z * 2.4], [0, .05, z * .7], [0, .02, z * .12]], 34), c: up ? [2.2, 1.15, .25] : [.2, 1.3, 2.1], w: 1.8 + k, s: .5, o: z * .21 + k * .4 }); const m = ribbons(q, { len: .9, bend: 1 }); spin[up ? 0 : 1].add(m); return m; });
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = .03; L.push({ p: line([[Math.cos(a) * r, YU, Math.sin(a) * r], [Math.cos(a) * r, YL, Math.sin(a) * r], [Math.cos(a) * r, 3.0, Math.sin(a) * r]], 40), c: i % 2 ? [2.3, 1.2, .3] : [.3, 1.5, 2.2], w: 2.6, s: .7, o: i * .17 }); }
  LOCK.forEach(([x, z], i) => { for (let k = 0; k < 3; k++) { const j = (k - 1) * .012; L.push({ p: line([[x * .05 + j, 3.0, z * .05], [x * .18 + j, 2.9, z * .2], [x + j, 2.36, z], [x + j, 2.2, z]], 30), c: [2.3, 1.5, .7], w: 2.6, s: .7, o: i * .23 + k * .3 }); } L.push({ p: line([[x, 2.2, z], [x * .96, 2.12, z], [x * .9, 2.02, z * .9], [x * 1.78, 1.76, z * 1.92]], 24), c: [2.4, 1.7, .9], w: 2.6, s: .7, o: i * .31 }); });
  const m = ribbons(L, { len: .9 }); return [m, ...bl];
}
// Air through two rotors. Every streak is worked out in the graphics card from its own seed and the age it has reached.
export function wake(n = 5200) {
  const r = rng(77), A = new Float32Array(n * 2 * 4), E = new Float32Array(n * 2), P = new Float32Array(n * 2 * 3); for (let i = 0; i < n; i++) { const k = i < n * .4 ? 0 : i < n * .8 ? 1 : 2, q = [k === 2 ? Math.sqrt(r()) * .98 : Math.sqrt(.02 + .98 * r()), r() * TAU, r(), k]; for (let j = 0; j < 2; j++) { A.set(q, (i * 2 + j) * 4); E[i * 2 + j] = j; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('sd', new THREE.BufferAttribute(A, 4)); g.setAttribute('en', new THREE.BufferAttribute(E, 1));
  const u = { uT: { value: 0 }, uV: { value: 0 }, uI: { value: 8 }, uP: { value: 0 }, uG: { value: 0 }, uA: { value: 0 }, uAl: { value: 0 }, uD: { value: 1 } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 sd;attribute float en;uniform float uT,uV,uI,uP,uG,uAl;varying vec4 vC;
vec3 at(float age,float k,float r0,float a0){
 if(k>1.5){float sp=uV*.6+7.+uP*16.;float d=age*sp;float rr=.6*r0*(1.-.12*smoothstep(0.,1.2,d)+.05*max(0.,d-2.));float a=a0+1.9*exp(-d*.35)*d;return vec3(${PX.toFixed(2)}-d,${PY.toFixed(2)}+rr*cos(a)+d*uAl*.2,rr*sin(a));}
 float y0=k<.5?${YU.toFixed(3)}:${YL.toFixed(3)},h=.864,R=${R.toFixed(1)};
 float w=uI*(1.+.85*tanh(age*uI/R));float z=age*w;float con=1.-.2*tanh(1.5*z/R);float rr=r0*R*con;
 float sw=k<.5?1.:-1.;float tw=k<.5?.55*min(z,h)/h+.12*(1.-exp(-max(0.,z-h)*.5)):-.5*(1.-exp(-z*1.2))*exp(-z*.35);
 float a=a0+sw*abs(tw)*(1.4-.5*r0);float fl=y0-z,gr=uG+.12;float x=0.;
 if(fl<gr+1.2){float o=gr+1.2-fl;fl=gr+1.2*exp(-o/1.2);rr+=o*.85;}
 vec3 p=vec3(rr*sin(a),fl,rr*cos(a));p.x-=uV*age*(.82+.18*r0);return p;}
void main(){float k=sd.w,life=k>1.5?1.1:1.9;float ph=fract(uT/life+sd.z);float age=ph*life;float st=k>1.5?.028:.045;vec3 p=at(max(0.,age-en*st),k,sd.x,sd.y);
 float f=smoothstep(0.,.06,ph)*(1.-smoothstep(.55,1.,ph));float z=max(0.,(k<.5?${YU.toFixed(3)}:${YL.toFixed(3)})-p.y);vec3 up=vec3(1.5,.72,.12),lo=vec3(.1,.95,1.6),mx=vec3(.45,.62,.85);vec3 c=k>1.5?vec3(.95,.45,1.6):mix(k<.5?up:lo,mx,smoothstep(.6,2.6,z));
 vC=vec4(c,f*(1.-.75*en)*(k>1.5?step(.02,uP):1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
#include <logdepthbuf_vertex>
}`, fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uA,uD;varying vec4 vC;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(vC.rgb*uD,vC.a*uA);}` })); m.frustumCulled = false; m.renderOrder = 6; m.userData.kind = 'fx'; m.u = u; return m;
}
export function person() { // 6 ft figure, for scale
  const s = new THREE.Shape(), q = (x, y) => [x, y]; const R0 = [q(.07, 0), q(.16, 0), q(.16, .05), q(.13, .08), q(.14, .5), q(.17, .86), q(.185, 1.0), q(.2, .86), q(.24, .84), q(.27, 1.1), q(.265, 1.34), q(.23, 1.46), q(.12, 1.52), q(.065, 1.55), q(.07, 1.6)]; s.moveTo(0, .84); s.lineTo(.02, .8); for (const p of R0) s.lineTo(...p); s.absellipse(0, 1.705, .098, .125, -.75, Math.PI + .75, false); for (const p of [...R0].reverse()) s.lineTo(-p[0], p[1]); s.lineTo(-.02, .8); s.lineTo(0, .84);
  const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .05, bevelSegments: 4, curveSegments: 20 }); g.translate(0, 0, -.025); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x9fb4cc, metalness: .1, roughness: .3, transparent: true, opacity: .82, clearcoat: 1 })); m.castShadow = true; return m;
}
// ---------- round two: coolant, the air through the radiator, fuel and hot gas ----------
const HY = 3.935, HX = -.05, arc = (r, a0, a1, y = HY - .02, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [HX + Math.cos(a) * r, y, Math.sin(a) * r]; });
export function coolant() {
  const hot = [2.8, .55, .16], mid = [2.0, .9, .35], cold = [.2, 1.25, 2.5], warm = [2.4, 1.3, .25], blue = [.2, 1.5, 1.7], mix = (a, b) => u => a.map((v, i) => lerp(v, b[i], u)), L = [], add = (p, c, w = 2.6, s = .6, o = 0) => L.push({ p: line(p, 60), c, w, s, o }), H = Math.PI / 2, M = .4885, W = .65;
  for (const k of [0, .5]) { // out through the left arm, round both halves of the wheel, back through the right one. Motors have the inner core, batteries and computers the outer one
    add([[.27, 3.46, .10], [.24, 3.62, .115], [.1, 3.82, .125], [HX + .022, HY - .012, .15], [HX + .02, HY, .22], [HX + .018, HY, .43]], () => hot, 3, .6, k); for (const d of [1, -1]) add(arc(M, H, H + d * Math.PI, HY - .004, 30), mix(hot, cold), 3, .6, k + .3); add([[HX + .018, HY, -.43], [HX + .02, HY, -.22], [HX + .022, HY - .012, -.15], [-.15, 3.82, -.125], [-.27, 3.64, -.115], [-.30, 3.5, -.09], [-.312, 3.36, -.07]], () => cold, 3, .6, k);
    add([[.5, 2.97, .27], [.44, 2.985, .24], [.44, 3.12, .16], [.35, 3.4, .055], [.262, 3.62, .04], [.2, 3.74, .07], [.11, 3.84, .108], [HX, HY - .035, .118], [HX - .006, HY, .2], [HX - .008, HY, .607]], () => warm, 2.6, .6, k + .1); for (const d of [1, -1]) add(arc(W, H, H + d * Math.PI, HY - .004, 34), mix(warm, blue), 2.8, .6, k + .4); add([[HX - .008, HY, -.607], [HX - .01, HY, -.2], [HX - .02, HY - .035, -.112], [-.22, 3.7, -.085], [-.34, 3.4, -.05], [-.44, 3.14, -.15], [-.40, 3.03, -.23], [-.345, 2.985, -.262]], () => blue, 2.6, .6, k); add([[-.345, 2.985, -.262], [0, 2.99, -.272], [.45, 2.99, -.272], [.60, 2.985, -.265], [.605, 3.0, -.21], [.60, 3.012, -.14], [.615, 3.014, -.085]], () => blue, 2.4, .6, k + .3); add([[.745, 3.014, -.085], [.80, 3.0, -.088], [.88, 2.95, -.098], [.945, 2.89, -.106], [1.0, 2.873, -.1165], [1.2, 2.873, -.1165], [1.39, 2.873, -.1175], [1.449, 2.873, -.102], [1.452, 2.873, 0], [1.449, 2.873, .102], [1.39, 2.873, .1175], [1.2, 2.873, .1165], [1.0, 2.873, .1165], [.945, 2.89, .110], [.88, 2.95, .13], [.80, 3.0, .19], [.70, 3.0, .235], [.605, 2.985, .265]], mix(blue, [1.6, 1.3, .7]), 2.6, .6, k); add([[.60, 2.985, .265], [.2, 2.99, .272], [-.345, 2.99, .27]], mix([1.6, 1.3, .7], warm), 2.4, .6, k + .1);
  }
  const m = ribbons(L, { len: .55 }); return m;
}
export function wireFlow(W) { return ribbons(W.flatMap((p, i) => [0, .5].map(k => ({ p: line(p, 44), c: () => [3, 1.2, .22], w: 2.7, s: 1.3, o: k + i * .137 }))), { len: .4 }); } // power leaving the rails for every part
export function genFlow() { // fuel in amber, power in blue
  const L = []; for (const s of [1, -1]) for (const k of [0, .5]) { L.push({ p: line([[-.32, 2.73, s * .515], [-.40, 2.8, s * .475], [-.60, 2.93, s * .36], [-.9, 3.1, s * .2], [-1.1, 3.2, s * .08], [-1.13, 3.215, s * .06]], 50), c: () => [2.6, 1.5, .2], w: 2.6, s: .5, o: k }); L.push({ p: line([[-.6, 3.24, s * .05], [-.45, 3.14, s * .1], [-.4, 3.03, s * .18]], 40), c: () => [.3, 1.3, 2.8], w: 2.8, s: 1.3, o: k }); } return ribbons(L, { len: .5 });
}
function streaks(n, body, seed = 5) {
  const r = rng(seed), A = new Float32Array(n * 8), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = [r(), r() * TAU, r(), r() < .5 ? -1 : 1]; for (let j = 0; j < 2; j++) { A.set(q, (i * 2 + j) * 4); E[i * 2 + j] = j; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('sd', new THREE.BufferAttribute(A, 4)); g.setAttribute('en', new THREE.BufferAttribute(E, 1));
  const u = { uT: { value: 0 }, uV: { value: 0 }, uI: { value: 8 }, uA: { value: 0 }, uH: { value: 1 }, uD: { value: 1 } }, m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 sd;attribute float en;uniform float uT,uV,uI,uH;varying vec4 vC;
${body}
#include <logdepthbuf_vertex>
}`, fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uA,uD;varying vec4 vC;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(vC.rgb*uD,vC.a*uA);}` })); m.frustumCulled = false; m.renderOrder = 7; m.userData.kind = 'fx'; m.u = u; return m;
}
// blue air drops in from above, picks up the heat and leaves red
export const haloAir = () => streaks(1500, `vec3 at(float z){float r=sqrt(mix(.17,.515,sd.x));vec3 p=vec3(${HX}+r*cos(sd.y),${HY}+z,r*sin(sd.y));float up=max(0.,z),dn=max(0.,-z);p.x+=uV*(up*.035)-uV*dn*.05;p.xz*=1.+dn*.18+up*.1;return p;}
void main(){float life=.9,ph=fract(uT*(.75+.5*fract(sd.z*7.))/life+sd.z),z=mix(1.05,-1.5,ph);vec3 p=at(z+en*.07);float f=smoothstep(0.,.15,ph)*(1.-smoothstep(.6,1.,ph)),w=step(.47,sd.x);vec3 c=mix(vec3(.12,.75,1.7),mix(vec3(2.4,.62,.14),vec3(1.5,.8,.6),w)*uH,smoothstep(.05,-.12,z));vC=vec4(c,f*(.95-.7*en));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);`, 21);
// turbine exhaust: out to both sides, then swept down and back by the wash
export const plume = () => streaks(900, `vec3 at(float a){float s=sd.w,r=.06*sqrt(sd.x)+a*.16*sd.x;vec3 d=vec3(-.66,0.,s*.752);float q=2.6*(1.-exp(-a*3.2));vec3 p=vec3(-1.80,3.35,s*.40)+d*q;p+=vec3(cos(sd.y)*r*.6,sin(sd.y)*r,cos(sd.y)*r*.6);p.x-=uV*a*.8;p.y-=uI*a*.55*(1.-exp(-a*4.));return p;}
void main(){float life=.8,ph=fract(uT*1.1/life+sd.z),a=ph*life;vec3 p=at(max(0.,a-en*.02));float f=smoothstep(0.,.03,ph)*(1.-smoothstep(.25,1.,ph));vec3 c=mix(vec3(3.,1.1,.25),vec3(.5,.42,.4),smoothstep(0.,.3,ph));vC=vec4(c,f*(.55-.45*en));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);`, 31);
// three radio links: up to Starlink, across to a cell tower, down to the controller
// Air over the stub wings and round the pod, for the Power area. Drawn in the aircraft's own frame: the air comes from the nose and leaves past the tail.
export function shapeAir() { const W = [], Pd = [], cw = [.45, 1.5, 2.5], cp = [1.5, 1.75, 2.1];
  for (const s of [1, -1]) for (const z of [.8, 1.3, 1.8]) for (const o of [0, .5]) { // over the top of each stub wing, then turned down behind it: that turning is the lift
    W.push({ p: line([[1.7, 2.98, s * z], [.6, 2.99, s * z], [.17, 3.04, s * z], [-.08, 3.09, s * z], [-.34, 3.03, s * z], [-.9, 2.9, s * z], [-1.9, 2.7, s * z]], 40), c: cw, w: 2, s: 1.1, o: o + z * .21 });
    W.push({ p: line([[1.7, 2.9, s * z], [.6, 2.9, s * z], [.17, 2.89, s * z], [-.1, 2.87, s * z], [-.36, 2.88, s * z], [-.9, 2.8, s * z], [-1.9, 2.62, s * z]], 40), c: cw, w: 1.4, s: 1.1, o: o + .25 + z * .21 }); }
  for (const s of [1, -1]) for (const [y, o0] of [[.95, 0], [1.5, .3]]) for (const o of [0, .5]) { const t = y - 1.235; // round the pod's sides, closing behind its tail
    Pd.push({ p: line([[3.7, 1.2 + t * .3, s * .22], [2.75, 1.2 + t * .5, s * .3], [2.38, 1.2 + t * .7, s * .46], [2.05, 1.2 + t * .85, s * .78], [1.67, y, s * 1.02], [1.28, y, s * 1.1], [-1.28, y, s * 1.1], [-1.95, 1.205 + t, s * .95], [-2.65, 1.245 + t * .75, s * .66], [-3.25, 1.285 + t * .45, s * .38], [-3.7, 1.3 + t * .25, s * .2], [-4.7, 1.33 + t * .2, s * .14]], 64), c: cp, w: 2, s: 1, o: o + o0 }); }
  for (const z of [0, .55, -.55]) for (const o of [0, .5]) Pd.push({ p: line([[3.7, 1.15, z * .3], [2.75, 1.1, z * .4], [2.38, .95, z * .5], [2.05, .73, z * .7], [1.67, .58, z], [1.28, .53, z], [-1.28, .53, z], [-1.95, .625, z * .9], [-2.65, .825, z * .6], [-3.25, 1.035, z * .3], [-3.7, 1.2, z * .15], [-4.7, 1.3, z * .1]], 64), c: cp, w: 2, s: 1, o: o + Math.abs(z) * .3 }); // and under its belly
  return [ribbons(W, { len: 1.5 }), ribbons(Pd, { len: 1.9 })].map(m => { m.visible = false; return m; }); }
export function beams() { const SKY = [.355, 5.572, 0], NOSE = [1.15, 3.36, 0], mk = (b, col, A) => { const m = ribbons([0, .33, .66].map(o => ({ p: line([A, [(A[0] + b[0]) * .5, (A[1] + b[1]) * .5, b[2] * .5], b], 50), c: () => col, w: 2.6, s: 1.2, o })), { len: 2.2 }); m.visible = false; return m; }; return [mk([3.5, 26, -5], [.4, 1.4, 3], SKY), mk([-20, 7, -16], [2.6, 1.3, .3], NOSE), mk([11, 1.4, 8], [.4, 2.4, 1], NOSE)]; }
