// The cabin glass as it is built: three deep carbon frames, doors held by pins all round, and a see through display that clips to the inside.
// Sizes come from a strength model of this very shape (see PANE in aero5.js). Nothing here changes the outside of the aircraft.
import { THREE, sstep, ctex } from './kit.js';
import { ring, skinSeat, clamp, lerp } from './geom.js';
import { skin } from './x5.js';
import { word } from './brand.js';
export const FRAMES = [[3.71, .03, .066], [2.49, .03, .066], [1.3, .024, .056]];   // where each frame stands, how wide it is and how far it reaches in from the skin. The third is behind the back row's heads
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// a boxed rib swept round the body from angle a0 to a1, between two depths under the skin, with its inner corners eased
export function rib(xa, xb, a0, a1, d0, d1, da = 3, c = .0045) {
  const as = [a0]; for (let a = Math.ceil((a0 + .01) / da) * da; a < a1 - .01; a += da) as.push(a); as.push(a1);
  const F = [[xa, d0], [xa, d1 - c], [xa - c, d1], [xb + c, d1], [xb, d1 - c], [xb, d0]], P = [], T = [], I = [], n = as.length;
  F.forEach((p, k) => { const q = F[(k + 1) % 6], o = P.length / 3; for (let i = 0; i < n; i++) { P.push(...ring(p[0], as[i], -p[1]), ...ring(q[0], as[i], -q[1])); T.push(i / 6, 0, i / 6, 1); if (i < n - 1) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } });
  for (const [a, f] of [[a0, 1], [a1, 0]]) { const o = P.length / 3; for (const p of F) { P.push(...ring(p[0], a, -p[1])); T.push(0, 0); } for (let i = 1; i < 5; i++) f ? I.push(o, o + i + 1, o + i) : I.push(o, o + i, o + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const side = (s, a, b) => s > 0 ? [a, b] : [-b, -a];
export function frames(K, M) { for (const [x, w, d] of FRAMES) K.add(rib(x + w / 2, x - w / 2, -116, 116, .004, d), M.hoop, { kind: 'mech' }); }
// the edge of one display panel: a hairline border, the quarter turn clips that hold it and the one plug that feeds it
const EDGE = () => new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: .42, metalness: .3, side: THREE.DoubleSide });
function panel(K, M, lit, parent, pos, xa, xb, s, d, clips = [22, 58, 96], top = .06) {
  M.dispE ??= EDGE(); const o = { parent, pos, kind: 'mech' }, G = parent, at = p => pos ? p.map((v, i) => v + pos[i]) : p;
  for (const [a, b] of [[xa, xa - .007], [xb + .007, xb]]) K.add(rib(a, b, ...side(s, top, 115), d - .0015, d + .0025, 3, .0006), M.dispE, o).castShadow = false;
  for (const [a, b] of [[top, top + .16], [114.5, 115]]) K.add(skin(xa, xb, ...side(s, a, b), -d - .0006), M.dispE, o).castShadow = false;
  const Y = V3(0, 1, 0), knob = (x, a) => { const { n, f } = skinSeat(x, s * a), p = ring(x, s * a, -d - .004), q = new THREE.Quaternion().setFromUnitVectors(Y, V3(...n).negate()); for (const [r, h, m, u] of [[.0085, .005, M.nickel, 0], [.0062, .0065, M.black, .001]]) { const e = K.cyl(r, h, m, at([p[0] - n[0] * u, p[1] - n[1] * u, p[2] - n[2] * u]), 'y', { parent: G, kind: 'mech', seg: 18 }); e.quaternion.copy(q); e.castShadow = false; } const e = K.box(.011, .0025, .0022, M.nickel, at([p[0] - n[0] * .0046, p[1] - n[1] * .0046, p[2] - n[2] * .0046]), { parent: G, kind: 'mech' }); e.quaternion.copy(q); e.castShadow = false; void f; };
  for (const a of clips) { knob(xa - .0165, a); knob(xb + .0165, a); }
  { const xm = (xa + xb) / 2 + .16, a = 109.4, { n, f } = skinSeat(xm, s * a), p = ring(xm, s * a, -d - .007), F = V3(...f), N = V3(...n).negate(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, N, F.clone().cross(N))), put = (g, m, u, w = 0) => { const e = K.add(g, m, { parent: G, kind: 'mech', pos: at([p[0] - n[0] * u + f[0] * w, p[1] - n[1] * u + f[1] * w, p[2] - n[2] * u + f[2] * w]) }); e.quaternion.copy(q); e.castShadow = false; return e; };
    put(new THREE.BoxGeometry(.062, .009, .018), M.black, 0); put(new THREE.BoxGeometry(.01, .0105, .006), lit.cabin, 0, .018); K.tube([[xm - .012, a, d + .006], [xm - .012, a + 1.6, d + .011], [xm - .012, a + 4, d + .008], [xm - .012, a + 5.3, d + .0025]].map(([x, b, e]) => at(ring(x, s * b, -e))), .0034, M.black, { parent: G, kind: 'mech' }).castShadow = false; }
}
// what the display on the door shows while it works
function pic() { return ctex(1024, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; const T = (t, x, y, s, k = '#eaf6ff', al = 'left', b = 600) => { c.font = `${b} ${s}px Figtree,Arial,sans-serif`; c.textAlign = al; c.fillStyle = k; c.fillText(t, x, y); };
  c.strokeStyle = 'rgba(120,215,255,.95)'; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = i / 60 * w, y = h * .56 + 34 * Math.sin(i * .31) + 20 * Math.sin(i * .83 + 1); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.globalAlpha = .16; c.fillStyle = '#4fb8ff'; c.lineTo(w, h * .84); c.lineTo(0, h * .84); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = '#ffd37a'; c.lineWidth = 7; c.setLineDash([26, 18]); c.beginPath(); c.moveTo(90, h * .78); c.quadraticCurveTo(w * .45, h * .34, w * .9, h * .42); c.stroke(); c.setLineDash([]);
  for (const [x, y, n, d] of [[.24, .5, 'City', '1.6 NM'], [.55, .46, 'Bay bridge', '1.1 NM'], [.82, .5, 'East island', '1.5 NM']]) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * x, h * y); c.lineTo(w * x, h * y - 92); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * x, h * y, 9, 0, 7); c.fill(); T(n, w * x, h * y - 132, 38, '#fff', 'center'); T(d, w * x, h * y - 100, 28, '#bfe6ff', 'center', 500); }
  c.fillStyle = 'rgba(8,20,34,.66)'; c.beginPath(); c.roundRect(64, 66, 372, 176, 26); c.fill(); T('270 kt', 96, 142, 60); T('35,000 ft', 96, 202, 42, '#9fdcff', 'left', 500); word(c, w - 260, 84, 200); }, { flipY: true }); }
