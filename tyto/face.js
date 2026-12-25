// Finishes the people: finer faces with real lips, chin and nose shape, and cloth that folds where a sleeve or a leg bends.
import { clamp, lerp, sstep } from './kit.js';
const G = t => Math.exp(-t * t), S4 = t => Math.exp(-(t ** 4));
// how much the finishing applies at a point: all of it from the chin to the nose, none at the ears, neck and brow
const zone = (x, y, z) => sstep(-.165, -.135, x) * sstep(.655, .672, y) * sstep(.79, .765, y) * sstep(.066, .05, Math.abs(z));
// a smooth line through a short list of points
const curve = L => y => { let i = 0; while (i < L.length - 2 && y > L[i + 1][0]) i++; const [a, b] = [L[i], L[i + 1]], t = clamp((y - a[0]) / (b[0] - a[0])), m = k => { const p = L[Math.max(0, k - 1)], q = L[Math.min(L.length - 1, k + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, h = b[0] - a[0], u = t * t, v = u * t; return (2 * v - 3 * u + 1) * a[1] + (v - 2 * u + t) * h * m(i) + (3 * u - 2 * v) * b[1] + (v - u) * h * m(i + 1); };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
// the plain front of the face with no nose and no lips: how far forward the middle is, and how fast it falls away to each side
const MIDX = curve([[.680, -.0752], [.685, -.0728], [.690, -.0731], [.695, -.0746], [.700, -.0752], [.705, -.0745], [.710, -.0731], [.715, -.0718], [.720, -.0706], [.725, -.0697], [.730, -.0692], [.735, -.0687], [.740, -.0681], [.745, -.0672], [.750, -.0661], [.760, -.0645], [.770, -.0638], [.782, -.0640]]);
const FALL = curve([[.680, 29], [.685, 26], [.690, 22], [.695, 18.5], [.700, 16.8], [.710, 16.2], [.720, 14.5], [.730, 12.4], [.740, 10.4], [.750, 9.6], [.760, 9.35], [.782, 9.3]]);
// the ridge of the nose seen from the side, from the lip up to the bridge
const RIDGE = curve([[.7425, -.0700], [.7450, -.0672], [.7470, -.0628], [.7495, -.0570], [.7525, -.0528], [.7560, -.0498], [.7600, -.0480], [.7640, -.0474], [.7680, -.0478], [.7720, -.0491], [.7760, -.0513], [.7800, -.0540], [.7860, -.0572]]);
const HALF = curve([[.744, .0056], [.748, .0070], [.752, .0092], [.757, .0108], [.763, .0112], [.770, .0104], [.778, .0094], [.786, .0092]]);
export const MOUTH = z => .7143 + 1.5 * z * z, LIPT = z => MOUTH(z) + .0076 * Math.pow(Math.max(0, 1 - (z / .0226) ** 2), .8) + .0012 * (G((Math.abs(z) - .0056) / .003) - .9 * G(z / .0026)), LIPB = z => MOUTH(z) - .0094 * Math.pow(Math.max(0, 1 - (z / .0214) ** 2), .7);
// how far forward the finished face sits at one point. full: lips, wide: nose
function front(y, z, full, wide) {
  const az = Math.abs(z), base = MIDX(y) - FALL(y) * z * z, m = MOUTH(z), T = LIPT(z), L = LIPB(z); let x = base;
  if (y < .7415) { const lip = y >= m ? (T - m > 2e-4 ? (y - m) / (T - m) : 2) : (m - L > 2e-4 ? (m - y) / (m - L) : 2), side = Math.pow(Math.max(0, 1 - (z / .0225) ** 2), .55), pout = Math.sin(Math.PI * Math.pow(clamp(lip), y >= m ? .72 : .80)); if (lip < 1) x += (y >= m ? .0030 : .0043) * full * side * Math.pow(Math.max(0, pout), .75);
    x += .0007 * G((y - T) / .0011) * side - .0021 * G((y - m) / .0011) * sstep(.0245, .019, az) - .0013 * G((az - .0236) / .0032) * G((y - m) / .0042);   // a fine edge above the lip, the line where they meet, the corners
    x -= .0006 * G(z / .0032) * sstep(T - .001, T + .003, y) * sstep(.7415, .735, y); x += .0003 * G((az - .0052) / .0024) * sstep(T - .001, T + .003, y) * sstep(.7415, .735, y); return x; }
  const q = az / wide, w = HALF(y), r = RIDGE(y), e = Math.min(1, q / w), fl = lerp(2.0, 1.15, sstep(.749, .760, y)), D = q < w * .8 ? .0105 * (1 - Math.sqrt(1 - e * e)) : .0105 * .4 + (q - w * .8) * lerp(.0105 / w * 1.3333, fl, sstep(w * .8, w * 1.05, q)), tip = r - D, ay = (y - .7540) / (y > .754 ? .0098 : .0074), zz = (q - .0108) / .0070, s = 1 - ay * ay - zz * zz, ala = s > 0 ? -.0650 + .0092 * Math.sqrt(s) : -.0650 - .012 * Math.min(1, -s);
  let n = smax(tip, ala, .0052); x -= .0004 * G((q - .0190) / .0036) * G((y - .754) / .009); x = smax(x, n, .0026);
  const hole = Math.hypot((y - .7487 - .10 * (q - .0066)) / .0031, (q - .0066) / .0036); x -= .0050 * Math.exp(-(hole ** 2.6)); return x;
}
// r: the raw person. full: how full the lips are. wide: how wide the nose is. Cuts the lower face finer, then lays it on a clean shape
export function finishFace(r, full = 1, wide = 1) {
  const P = Array.from(r.P), N = Array.from(r.N), T = Array.from(r.t), A = Array.from(r.a); let I = Array.from(r.I), nv = r.nv;
  const near = i => T[i] !== 2 && T[i] !== 3 && P[i * 3] > -.17 && P[i * 3 + 1] > .655 && P[i * 3 + 1] < .79 && Math.abs(P[i * 3 + 2]) < .07, fine = i => near(i) && Math.abs(P[i * 3 + 2]) < .027 && P[i * 3 + 1] > .700 && P[i * 3 + 1] < .775, LM = [.005, .0036, .0024, .0014];
  for (let pass = 0; pass < 4; pass++) { const M = new Map(), O = [], ok = pass < 2 ? near : fine, thin = i => P[i * 3 + 1] < .728 || P[i * 3 + 1] > .741 && P[i * 3 + 1] < .761, long = (a, b) => ok(a) && ok(b) && (pass < 3 || thin(a) || thin(b)) && Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) > LM[pass], mid = (a, b) => { const k = a < b ? a * 131072 + b : b * 131072 + a; if (M.has(k)) return M.get(k); const n = nv++; for (let j = 0; j < 3; j++) { P.push((P[a * 3 + j] + P[b * 3 + j]) / 2); N.push((N[a * 3 + j] + N[b * 3 + j]) / 2); } T.push(T[a] === T[b] ? T[a] : Math.min(T[a], T[b])); A.push((A[a] + A[b]) / 2); M.set(k, n); return n; };
    for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], s = [long(v[0], v[1]), long(v[1], v[2]), long(v[2], v[0])], n = s[0] + s[1] + s[2]; if (!n) { O.push(...v); continue; } if (n === 3) { const [x, y, z] = v, a = mid(x, y), b = mid(y, z), c = mid(z, x); O.push(x, a, c, a, y, b, c, b, z, a, b, c); continue; } const k = n === 1 ? s.indexOf(true) : (s.indexOf(false) + 1) % 3, x = v[k], y = v[(k + 1) % 3], z = v[(k + 2) % 3], a = mid(x, y); if (n === 1) O.push(x, a, z, a, y, z); else { const b = mid(y, z); O.push(a, y, b, x, a, b, x, b, z); } } I = O; }
  // weld by position so the shaping never opens a gap
  const id = new Int32Array(nv), key = new Map(), W = []; for (let i = 0; i < nv; i++) { const k = Math.round(P[i * 3] * 5000) + ',' + Math.round(P[i * 3 + 1] * 5000) + ',' + Math.round(P[i * 3 + 2] * 5000); let v = key.get(k); if (v === undefined) { key.set(k, v = W.length); W.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); } id[i] = v; }
  const wt = W.map(p => zone(...p)), on = wt.map(v => v > 0), nb = W.map(() => null); for (let t = 0; t < I.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = id[I[t + a]], q = id[I[t + b]]; if (on[p]) (nb[p] ??= new Set()).add(q); if (on[q]) (nb[q] ??= new Set()).add(p); }
  let Q = W.map(p => p.slice()); const ease = (n, f) => { for (let k = 0; k < n; k++) { const O = Q.map(p => p); for (let i = 0; i < Q.length; i++) if (nb[i]) { const m = [0, 0, 0]; for (const j of nb[i]) for (let c = 0; c < 3; c++) m[c] += Q[j][c]; const w = f(...W[i]) * wt[i]; O[i] = Q[i].map((v, c) => lerp(v, m[c] / nb[i].size, w)); } Q = O; } };
  ease(9, (x, y, z) => .5 * (1 - .85 * G((y - .762) / .016) * G(z / .024)));   // old creases outside the shaped part
  for (let i = 0; i < Q.length; i++) if (on[i]) { const p = Q[i], [, y, z] = p, az = Math.abs(z), k = sstep(-.115, -.095, p[0]) * sstep(.0405, .0285, az) * sstep(.683, .692, y) * sstep(.784, .774, y); if (k > 0) p[0] = lerp(p[0], front(y, z, full, wide), k); p[0] += .0040 * G((y - .6845) / .0082) * G(z / .0165) * wt[i] * sstep(-.115, -.09, p[0]) * (1 - k); }
  ease(16, (x, y, z) => .55 * sstep(.0245, .031, Math.abs(z)) * sstep(.058, .046, Math.abs(z)) * sstep(.778, .768, y));
  const F = W.map(() => [0, 0, 0]); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [id[I[t]], id[I[t + 1]], id[I[t + 2]]]; if (!on[a] && !on[b] && !on[c]) continue; const A0 = Q[a], e = Q[b].map((v, k) => v - A0[k]), f = Q[c].map((v, k) => v - A0[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (n[0] < 0 && A0[0] > -.092 && A0[1] > .69 && A0[1] < .778 && Math.abs(A0[2]) < .04) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; for (let k = 0; k < 3; k++) n[k] = -n[k]; } for (const v of [a, b, c]) for (let k = 0; k < 3; k++) F[v][k] += n[k]; }
  const oN = new Float32Array(nv * 3), oP = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { const v = id[i], n = F[v], q = Math.hypot(...n), w = on[v] && q > 0 && T[i] !== 2 ? sstep(0, .35, wt[v]) : 0; for (let k = 0; k < 3; k++) { oN[i * 3 + k] = lerp(N[i * 3 + k], w ? n[k] / q * 127 : 0, w); oP[i * 3 + k] = Q[v][k]; } if (wt[v] > 0 && !T[i]) A[i] = lerp(A[i], Math.max(A[i], 225), .95 * wt[v]); }
  return { ...r, P: oP, N: oN, t: Uint8Array.from(T), a: Uint8Array.from(A), I: Uint32Array.from(I), nv };
}
// how close each point of skin is to the hair, and each point of hair to the skin, from 0 to 1, so the hairline can be drawn soft
export function hairline(P, T, nv) {
  const S = [], H = [], o = new Float32Array(nv); for (let i = 0; i < nv; i++) if (P[i * 3 + 1] > .74 && (T[i] === 0 || T[i] === 1 || T[i] === 2)) (T[i] === 2 ? H : S).push(i);
  const go = (A, B, R) => { for (const i of A) { let a = 9, b = 9, c = 9; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (const j of B) { const d = (P[j * 3] - x) ** 2 + (P[j * 3 + 1] - y) ** 2 + (P[j * 3 + 2] - z) ** 2; if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else if (d < c) c = d; } const m = (Math.sqrt(a) * 2 + Math.sqrt(b) + Math.sqrt(c)) / 4; o[i] = clamp(1 - m / R); } }; go(S, H, .021); go(H, S, .016);
  // the line is evened out from point to point, or it shows the steps of the mesh
  { const M = new Map(), L = [...S, ...H].filter(i => o[i] > 0), D = .012, f = v => Math.floor(v / D), key = (x, y, z) => (x + 100) * 4e4 + (y + 100) * 200 + z + 100, q = new Float32Array(nv); for (const i of L) { const k = key(f(P[i * 3]), f(P[i * 3 + 1]), f(P[i * 3 + 2])); (M.get(k) || M.set(k, []).get(k)).push(i); }
    for (const i of L) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let s = 0, w = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of M.get(key(f(x) + a, f(y) + b, f(z) + c)) || []) { if ((T[i] === 2) !== (T[j] === 2)) continue; const d = Math.hypot(P[j * 3] - x, P[j * 3 + 1] - y, P[j * 3 + 2] - z); if (d < D) { const g = (1 - d / D) ** 2; s += g * o[j]; w += g; } } q[i] = s / w; } for (const i of L) o[i] = q[i]; }
  return o;
}
// writes the hairline into the finished shape and finds the trouser hems where they ended up
export function finishGeo(geo, hl, J) {
  const P = geo.attributes.position, S = geo.attributes.sh, T4 = geo.attributes.tg; let hem = 9; if (S) for (let i = 0; i < hl.length; i++) if (hl[i] > 0) S.setZ(i, hl[i]); for (let i = 0; i < P.count; i++) if (T4.getY(i) > .5) hem = Math.min(hem, P.getY(i)); J[6][2] = hem; return J;
}
// where the arms and legs bend, in the seat's own space: elbow, then unit lines to the shoulder and the wrist, for the right side and the left. Then the knee and the hem
const unit = v => { const q = Math.hypot(...v); return v.map(x => x / q); }, line = (a, b) => unit(b.map((x, k) => x - a[k]));
export function joints(P, T, nv, pilot) {
  const mean = f => { const s = [0, 0, 0]; let n = 0; for (let i = 0; i < nv; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; if (f(p, T[i])) { for (let k = 0; k < 3; k++) s[k] += p[k]; n++; } } return n ? s.map(v => v / n) : null; }, L = [];
  for (const s of [1, -1]) { const up = pilot && s < 0, E = up ? [-.052, .372, .258] : pilot ? [-.108, .278, .232] : [-.105, .275, .215], Sh = [-.185, .56, .17], Wr = up ? [.25, .392, .277] : [.148, .275, .1135]; L.push(E, line(E, Sh), line(E, Wr)); }
  let hem = 9, xk = -9; for (let i = 0; i < nv; i++) if (T[i] === 4) hem = Math.min(hem, P[i * 3 + 1]); void xk; const kn = mean((p, t) => t === 4 && p[1] > .2 && p[1] < .26 && p[0] > .3) || [.4, .22, 0]; L.push([kn[0], .2, hem]); return L;
}
// the folds themselves, drawn for each pixel. Returns height in meters, and how deep in a fold the point sits
export const FOLDS = `uniform vec3 uJ[7];uniform vec4 uFc;
float vh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(vh(i),vh(i+vec3(1,0,0)),f.x),mix(vh(i+vec3(0,1,0)),vh(i+vec3(1,1,0)),f.x),f.y),mix(mix(vh(i+vec3(0,0,1)),vh(i+vec3(1,0,1)),f.x),mix(vh(i+vec3(0,1,1)),vh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 cr1(float t){float c=.5+.5*cos(t*6.28318),v=pow(c,2.6);return vec2(.5-v,v);}
vec2 folds(vec3 p,int a){vec2 o=vec2(0.);vec3 q=vec3(p.xy,abs(p.z));float n1=vn(p*13.+uFc.w)-.5,n2=vn(p*19.+31.+uFc.w),n3=vn(p*41.+9.)-.5;
if(a==1){vec3 E=p.z<0.?uJ[3]:uJ[0],uS=p.z<0.?uJ[4]:uJ[1],uW=p.z<0.?uJ[5]:uJ[2],d=q-E;float t1=dot(d,uS),t2=dot(d,uW);vec3 ax=t1>t2?uS:uW;float t=max(t1,t2);vec3 rv=d-ax*t;float rl=length(rv),arm=1.-smoothstep(.060,.078,rl);
vec3 bi=normalize(uS+uW);float inn=smoothstep(-.5,.8,dot(rv/max(rl,1e-4),bi)),u=dot(d,normalize(uS-uW));
{vec2 c=cr1(u/.0265+n1*.8+n3*.25);float e=arm*exp(-pow(u/.058,2.))*mix(.10,1.,inn)*smoothstep(.12,.55,n2+.15);o+=vec2(c.x*.0030,c.y)*e;}
{float an=dot(rv,cross(ax,bi))/.045;vec2 c=cr1(t/.066+an*.34+n1*.9);float e=arm*smoothstep(.055,.10,t)*(1.-smoothstep(.17,.25,t))*smoothstep(.30,.75,n2)*.8;o+=vec2(c.x*.0030,c.y*.6)*e;}
{vec2 g=p.xy-vec2(-.150,.418);float gz=q.z-.136,r=length(vec3(g,gz*.7)),th=atan(g.x*.8-gz*1.3,g.y);vec2 c=cr1(th*1.05+n1*.55+.3);float e=smoothstep(.030,.062,r)*(1.-smoothstep(.075,.150,r))*smoothstep(.0,.035,g.y)*smoothstep(-.20,-.165,p.x);o+=vec2(c.x*.0026,c.y*.7)*e;}
{float b=(1.-smoothstep(.10,.14,q.z))*smoothstep(-.16,-.10,p.x);vec2 c=cr1((p.y+.10*q.z+.10*(p.x+.05))/.043+n1*.75);float e=b*smoothstep(.43,.31,p.y)*smoothstep(.215,.25,p.y)*smoothstep(.10,.6,n2+.1);o+=vec2(c.x*.0036,c.y*.8)*e;}}
else{{vec2 g=vec2(p.x+.05,(q.z-.02)*.9);float r=length(g),th=atan(g.y,g.x);vec2 c=cr1(th*1.55+n1*.7);float e=smoothstep(.02,.06,r)*(1.-smoothstep(.07,.17,r))*smoothstep(.17,.22,p.y);o+=vec2(c.x*.0036,c.y*.9)*e;}
{float kx=p.x-uJ[6].x+.055,e=exp(-pow(kx/.05,2.))*smoothstep(.28,.22,p.y)*smoothstep(.02,.1,p.y);vec2 c=cr1((p.y*.8+kx*.7)/.03+n1*.8);o+=vec2(c.x*.0028,c.y*.8)*e;}
{float h=p.y-uJ[6].z;vec2 c=cr1((h+.10*(p.x-uJ[6].x))/.032+n1*.9);float e=smoothstep(.010,.03,h)*exp(-pow((h-.035)/.055,2.))*smoothstep(.05,.45,n2+.12);o+=vec2(c.x*.0034,c.y*.85)*e;}}
return o;}
`;
// skin color: lips are drawn elsewhere. Warmer cheeks and nose, nostrils, and a shadow of beard on some. uFc.x beard, uFc.y lip color
export const SKIN = `{vec3 fp3=vPp;float az=abs(fp3.z),front=smoothstep(-.15,-.11,fp3.x)*step(.655,fp3.y);if(front>0.){float ck=exp(-pow(length(vec3((fp3.x+.092)*.8,fp3.y-.748,az-.043))/.021,2.)),nt=exp(-pow(length(fp3-vec3(-.051,.7625,0.))/.013,2.));c*=mix(vec3(1.),vec3(1.05,.90,.87),clamp(ck*.75+nt*.6,0.,1.)*front);
float ns=length(vec2((fp3.y-.7487-.10*(az-.0066))/.0031,(az-.0066)/.0036));c*=mix(1.,.16,(1.-smoothstep(.35,1.05,ns))*step(-.08,fp3.x));
float jaw=smoothstep(.745,.728,fp3.y+.18*max(0.,.02-az)*step(.722,fp3.y))*smoothstep(.655,.672,fp3.y)*smoothstep(-.17,-.13,fp3.x),mu=1.-smoothstep(.85,1.15,length(vec2(fp3.z/.024,(fp3.y-.7143)/.0115)));float sp=.75+.25*sin(fp3.y*5200.+sin(fp3.z*4100.)*2.)*(1.-smoothstep(.0002,.0008,fp));c=mix(c,c*vec3(.70,.74,.79),uFc.x*jaw*(1.-mu)*sp);}}`;
