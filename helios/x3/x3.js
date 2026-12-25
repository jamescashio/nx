// Aero-X3: seven seats, six lift fans that close into a laminar wing and body, one ring fan on the tail. Metres, +X nose, +Z right wing.
import { THREE, Kit, TAU, D2R, clamp, lerp, sstep, ctex, loftGeo, wingGeo, mirrorZ, nlf, blurMap } from './kit.js';
import { FANS } from './aero.js';
export const PAINTS = { pearl: ['Pearl white', 0xf4f6f8, .12, .3], black: ['Solid black', 0x0b0c0f, .2, .22], red: ['Deep red', 0xa30d1c, .35, .28], blue: ['Deep blue', 0x0f3484, .4, .28], silver: ['Quicksilver', 0x9ea4ab, .75, .28], steel: ['Brushed steel', 0xc4c8cc, 1, .36] };
export const H = [[6.0, 1.36, .015, .015, 2, .015], [5.96, 1.362, .085, .09, 2, .085], [5.84, 1.37, .165, .175, 2, .16], [5.6, 1.39, .29, .31, 2.03, .27], [5.15, 1.435, .465, .5, 2.08, .42], [4.4, 1.5, .68, .73, 2.15, .6], [3.3, 1.55, .9, .9, 2.2, .76], [2.0, 1.58, 1.02, .98, 2.25, .85], [.6, 1.6, 1.05, 1.0, 2.25, .88], [-.8, 1.62, 1.0, .96, 2.2, .84], [-2.1, 1.66, .86, .84, 2.15, .74], [-3.3, 1.71, .68, .67, 2.1, .6], [-4.4, 1.76, .47, .47, 2.05, .43], [-5.4, 1.8, .27, .27, 2, .25], [-6.2, 1.82, .1, .1, 2, .1]];
export const W = [[2.15, 1.17, .55, 3.95, .115], [1.72, 1.185, .93, 3.2, .128], [1.36, 1.205, 1.2, 2.55, .142], [1.22, 1.225, 1.55, 2.24, .15], [1.17, 1.35, 4.25, 2.11, .15], [1.0, 1.41, 5.3, 1.72, .14], [.5, 1.6, 8.0, .9, .12], [.1, 1.72, 8.75, .5, .11], [-.35, 1.95, 9.05, .22, .1]];
// the same catmull sections the hull loft uses, as a function of x
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function sect(x) { let k = 0; while (k < H.length - 2 && H[k + 1][0] > x) k++; const A = H[Math.max(0, k - 1)], B = H[k], C = H[k + 1], E = H[Math.min(H.length - 1, k + 2)], t = clamp((B[0] - x) / (B[0] - C[0])), g = j => cr(A[j], B[j], C[j], E[j], t); return { y: g(1), t: Math.max(.02, g(2)), w: Math.max(.02, g(3)), e: g(4), b: Math.max(.02, g(5)) }; }
export const bodyY = (x, z, up) => { const s = sect(x), q = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / s.w), s.e)), 1 / s.e); return up ? s.y + s.t * q : s.y - s.b * q; };
export function wingAt(z) { z = Math.abs(z); if (z < W[0][2] || z > W[W.length - 1][2]) return null; let k = 0; while (k < W.length - 2 && W[k + 1][2] < z) k++; const t = (z - W[k][2]) / (W[k + 1][2] - W[k][2]), g = j => lerp(W[k][j], W[k + 1][j], t); return { le: g(0), y: g(1), c: g(3), tc: g(4) }; }
export const wingY = (x, z, up) => { const w = wingAt(z), f = clamp((w.le - x) / w.c); return w.y + (.08 * f * (1 - f) + (up ? 1 : -1) * nlf(f) * w.tc) * w.c; };
let SP = [0]; for (let i = 1; i < W.length; i++) SP.push(SP[i - 1] + Math.hypot(W[i][1] - W[i - 1][1], W[i][2] - W[i - 1][2]));
const wingV = z => { z = Math.abs(z); let k = 0; while (k < W.length - 2 && W[k + 1][2] < z) k++; return lerp(SP[k], SP[k + 1], (z - W[k][2]) / (W[k + 1][2] - W[k][2])) / SP[SP.length - 1]; };