// pins all round one door, its two stiff edge rings and, on the right door, the glass that comes apart and the display that comes out
export function doorGlass(X, K, M, lit, s, G, pos, pane) {
  const o = { parent: G, pos, kind: 'mech' }, at = p => p.map((v, i) => v + pos[i]), DP = .026; for (const [a, b] of [[3.686, 3.661], [2.538, 2.51]]) K.add(rib(a, b, ...side(s, 3, 131.6), .012, .04), M.hoop, o);
  const PF = K.group(G), PR = K.group(G), PS = K.group(G), mv = [PF, PR, PS];
  for (let i = 0; i < 7; i++) { const a = s * lerp(13, 123, i / 6); for (const [P, x, hx, r] of [[PF, 3.6985, 3.6944, -1], [PR, 2.5015, 2.5056, 1]]) { K.cyl(.0055, .03, M.nickel, at(ring(x, a, -DP)), 'x', { parent: P, kind: 'mech', seg: 12 }).castShadow = false; const e = K.add(new THREE.RingGeometry(.006, .0105, 20).rotateY(r * Math.PI / 2), M.nickel, { pos: ring(hx, a, -DP), kind: 'mech' }); e.castShadow = false; } }
  for (const x of [3.676, 2.524]) K.tube(Array.from({ length: 20 }, (_, i) => at(ring(x, s * lerp(9, 116, i / 19), -.0445))), .0045, M.metal, { parent: G, kind: 'mech' }).castShadow = false;
  const tg = V3(...ring(3.1, s * 132)).sub(V3(...ring(3.1, s * 131))).normalize(); for (let i = 0; i < 8; i++) { const x = lerp(3.6, 2.6, i / 7), p = V3(...ring(x, s * 131.7, -DP)), e = K.cyl(.0055, .03, M.nickel, at(p.toArray()), 'y', { parent: PS, kind: 'mech', seg: 12 }); e.quaternion.setFromUnitVectors(V3(0, 1, 0), tg); e.castShadow = false; }
  K.anim(p => { const k = .022 * sstep(0, .03, p['gull' + (s > 0 ? 'R' : 'L')] || 0); PF.position.x = -k; PR.position.x = k; PS.position.copy(tg).multiplyScalar(-k); });
  const D = K.group(G), xa = 3.659, xb = 2.541, d = .022; mv.push(D); panel(K, M, lit, D, pos, xa, xb, s, d, [22, 58, 96], 5);
  if (s > 0) {
    X.dispG = D; const n = V3(...skinSeat(3.1, 62).n), live = new THREE.MeshBasicMaterial({ map: pic(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), film = new THREE.MeshPhysicalMaterial({ color: 0x9fd6ff, roughness: .1, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, emissive: 0x1a5a8a, emissiveIntensity: .25 });
    const face = (g, m, P) => { const e = K.add(g, m, { parent: P, pos, kind: 'glass' }); e.castShadow = false; e.renderOrder = 4; return e; }, uv = g => { const P = g.attributes.position.array, U = g.attributes.uv.array; for (let i = 0; i < U.length / 2; i++) { U[i * 2] = (xa - P[i * 3]) / (xa - xb); U[i * 2 + 1] = 1 - clamp((U[i * 2 + 1] * 360 - 6) / 108); } return g; };
    const pf = face(skin(xa - .006, xb + .006, 5.2, 114.6, -d), film, D), pl = face(uv(skin(xa - .02, xb + .02, 6, 114, -d - .001)), live, D); pl.renderOrder = 5; X.dispLive = live;
    // four sheets that stand off the door one after another
    X.layD = K.group(D, pos); const Y = [], tint = [[0xeaf4ff, .2], [0x7fd0c8, .22], [0x7fd0c8, .22]], L = X.layG = K.group(G), rim = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.5, 1.7), transparent: true }), path = off => { const P = [], u = 14, v = 22; for (let i = 0; i < v; i++) P.push(ring(3.655, lerp(5, 115, i / v), off)); for (let i = 0; i < u; i++) P.push(ring(lerp(3.655, 2.545, i / u), 115, off)); for (let i = 0; i < v; i++) P.push(ring(2.545, lerp(115, 5, i / v), off)); for (let i = 0; i < u; i++) P.push(ring(lerp(2.545, 3.655, i / u), 5, off)); return P; };
    ['layA', 'layB', 'layC'].forEach((k, i) => { const Q = Y[i] = K.group(L), off = -.001 - .005 * i, m = new THREE.MeshPhysicalMaterial({ color: tint[i][0], roughness: .06, transparent: true, opacity: tint[i][1], depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 }); face(skin(3.655, 2.545, 5, 115, off), m, Q); if (i) { const b = m.clone(); b.opacity = .34; for (const v of [[3.655, 3.58, 5, 115], [2.62, 2.545, 5, 115], [3.58, 2.62, 5, 10], [3.58, 2.62, 110, 115]]) face(skin(...v, off - .002), b, Q); } const c = new THREE.CatmullRomCurve3(path(off).map(p => V3(...p)), true, 'catmullrom', .05), e = K.add(new THREE.TubeGeometry(c, 160, i ? .0042 : .0022, 6, true), rim, { parent: Q, pos, kind: 'fx' }); e.castShadow = false; e.renderOrder = 5; X[k] = K.group(Q, pos); mv.push(Q, X[k]); }); mv.push(L, X.layD);
    const rimD = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.25, 2.1), transparent: true, opacity: 0 }), dr = K.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path(-d - .001).map(p => V3(...p)), true, 'catmullrom', .05), 160, .0052, 6, true), rimD, { parent: D, pos, kind: 'fx' }); dr.castShadow = false; dr.renderOrder = 5; live.map.wrapS = THREE.RepeatWrapping;
    const iq = new THREE.Quaternion(), w = V3();
    K.anim(p => { const k = p.lay || 0, t = p.dk || 0, on = p.dm; L.visible = k > .004; rim.opacity = Math.min(1, k * 3); pane.visible = !L.visible; [1.12, .76, .42].forEach((u, i) => { Y[i].position.copy(n).multiplyScalar(u * k); X[['layA', 'layB', 'layC'][i]].userData.out = k > .5; }); X.layD.userData.out = k > .5 && on > .5;
      pf.visible = pl.visible = on != null; { const m = live.map, f = p.dfl ? -1 : 1, g = p.dfl > 1 ? -1 : 1; if (m.repeat.x !== f || m.repeat.y !== g) { m.repeat.set(f, g); m.offset.set(f < 0 ? 1 : 0, g < 0 ? 1 : 0); } live.opacity = on || 0; live.color.setScalar(1.35); const off = clamp(Math.max(t * 5, k * 3)); rimD.opacity = off; dr.visible = off > .01; film.opacity = .1 + .24 * off; } iq.copy(G.quaternion).invert(); const a = Math.min(1, t), b = Math.max(0, t - 1); w.set(.0, -.34 * b, 1.15 * b).applyQuaternion(iq); D.position.copy(n).multiplyScalar(-.16 * a).add(w); });
  }
  (X.glassMv ??= []).push(...mv);
}
// the panels that do not move: two under the windshield, four behind the doors
export function displays(X, K, M, lit) { for (const s of [1, -1]) { panel(K, M, lit, null, null, 5.697, 3.728, s, .03, [16, 40, 64, 88, 110]); panel(K, M, lit, null, null, 2.472, 1.315, s, .022); panel(K, M, lit, null, null, 1.285, .64, s, .022); } }