// ---------- one shared set of switches drives every skin material ----------
export const U = { uMode: { value: 0 }, uXr: { value: 0 }, uT: { value: 0 }, uTr: { value: new THREE.Vector4(.5, .58, .3, .45) }, uTrip: { value: 0 }, uAl: { value: 0 }, uNB: { value: 0 }, uBug: { value: Array.from({ length: 24 }, (_, i) => new THREE.Vector3(0, 0, 0)) }, uC: { value: FANS.map(f => new THREE.Vector3(f[1], f[2], f[3])) } };
{ let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; U.uBug.value.forEach((b, i) => b.set(.015 + r() * .05, i % 4 === 3 ? r() : .08 + r() * .84, i % 4 === 3 ? 0 : i % 2 ? 1 : -1)); }
const GL = `uniform float uMode,uXr,uT,uTrip,uAl,uNB;uniform vec4 uTr;uniform vec3 uBug[24];uniform vec3 uC[6];varying vec3 vO;varying vec3 vNo;varying vec2 vQ;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
vec3 lamCol(){float u=vQ.x,v=vQ.y,up=step(0.,vNo.y),tr,ln,sp;
#if KIND==0
 tr=uTr.z;ln=12.2;sp=6.;float sv=v*6.2832;v=.5-.5*cos(sv);v=sin(sv)*.5+.5;
#elif KIND==1
 tr=mix(uTr.y,uTr.x,up);ln=1.75;sp=8.6;
#else
 tr=uTr.w;ln=1.;sp=2.2;
#endif
 tr+=.018*sin(vQ.y*61.)+.012*sin(vQ.y*143.+1.)+.02*(ns(vec2(vQ.y*38.,uT*1.6))-.5);float tb=smoothstep(tr-.012,tr+.012,u);
#if KIND<2
 for(int i=0;i<6;i++){vec2 d=vec2(uC[i].x-vO.x,vO.z-uC[i].y);if(d.x>-uC[i].z&&abs(d.y)<uC[i].z*.98+max(0.,d.x)*.1)tb=max(tb,uTrip);}
 for(int i=0;i<24;i++){if(float(i)>=uNB)break;vec3 b=uBug[i];float sd=b.z;bool mine=(KIND==0)?(sd==0.):(sd!=0.&&sign(vO.z)==sd);if(!mine)continue;float du=(u-b.x)*ln,dv=abs(v-b.y)*sp;tb=max(tb,step(0.,du)*smoothstep(0.,.02,du*.13+.012-dv));if(length(vec2(du,dv))<.035)return vec3(.02);}
#endif
 float st=ns(vec2(u*ln*3.-uT*2.2,vQ.y*sp*46.)),ed=ns(vec2(u*ln*14.-uT*7.,vQ.y*sp*22.+sin(u*40.)));
 vec3 L=mix(vec3(.0,.13,.62),vec3(.08,.72,1.),smoothstep(0.,max(tr,.05),u))*(.82+.3*st),T=mix(vec3(.86,.12,.05),vec3(1.,.62,.12),ed)*(.75+.5*ed);
 vec3 c=mix(L,T,tb);float f=smoothstep(.02,0.,abs(u-tr))*(1.-step(.02,tb*(1.-tb)*0.));return mix(c,vec3(1.),f*.55*(1.-uTrip*0.));}
vec3 prsCol(){float u=vQ.x,up=sign(vNo.y+1e-4),cp;
#if KIND==1
 cp=1.-smoothstep(0.,.03,u)*(1.+.55*sin(3.1416*pow(u,.62))+up*(.35+.12*uAl)*pow(1.-u,1.5)*1.3);
#else
 cp=1.-smoothstep(0.,.1,u)*(1.+.34*sin(3.1416*pow(u,.8))+up*.03*uAl*(1.-u));
#endif
 float t=clamp((1.-cp)/2.2,0.,1.);vec3 c=t<.25?mix(vec3(.82,.06,.1),vec3(1.,.72,.1),t*4.):t<.5?mix(vec3(1.,.72,.1),vec3(.16,.78,.42),(t-.25)*4.):t<.75?mix(vec3(.16,.78,.42),vec3(.1,.5,1.),(t-.5)*4.):mix(vec3(.1,.5,1.),vec3(.35,.12,.8),(t-.75)*4.);return c*(.9+.1*step(.12,abs(fract(t*14.)-.5)));}`;
export function skinPatch(m, kind, hole) {
  m.defines = { ...(m.defines || {}), KIND: kind }; m.transparent = false;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vNo;varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vNo=normal;vQ=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GL)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (hole ? 'for(int i=0;i<6;i++){if(distance(vO.xz,uC[i].xy)<uC[i].z)discard;}' : '') + 'vec3 ov=uMode>1.5?prsCol():uMode>.5?lamCol():vec3(0.);')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif(uMode>.5)diffuseColor.rgb=ov*.5;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uMode>.5)totalEmissiveRadiance+=ov*.62;')
      .replace('#include <opaque_fragment>', 'if(uXr>.01){float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.7);diffuseColor.a=mix(1.,.07+.7*fr,uXr);outgoingLight+=vec3(.3,.55,.8)*fr*uXr*.35;}\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'x3' + kind + (hole ? 'h' : ''); return m;
}
const bodyMap = () => ctex(2048, 1024, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(30,36,46,.5)'; for (const u of [.62, .80]) c.fillRect(w * u, 0, 1.6, h); c.fillRect(0, h * .5, w, 1.4);
  for (const [v, s] of [[.265, -1], [.735, 1]]) { c.save(); c.translate(w * .735, h * v); c.scale(s, -s); c.fillStyle = '#d71920'; c.font = '600 46px Figtree,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AERO-X3', 0, 0); c.fillStyle = '#39414d'; c.font = '500 16px Figtree,Arial,sans-serif'; c.fillText('NX3AX', 0, 40); c.restore(); } });
const wingMap = () => ctex(1024, 2048, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(30,36,46,.55)'; for (const [a, b] of [[.5, .93]]) { c.fillRect(w * .76, h * a, 1.6, h * (b - a)); c.fillRect(w * .76, h * a, w * .24, 1.6); c.fillRect(w * .76, h * .72, w * .24, 1.6); c.fillRect(w * .76, h * b, w * .24, 1.6); } c.fillStyle = '#d71920'; c.fillRect(0, h * .965, w, h * .006);
  for (let j = 0; j < 22; j++) for (let i = 0; i < 4; i++) { const x = w * (.3 + i * .105), y = h * (.5 + j * .0185); if (y > h * .9) break; const g = c.createLinearGradient(x, y, x + w * .1, y + h * .017); g.addColorStop(0, '#101a33'); g.addColorStop(1, '#1b2c57'); c.fillStyle = g; c.fillRect(x, y, w * .099, h * .017); } });
const steelMap = () => ctex(512, 512, (c, w) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const g = 90 + Math.random() * 80 | 0; c.fillStyle = `rgba(${g},${g},${g},.35)`; c.fillRect(Math.random() * w, Math.random() * w, 60 + Math.random() * 200, 1); } }, { linear: true, repeat: [5, 10] });
const led = (c, k = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k });

// rounded cushion and a seated person, both soft edged
const rb = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, TAU); const e = Math.min(r * .8, d * .3); return new THREE.ExtrudeGeometry(s, { depth: d - e * 2, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, -d / 2 + e); };
const CL = [0, 0x27303c, 0x8c1f28, 0x3c5a7a, 0xb9a88c, 0x2f5548].map(c => c && new THREE.MeshStandardMaterial({ color: c, roughness: .9 })), HR = [0x2a1a10, 0x15110f, 0x6b4a2a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .95 })), SK = [0xd8a07c, 0x8a5a3c, 0xe8b896].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 }));
function seat(K, p, who) {
  const M = K.M, G = K.group(null, p), o = { parent: G, kind: 'cabin' }, cap = (r, l, m, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = K.add(new THREE.CapsuleGeometry(r, A.distanceTo(B), 4, 10), m, { ...o, pos: A.clone().add(B).multiplyScalar(.5).toArray() }); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  K.add(rb(.5, .13, .48, .055), M.seat, { ...o, pos: [.02, .02, 0], rot: [0, 0, .06] }); K.add(rb(.13, .62, .47, .06), M.seat, { ...o, pos: [-.27, .34, 0], rot: [0, 0, .2] }); K.add(rb(.1, .2, .28, .045), M.seat, { ...o, pos: [-.355, .73, 0], rot: [0, 0, .14] }); K.add(rb(.05, .5, .3, .02), M.seatD, { ...o, pos: [-.2, .34, 0], rot: [0, 0, .2] });
  for (const z of [.235, -.235]) K.add(rb(.34, .05, .06, .022), M.seatD, { ...o, pos: [-.04, .24, z] });
  if (!who) return; const c = CL[who], sk = SK[who % 3], hr = HR[who % 3];
  cap(.145, .3, c, [-.12, .16, 0], [-.18, .46, 0]); for (const z of [.085, -.085]) { cap(.07, .3, M.seatD, [-.08, .12, z], [.28, .14, z]); cap(.052, .3, M.seatD, [.3, .12, z], [.34, -.14, z]); cap(.045, .2, c, [-.19, .5, z * 2.15], [-.06, .29, z * 2.3]); cap(.036, .2, sk, [-.04, .27, z * 2.2], [.16, .27, z * 1.5]); }
  cap(.05, .08, sk, [-.19, .6, 0], [-.185, .68, 0]); K.sph(1, sk, [-.175, .79, 0], [.1, .122, .088], o); K.sph(1, hr, [-.2, .825, 0], [.108, .112, .098], o);
}

export class X3 {
  constructor() {
    const K = this.K = new Kit({ n: 'x3', base: '#ffffff', a: '#d71920', b: '#d71920', dark: '#14171c', trim: '#9aa3ad' }, 'NX3AX'), M = K.M, ph = o => new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, metalness: .12, roughness: .3, clearcoat: 1, clearcoatRoughness: .06, ...o });
    for (const m of [M.body, M.wing]) { m.map?.dispose(); m.dispose(); }
    const bm = bodyMap(), wm = wingMap(); this.steelT = steelMap();
    M.body = skinPatch(ph({ map: bm }), 0, true); M.wing = skinPatch(ph({ map: wm }), 1, true); this.slB = skinPatch(ph({ map: bm }), 0, false); this.slW = skinPatch(ph({ map: wm }), 1, false); this.tail = skinPatch(ph({}), 2, false); M.paintD = skinPatch(ph({ side: THREE.DoubleSide }), 2, false); M.paint = ph({});
    this.paintMats = [M.body, M.wing, this.slB, this.slW, this.tail, M.paintD, M.paint]; this.skins = this.paintMats.slice(0, 6);
    M.liner.onBeforeCompile = s => { s.uniforms.uC = U.uC; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform vec3 uC[6];').replace('#include <clipping_planes_fragment>', 'for(int i=0;i<6;i++){if(distance(vO.xz,uC[i].xy)<uC[i].z)discard;}'); };
    M.seat.color.set(0xeceff2); M.seatD.color.set(0x2a2d33); M.crew.color.set(0x39424f); M.trim.color.set(0xd9dde2); M.accent.color.set(0x1a1d22); M.glass.color.set(0x223240); M.glass.opacity = .42; M.glass.envMapIntensity = 1.5;
    this.root = K.root; this.sec = {}; const top = K.root, sec = (n, off, fn) => { const g = new THREE.Group(); top.add(g); this.sec[n] = { g, off }; K.root = g; fn(); K.root = top; };
    const lit = this.lit = { front: led(0xffffff, 3), tail: led(0xff0a14, 1.7), glow: new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }) };
    this.fanLed = FANS.map(() => led(0x2aa8ff, 1.2)); this.bladeMats = [];

    sec('hull', [0, 2.7, 0], () => {
      K.loft(H, { seg: 72 });
      K.glassPatch(H, 3.32, 2.12, -66, 66, { off: .004, frames: [0, 1] }); K.glassPatch(H, 2.06, -1.75, -20, 20, { off: .004, frames: [0, 1] });
      for (const s of [1, -1]) K.glassPatch(H, .2, -1.75, s > 0 ? 24 : -66, s > 0 ? 66 : -24, { off: .004, frames: [0, 1] });
      // double hinged gull doors, glass above and painted skin below
      for (const s of [1, -1]) { const h = K.surf(H, 1.15, s * 24), h2 = K.surf(H, 1.15, s * 66), A = K.group(null, [0, h.y, h.z]), B = K.group(A, [0, h2.y - h.y, h2.z - h.z]), a = (p, q) => s > 0 ? [p, q] : [-q, -p];
        const [g0, g1] = a(24, 66); K.glassPatch(H, 2.04, .28, g0, g1, { parent: A, off: .004, pos: [0, -h.y, -h.z], frames: [0, 1] });
        const [c0, c1] = a(67, 116); { const [q0, q1] = a(60, 116); K.cut(H, 2.04, .28, q0, q1); } const G = { x0: 2.035, x1: .285, a0: c0, a1: c1, cap: false, seg: 22 }; K.add(loftGeo(H, { ...G, off: .003 }), this.slB, { parent: B, pos: [0, -h2.y, -h2.z], kind: 'skin' }); K.add(loftGeo(H, { ...G, off: -.05 }), M.darkD, { parent: B, pos: [0, -h2.y, -h2.z], kind: 'mech' });
        for (const x of [1.9, .42]) { K.cyl(.024, .12, M.black, [x, -.035, -s * .03], 'x', { parent: A }); K.cyl(.02, .11, M.black, [x, -.03, -s * .035], 'x', { parent: B }); }
        K.box(.2, .018, .02, lit.front, [1.05, K.surf(H, 1.05, s * 92).y - h2.y, K.surf(H, 1.05, s * 92).z - h2.z + s * .012], { parent: B });
        K.anim(q => { const k = q['gull' + (s > 0 ? 'R' : 'L')] || 0; A.rotation.x = -s * -1 * -1.22 * sstep(0, .8, k); B.rotation.x = -s * (.62 * Math.sin(Math.PI * clamp(k * 1.1)) - .28 * sstep(.6, 1, k)) * -1; }); }
      // light blades front and rear
      K.add(loftGeo(H, { x0: 5.5, x1: 5.455, a0: -122, a1: 122, off: .004, cap: false, seg: 60 }), lit.front, { kind: 'mech' });
      for (let i = 1; i < 12; i++) { const x = lerp(4.9, -5.2, i / 12); if (Math.abs(x - 4) < .6 || Math.abs(x + 3.6) < .55) continue; K.add(loftGeo(H, { x0: x + .025, x1: x - .025, off: -.05, cap: false, seg: 48 }), M.steel, { kind: 'inner' }); }
      for (let a = 30; a < 360; a += 60) K.add(loftGeo(H, { a0: a - .5, a1: a + .5, off: -.05, cap: false, seg: 1, x0: 3.2, x1: -2.9 }), M.steel, { kind: 'inner' });
      // bonded window frames stay flush; eight cameras sit under the skin
      for (const [x, a] of [[5.75, 70], [5.75, -70], [3.5, 60], [3.5, -60], [-2.6, 80], [-2.6, -80], [2.4, 180], [-2.4, 0]]) K.sph(.035, M.black, K.surf(H, x, a).toArray(), [1, .5, 1]);
      K.box(.9, .03, .42, M.trim, [-2.25, bodyY(-2.25, 0, true) + .005, 0], { rot: [0, 0, .1] });
    });

    sec('cabin', [0, 1.0, 0], () => {
      { const P = [], I = [], n = 20; for (let i = 0; i <= n; i++) { const x = lerp(2.95, -1.6, i / n), s = sect(x), y = .95, w = Math.max(.1, s.w * Math.pow(Math.max(0, 1 - Math.pow((s.y - y) / s.b, s.e)), 1 / s.e) - .05); P.push(x, y, w, x, y, -w); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); M.trim.side = THREE.DoubleSide; K.add(g, M.trim, { kind: 'cabin' }); } const dc = document.createElement('canvas'); dc.width = 1024; dc.height = 320; const dt = this.dashT = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace; this.dc = dc.getContext('2d'); const scr = new THREE.MeshStandardMaterial({ color: 0x05070a, emissive: 0xffffff, emissiveIntensity: .95, roughness: .25, emissiveMap: dt }); this.dash(['Parked', '7 seats', 'Doors and shutters ready'], 0, 0);
      { const a = sect(3.26), sh = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const t = i / 60 * TAU, c = Math.cos(t), q = Math.sin(t), y = Math.sign(c) * Math.pow(Math.abs(c), 2 / a.e) * (c > 0 ? a.t : a.b) * .965, z = Math.sign(q) * Math.pow(Math.abs(q), 2 / a.e) * a.w * .965; sh[i ? 'lineTo' : 'moveTo'](z, a.y + y); } K.add(new THREE.ShapeGeometry(sh).rotateY(-Math.PI / 2), M.seatD, { pos: [3.27, 0, 0], kind: 'cabin' });
        const n = 24, P = [], T = [], I = []; for (let i = 0; i <= n; i++) { const z = lerp(-.74, .74, i / n), x = 3.2 - .42 * (z / .74) ** 2; P.push(x, 1.8, z, x, 2.3, z); T.push(i / n, 0, i / n, 1); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); this.noseCam = K.add(g, new THREE.MeshBasicMaterial({ color: 0x05070a, side: THREE.DoubleSide }), { kind: 'cabin' }); }
      K.box(.2, .22, 1.3, M.trim, [3.12, 1.32, 0], { kind: 'cabin' }); K.add(new THREE.PlaneGeometry(1.15, .36).rotateY(-Math.PI / 2), scr, { pos: [2.99, 1.62, 0], rot: [0, 0, -.22], kind: 'cabin' }); K.box(.02, .4, 1.2, M.black, [3.02, 1.615, 0], { kind: 'cabin', rot: [0, 0, -.22] });
      for (const z of [.4, -.4]) seat(K, [2.15, 1.12, z], z > 0 ? 1 : 2); for (const z of [.56, 0, -.56]) seat(K, [.95, 1.12, z], z === 0 ? 0 : z > 0 ? 3 : 4); for (const z of [.42, -.42]) seat(K, [-.3, 1.12, z], z > 0 ? 5 : 0);
      for (const x of [2.15, .95, -.3]) K.box(.3, .12, x > .5 && x < 1 ? 1.3 : 1.0, M.seatD, [x, 1.01, 0], { kind: 'cabin' });
      { const y = K.group(null, [2.78, 1.36, .4], [0, 0, -.5]); K.box(.03, .03, .34, M.black, [0, 0, 0], { parent: y, kind: 'cabin' }); for (const z of [.17, -.17]) K.box(.03, .16, .035, M.black, [0, .05, z], { parent: y, kind: 'cabin' }); K.anim(q => { y.rotation.x = (q.bank || 0) * .8; }); }
      const lv = K.group(null, [2.62, 1.16, 0]); K.box(.5, .1, .16, M.black, [0, -.06, 0], { parent: lv, kind: 'cabin' }); const li = K.group(lv); K.cyl(.012, .16, M.metal, [0, .08, 0], 'y', { parent: li, kind: 'cabin' }); K.box(.07, .04, .1, M.accent2, [0, .17, 0], { parent: li, kind: 'cabin' }); K.anim(q => { li.rotation.z = .5 - 1.0 * (q.pw || 0); });
      for (const [x, z, h] of [[-1.05, .3, .42], [-1.05, -.25, .5], [-1.35, .05, .34]]) K.box(.26, h, .4, z > 0 ? M.seatD : M.cargoB, [x, .94 + h / 2, z], { kind: 'cabin' });
      
    });

    sec('wings', [0, 0, 2.6], () => {}); const wg = this.sec.wings.g; this.wingG = [new THREE.Group(), new THREE.Group()]; wg.add(...this.wingG);
    const hole = (z, i) => FANS.some((f, j) => j && j < 5 && Math.abs(f[2] - z) < f[3]);
    { const N = 26, g = wingGeo(W, { N }), g2 = mirrorZ(g); // finer spanwise rows so the holes cut cleanly come from the pixel discard
      for (const [k, geo] of [[0, g], [1, g2]]) { K.root = this.wingG[k]; const sd = k ? -1 : 1; K.add(geo, M.wing, { kind: 'skin' });
        for (const f of [.17, .84]) K.tube(W.slice(0, 5).map(r => [r[0] - r[3] * f, r[1], r[2] * sd]), .035, M.steel, { kind: 'inner' });
        for (let i = 0; i < 17; i++) { const z = .75 + i * .47; if (hole(z * sd)) continue; const w = wingAt(z); if (!w) break; const s = new THREE.Shape(); for (let j = 0; j <= 18; j++) { const f = .04 + .9 * j / 18; s[j ? 'lineTo' : 'moveTo'](-f * w.c, nlf(f) * w.tc * w.c * .92); } for (let j = 18; j >= 0; j--) { const f = .04 + .9 * j / 18; s.lineTo(-f * w.c, -nlf(f) * w.tc * w.c * .92); } K.add(new THREE.ShapeGeometry(s), M.steel, { pos: [w.le, w.y, z * sd], kind: 'inner' }); }
        K.tank([.0, 1.48, 5.7 * sd], [1.0, .15, 1.6]); K.tube([[-.9, 1.25, .7 * sd], [-.95, 1.35, 2.6 * sd], [-.8, 1.4, 4.4 * sd]], .03, M.org || M.copper, { kind: 'inner' });
        K.box(.5, .012, .03, sd > 0 ? led(0x22ff88, 3) : led(0xff2a3c, 3), [-.18, 1.855, 8.93 * sd], { rot: [sd * -.65, 0, 0] }); }
      K.root = top; }

    // ---------- lift bays: duct, two counter turning fans, stators, and shutters cut from the real skin ----------
    this.bays = []; FANS.forEach(([n, x, z, r], i) => {
      const body = i === 0 || i === 5, par = new THREE.Group(); (body ? this.sec.hull.g : this.wingG[z > 0 ? 0 : 1]).add(par); K.root = par; const Y = (a, b, up) => body ? bodyY(a, b, up) : wingY(a, b, up), y1 = Y(x, z, true), y0 = Y(x, z, false), ym = body ? lerp(y0, y1, .62) : (y0 + y1) / 2, hh = body ? .42 : .2;
      // duct wall follows the skin at both ends
      { const n2 = 64, P = [], I = []; for (let j = 0; j <= n2; j++) { const a = j / n2 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; P.push(px, Y(px, pz, true) - .004, pz, x + Math.cos(a) * r * .965, ym, z + Math.sin(a) * r * .965, px, Y(px, pz, false) + .004, pz); if (j < n2) for (const q of [0, 1]) { const b = j * 3 + q; I.push(b, b + 1, b + 3, b + 1, b + 4, b + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); K.add(g, M.darkD, { kind: 'mech' }); }
      K.add(new THREE.TorusGeometry(r * .955, .011, 8, 72).rotateX(Math.PI / 2), this.fanLed[i], { pos: [x, ym + .045, z], kind: 'mech' });
      const bmat = M.blade.clone(); this.bladeMats.push(bmat); const rpm = q => (q.fan ? q.fan[i] : q.lift) || 0;
      for (const [d, dy] of [[1, .05], [-1, -.06]]) K.prop({ at: [x, ym + dy, z], axis: 'y', r: r * .94, n: 7, dir: d, rpm, rps: 9, chord: r * .3, sweep: .34, twist0: 58, twist1: 26, hub: r * .2, spinner: d > 0 ? r * .16 : 0, motor: false, mat: bmat, spinMat: M.metal });
      K.cyl(r * .22, .07, M.copper, [x, ym - .005, z], 'y', { kind: 'mech', seg: 28 }); for (const a of [0, 1, 2, 3, 4]) { const an = a / 5 * TAU + .2; K.box(r * .78, .02, .03, M.steel, [x + Math.cos(an) * r * .58, ym - .11, z + Math.sin(an) * r * .58], { rot: [0, -an, 0], kind: 'mech' }); }
      const sl = []; const ns = 6; for (const up of [true, false]) for (let s = 0; s < ns; s++) {
        const z0 = z - r + 2 * r * s / ns, z1 = z0 + 2 * r / ns, zc = (z0 + z1) / 2, nz = 4, nx = 16, P = [], T = [], I = [], th = .022 * (up ? -1 : 1);
        const hy = Y(x, zc, up) + th * .5; for (const lay of [0, 1]) for (let a = 0; a <= nz; a++) { const zz = lerp(z0 + .003, z1 - .003, a / nz), hw = Math.sqrt(Math.max(0, r * r - (zz - z) ** 2)) * .997; for (let b = 0; b <= nx; b++) { const xx = x + hw - 2 * hw * b / nx; P.push(xx, Y(xx, zz, up) + lay * th - hy, zz - zc); if (body) { const c = sect(xx), an = Math.atan2(zz / c.w, (up ? 1 : -1) * Math.sqrt(Math.max(0, 1 - (zz / c.w) ** 2))); T.push((6 - xx) / 12.2, ((an / TAU) + 1) % 1); } else { const w = wingAt(zz); T.push((w.le - xx) / w.c, wingV(zz)); } } }
        const R0 = nx + 1, L = (nz + 1) * R0; for (const lay of [0, 1]) for (let a = 0; a < nz; a++) for (let b = 0; b < nx; b++) { const k = lay * L + a * R0 + b, f = (lay ? 1 : 0) ^ (up ? 0 : 1); f ? I.push(k, k + R0, k + 1, k + R0, k + R0 + 1, k + 1) : I.push(k, k + 1, k + R0, k + R0, k + 1, k + R0 + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
        const N = g.attributes.normal; if (N.getY(Math.floor(L / 2)) * (up ? 1 : -1) < 0) { const ix = g.index.array; for (let q = 0; q < ix.length; q += 3) { const t = ix[q]; ix[q] = ix[q + 1]; ix[q + 1] = t; } g.computeVertexNormals(); }
        const G = K.group(null, [0, hy, zc]), m = K.add(g, body ? this.slB : this.slW, { parent: G, kind: 'skin' }); m.userData.slat = true; sl.push({ G, d: s < ns / 2 ? 1 : -1, up, s }); }
      K.anim(q => { const k = clamp(q.doorI ? q.doorI[i] : q.door), vec = q.vane || 0; for (const s of sl) { const kk = sstep(0, 1, clamp(k * 1.35 - .35 * (s.up ? s.s : ns - s.s) / ns)); s.G.rotation.x = (s.up ? 1 : -1) * s.d * 1.5 * kk + (s.up ? 0 : vec * .4 * kk); } });
      this.bays.push({ x, z, r, y: ym, y0, y1, par }); K.root = top;
    });

    sec('tail', [-2.3, .3, 0], () => {
      const D = [-5.75, 1.8, 0], r = .84, f = K.fan({ at: D, r, len: .98, t: .13, n: 11, rpm: q => q.cruise ?? q.pw ?? 0, rps: 13, ductMat: M.paintD, lipMat: M.metal });
      K.add(new THREE.TorusGeometry(r * 1.035, .014, 8, 96).rotateY(Math.PI / 2), lit.tail, { pos: [D[0] - .485, D[1], 0], kind: 'mech' });
      for (const s of [1, -1]) { const a = 47 * D2R, d = [Math.sin(a), Math.cos(a) * s], at = (q, x, c, t) => [x + 5.55, d[0] * q, d[1] * q, c, t], rows = [at(.84, -4.95, 1.5, .1), at(.97, -5.12, 1.16, .12), at(1.6, -5.42, .86, .11), at(2.45, -5.85, .5, .1), at(2.6, -6.02, .32, .09), at(2.66, -6.14, .16, .08)];
        const P = K.group(null, [-5.55, D[1], 0]); K.wing(s > 0 ? rows : rows.reverse(), { mat: this.tail, camber: 0, parent: P }); const ax = new THREE.Vector3(0, d[0], d[1]); K.anim(q => { P.quaternion.setFromAxisAngle(ax, clamp(-(q.th || 0) * .012 * s + (q.yawC || 0) * .12, -.14, .14)); }); }
      K.wing([[-5.3, D[1] - .86, 0, .7, .12], [-5.6, D[1] - 1.22, 0, .35, .1]], { mat: this.tail, camber: 0 });
    });
    sec('power', [-.7, 1.75, 0], () => { K.turbogen([-1.95, 1.72, 0], .27, 1.05, { kind: 'inner', outlet: [-4.5, 1.98, 0], inlet: [-2.05, bodyY(-2.05, .42, true) - .06, .42] }); K.box(.55, .3, .5, M.dark, [-2.9, 1.35, 0], { kind: 'inner' }); K.box(.42, .26, .6, M.accent2, [-1.35, 2.35, 0], { kind: 'inner' });
      K.cyl(.11, .1, M.copper, [-2.7, 1.62, 0], 'y', { kind: 'inner' }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.cyl(.02, .12, M.copper, [-2.7 + Math.cos(a) * .15, 1.6, Math.sin(a) * .15], 'y', { kind: 'inner', seg: 8 }); } });
    sec('pack', [0, -.62, 0], () => { const g = new THREE.CylinderGeometry(.023, .023, .08, 10), m = new THREE.InstancedMesh(g, M.metal, 1200), o = new THREE.Matrix4(), c = new THREE.Color(); let i = 0; for (let l = 0; l < 2; l++) for (let a = 0; a < 60; a++) for (let b = 0; b < 10; b++) { m.setMatrixAt(i, o.makeTranslation(2.2 - a * .05, .79 + l * .088, (b - 4.5) * .05)); m.setColorAt(i++, c.set((a / 10 | 0) % 2 ? '#e6edf5' : '#8fb7e6')); } m.userData.kind = 'inner'; K.root.add(m); K.box(3.08, .012, .56, M.black, [.72, .742, 0], { kind: 'inner' }); for (const z of [-.2, 0, .2]) K.box(3.0, .008, .016, M.cell, [.72, .93, z], { kind: 'inner' }); K.box(.16, .16, .4, M.accent2, [-.92, .83, 0], { kind: 'inner' }); });
    sec('gear', [0, -.35, 0], () => { const nb = bodyY(3.15, 0, false); K.gear({ at: [3.12, nb + .2, 0], len: nb + .2, r: .19, w: .13, fold: ['z', -1.45] }); for (const s of [1, -1]) { const P = K.group(null, [-1.25, 1.02, s * .5], [s * -.36, 0, 0]); K.gear({ parent: P, at: [0, 0, 0], len: 1.02 / Math.cos(.36) + .05, r: .25, w: .17, fold: ['z', 1.5] }); } });
    { K.root = this.sec.hull.g; const dr = q => 1 - sstep(.9, 1, q.gear); K.cut(H, 3.34, 2.36, 170, 190); K.bayDoors(H, 3.34, 2.36, 170, 190, dr, { swing: 1.5, mat: this.slB }); for (const s of [1, -1]) { const a = s > 0 ? [128, 163] : [197, 232]; K.cut(H, -1.0, -2.45, ...a); K.bayDoors(H, -1.0, -2.45, ...a, dr, { swing: 1.4, mat: this.slB }); } K.root = top; }
    // turn off what the solid skin hides
    this.inner = []; top.traverse(o => { if (o.userData.kind === 'inner') this.inner.push(o); if (o.isMesh) { o.receiveShadow = o.userData.kind !== 'fx'; } });
    this.labels = [['Lift bay: two counter turning fans under flush shutters', [.1, 1.62, 3.42]], ['Clean outer wing, no moving joints ahead of 76% chord', [.3, 1.7, 6.7]], ['Nose bay sets pitch', [4.0, 2.2, 0]], ['Ring fan swallows the slow body air', [-5.75, 2.75, 0]], ['One sweep of flush glass', [2.6, 2.55, 0]], ['Double hinged gull doors', [1.15, 2.2, 1.0]], ['Tail bay', [-3.6, 2.4, 0]]].map(([n, p]) => ({ n, p: new THREE.Vector3(...p) }));
    this.exNames = [['hull', 'Laminar shell, one bonded piece', [2.5, 2.6, 0]], ['cabin', 'Seven seat cabin', [.9, 2.0, .6]], ['pack', '110 kWh pack, 1,200 cells', [1.6, .85, .3]], ['power', '850 kW turbine generator', [-2.2, 1.9, 0]], ['tail', 'Ring fan and V tail', [-5.75, 2.7, 0]], ['wings', 'Wing with two lift bays a side', [.2, 1.7, 4.8]]];
    this.merge(); this.inner = []; top.traverse(o => { if (o.userData.kind === 'inner') this.inner.push(o); if (o.isMesh) o.receiveShadow = o.userData.kind !== 'fx'; });
    this.setPaint('pearl'); this.ex = 0;
  }
  dash(t, a, b) { const c = this.dc; c.fillStyle = '#0a0d12'; c.fillRect(0, 0, 1024, 320); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 92px Figtree,Arial'; c.fillText(t[0], 256, 150); c.fillText(t[1], 768, 150); c.font = '500 42px Figtree,Arial'; c.fillStyle = '#c9d1dc'; c.fillText(t[2], 512, 226); c.fillStyle = '#252b34'; c.fillRect(60, 264, 420, 16); c.fillRect(544, 264, 420, 16); c.fillStyle = '#2aa8ff'; c.fillRect(60, 264, 420 * clamp(a), 16); c.fillStyle = '#e8323c'; c.fillRect(544, 264, 420 * clamp(b), 16); this.dashT.needsUpdate = true; }
  // find what moves by trying two poses, then join everything else that shares a parent and a material
  merge() {
    const A = this.K.anims, all = [], base = new Map(), mv = new Set(), z = { gear: 0, door: 0, lift: 0, pw: 0, cruise: 0 }, snap = o => { o.updateMatrix(); return [...o.matrix.elements, o.visible ? 1 : 0]; };
    this.root.traverse(o => all.push(o)); for (const a of A) a(z, 0); for (const o of all) base.set(o, snap(o));
    for (const q of [{ gear: .5, door: .5, lift: .4, pw: .4, cruise: .4, gullL: .5, gullR: .5, bank: .4, th: 5, yawC: .5, vane: .5, fan: [.4, .4, .4, .4, .4, .4] }, { gear: 1, door: 1, lift: 1, pw: 1, cruise: 1, gullL: 1, gullR: 1 }]) { for (const a of A) a(q, .013); for (const o of all) { const b = base.get(o), c = snap(o); if (c.some((v, i) => Math.abs(v - b[i]) > 1e-5)) mv.add(o); } }
    for (const a of A) a(z, 0); for (const n in this.sec) mv.add(this.sec[n].g); this.wingG.forEach(g => mv.add(g)); this.root.updateMatrixWorld(true);
    const B = new Map(), inv = new THREE.Matrix4(); for (const m of all) { if (!m.isMesh || m.isInstancedMesh || mv.has(m) || m.children.length || ['fx', 'glass', 'liner'].includes(m.userData.kind) || (m.material.defines && 'KIND' in m.material.defines) || m.userData.slat) continue; let p = m.parent; while (p && !mv.has(p) && p !== this.root) p = p.parent; const k = p.uuid + m.material.uuid + (m.userData.kind === 'inner'); (B.get(k) || B.set(k, { p, m: [] }).get(k)).m.push(m); }
    for (const { p, m } of B.values()) { if (m.length < 2) continue; let n = 0; const gs = m.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(inv.copy(p.matrixWorld).invert().multiply(o.matrixWorld)); if (o.matrixWorld.determinant() < 0) { const a = g.attributes; for (const t of ['position', 'normal', 'uv']) if (a[t]) { const s = a[t].itemSize, r = a[t].array; for (let i = 0; i < r.length; i += s * 3) for (let j = 0; j < s; j++) { const q = r[i + j]; r[i + j] = r[i + s + j]; r[i + s + j] = q; } } } n += g.attributes.position.count; return g; });
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2); let i = 0; for (const g of gs) { P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); if (g.attributes.uv) T.set(g.attributes.uv.array, i * 2); i += g.attributes.position.count; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); const o = new THREE.Mesh(g, m[0].material); o.userData.kind = m[0].userData.kind; p.add(o); for (const q of m) { q.geometry.dispose(); q.parent.remove(q); } }
  }
  setPaint(k) { const [, c, m, r] = PAINTS[k]; this.paint = k; for (const q of this.paintMats) { q.color.set(c); q.metalness = m; q.roughness = r; q.clearcoat = k === 'steel' ? 0 : 1; q.roughnessMap = k === 'steel' ? this.steelT : null; q.needsUpdate = true; } }
  // xr 0 to 1 skin see through, ex 0 to 1 pulled apart
  update(s, dt, xr, ex) {
    U.uXr.value = xr; const t = xr > .01; for (const m of this.skins) { if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.depthWrite = xr < .3; } for (const o of this.inner) o.visible = t || ex > .02; this.K.M.liner.visible = xr < .3;
    for (const n in this.sec) { const q = this.sec[n]; if (n === 'wings') { this.wingG[0].position.z = ex * 2.3; this.wingG[1].position.z = -ex * 2.3; } else q.g.position.set(q.off[0] * ex, q.off[1] * ex, q.off[2] * ex); }
    for (const a of this.K.anims) a(s, dt);
  }
}
