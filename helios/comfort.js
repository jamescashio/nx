// The small things at each seat: a sewn headrest with a speaker by each ear, a cup holder that folds away, and a cradle with a gauge for the oxygen bottle.
import { THREE, TAU, ctex } from './kit.js';
import { clamp } from './geom.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const geo = (P, T, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg);

// ---------- the headrest ----------
// the seam lies in the groove that runs right round the pad, and the speakers sit on the inside of the two wings. Both were found by laying them on the sculpt (0.1 mm, seat frame, right side)
const LOOP = [[-2931,8000,778],[-2924,8055,778],[-2916,8115,778],[-2907,8185,778],[-2891,8276,778],[-2867,8403,778],[-2829,8607,778],[-2849,8827,778],[-2976,8905,778],[-3127,8901,778],[-3270,8843,778],[-3387,8739,778],[-3466,8602,778],[-3510,8471,778],[-3532,8361,778],[-3548,8278,778],[-3561,8211,778],[-3571,8153,778],[-3580,8101,778],[-3584,8050,778],[-3589,8000,778],[-3590,7949,778],[-3591,7896,778],[-3591,7836,778],[-3592,7766,778],[-3593,7677,778],[-3594,7554,778],[-3575,7402,778],[-3504,7281,778],[-3395,7213,778],[-3270,7187,778],[-3142,7194,778],[-3024,7243,778],[-2953,7377,778],[-2939,7544,778],[-2937,7667,778],[-2935,7757,778],[-2934,7829,778],[-2933,7890,778],[-2932,7946,778]];
const SPK = [[[-2795,7520,905],[-2793,7630,905],[-2791,7740,905],[-2790,7850,905],[-2788,7960,905],[-2783,8070,905],[-2765,8180,905],[-2743,8290,905],[-2722,8400,905]],[[-2746,7520,954],[-2744,7630,954],[-2742,7740,954],[-2740,7850,954],[-2738,7960,954],[-2732,8070,954],[-2715,8180,954],[-2694,8290,954],[-2673,8400,954]],[[-2693,7520,1003],[-2691,7630,1003],[-2690,7740,1003],[-2688,7850,1003],[-2687,7960,1003],[-2680,8070,1003],[-2662,8180,1003],[-2642,8290,1003],[-2622,8400,1003]],[[-2639,7520,1053],[-2637,7630,1053],[-2635,7740,1053],[-2633,7850,1053],[-2631,7960,1053],[-2624,8070,1053],[-2607,8180,1053],[-2589,8290,1053],[-2569,8400,1053]],[[-2582,7520,1102],[-2580,7630,1102],[-2579,7740,1102],[-2577,7850,1102],[-2575,7960,1102],[-2568,8070,1102],[-2553,8180,1102],[-2533,8290,1102],[-2514,8400,1102]],[[-2527,7520,1151],[-2525,7630,1151],[-2523,7740,1151],[-2521,7850,1151],[-2520,7960,1151],[-2513,8070,1151],[-2498,8180,1151],[-2479,8290,1151],[-2463,8400,1151]],[[-2472,7520,1200],[-2471,7630,1200],[-2469,7740,1200],[-2468,7850,1200],[-2467,7960,1200],[-2460,8070,1200],[-2444,8180,1200],[-2426,8290,1200],[-2414,8400,1200]]];
const spk = (u, v) => { const n = SPK.length - 1, m = SPK[0].length - 1, a = clamp(u) * n, b = clamp(v) * m, i = Math.min(n - 1, Math.floor(a)), j = Math.min(m - 1, Math.floor(b)), f = a - i, g = b - j; return [0, 1, 2].map(k => ((SPK[i][j][k] * (1 - f) + SPK[i + 1][j][k] * f) * (1 - g) + (SPK[i][j + 1][k] * (1 - f) + SPK[i + 1][j + 1][k] * f) * g) / 1e4); };
const spkN = (u, v) => { const h = .02, a = spk(u - h, v), b = spk(u + h, v), c = spk(u, v - h), d = spk(u, v + h), n = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize(); return n.x < 0 ? n.negate() : n; };
// a rounded panel on the wing: r runs from the middle to the rim, a goes round it
const pad = (r, a, off) => { const c = Math.cos(a), s = Math.sin(a), p = .5, u = .5 + .48 * r * Math.sign(c) * Math.abs(c) ** p, v = .5 + .48 * r * Math.sign(s) * Math.abs(s) ** p, q = spk(u, v), n = spkN(clamp(u, .03, .97), clamp(v, .03, .97)); return [q[0] + n.x * off, q[1] + n.y * off, q[2] + n.z * off]; };
export const EAR = [spk(.5, .5), spkN(.5, .5).toArray()];   // middle of a speaker and the way it points
let H = null; function headGeo() {
  if (H) return H; const seam = [], perf = [], rim = [];
  for (const s of [1, -1]) {
    seam.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(LOOP.map(p => V3(p[0] / 1e4, p[1] / 1e4, s * p[2] / 1e4)), true), 96, .0015, 6, true));
    { const P = [], T = [], I = [], nr = 5, na = 40; for (let i = 0; i <= nr; i++) for (let j = 0; j < na; j++) { const p = pad(i / nr, j / na * TAU, .0007); P.push(p[0], p[1], p[2] * s); T.push(p[2] / .0062 * 1.55, p[1] / .0107); if (i < nr) { const a = i * na + j, b = i * na + (j + 1) % na; s > 0 ? I.push(a, b, a + na, b, b + na, a + na) : I.push(a, a + na, b, b, a + na, b + na); } } perf.push(geo(P, T, I)); }
    rim.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 44 }, (_, j) => { const p = pad(1.03, j / 44 * TAU, .0006); return V3(p[0], p[1], p[2] * s); }), true), 88, .0013, 6, true));
  }
  return H = { seam, perf, rim };
}
export function headTrim({ K, M, rb }, G) {
  const o = { parent: G, kind: 'cabin' }, h = headGeo(), add = (g, m) => { const e = K.add(g, m, o); e.castShadow = false; return e; };
  M.perf ??= (() => { const t = ctex(64, 110, (c, w, k) => { c.clearRect(0, 0, w, k); c.fillStyle = 'rgba(38,41,48,.95)'; for (const [x, y] of [[.25, .25], [.75, .75]]) { c.beginPath(); c.arc(x * w, y * k, w * .185, 0, TAU); c.fill(); } }, { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, side: THREE.DoubleSide }); })();
  M.spkL ??= new THREE.MeshStandardMaterial({ color: 0xb9a48c, roughness: .55, emissive: 0x35c8ff, emissiveIntensity: 0 });
  h.seam.forEach(g => add(g, M.thread)); h.perf.forEach(g => { add(g, M.perf).renderOrder = 1; }); h.rim.forEach(g => add(g, M.spkL));
  for (const [k, m] of [[-1, M.red], [0, M.paint], [1, M.blueV]]) add(rb(.0022, .0042, .015, .0008), m).position.set(-.3835, .742 + k * .0043, 0);   // the house stripes on a small tab at the back
}
// rings of light that leave each speaker while the sound is on. Every seat has its own color, because every seat plays its own song
export function soundRings(X, { K }, S) {
  const n = S.length * 2 * 4, g = new THREE.TorusGeometry(1, .035, 6, 40).rotateY(Math.PI / 2), T = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }), n); T.userData.kind = 'fx'; T.visible = false; T.frustumCulled = false; X.root.add(T);
  const o = new THREE.Object3D(), c = new THREE.Color(), HUE = [.56, .08, .92, .36, .12, .66, .48], q = new THREE.Quaternion(), P = V3(), Xa = V3(1, 0, 0), [E, N] = EAR; let t = 0;
  T.setColorAt(0, c);
  K.anim((s, dt) => { const k = s.snd || 0; if (K.M.spkL) K.M.spkL.emissiveIntensity = 2.6 * k; T.visible = k > .01; if (!T.visible) return; t += dt || 0; const inv = X.root.matrixWorld.clone().invert(); let i = 0; S.forEach(({ G, i: id }) => { G.updateWorldMatrix(true, false); const m = inv.clone().multiply(G.matrixWorld); for (const sd of [1, -1]) for (let j = 0; j < 4; j++) { const u = (t * .55 + j / 4 + id * .13) % 1, d = V3(N[0], 0, N[2] * sd).normalize(); P.set(E[0], E[1], E[2] * sd).addScaledVector(d, .006 + .05 * u).applyMatrix4(m); q.setFromUnitVectors(Xa, d.transformDirection(m)); o.position.copy(P); o.quaternion.copy(q); o.scale.setScalar(.012 + .024 * u); o.updateMatrix(); T.setMatrixAt(i, o.matrix); T.setColorAt(i++, c.setHSL(HUE[id % 7], .9, .5).multiplyScalar(k * Math.sin(Math.PI * u) * 1.1)); } }); T.instanceMatrix.needsUpdate = T.instanceColor.needsUpdate = true; });
}

// ---------- the cup holder ----------
// a ring on a hinge at the front of the armrest, with four soft grips and a tray on two wires. It folds down flat against the armrest when nobody sits there
export const CUP = { x: .2055, y: .247, r: .0495 };
export function cupHolder({ K, M, rb, group }, G, z, m) {
  const { x, y, r } = CUP, hx = x - r, b = { parent: G, kind: 'cabin' }, F = group(G), T = group(F), f = { parent: F, kind: 'cabin' }, t = { parent: T, kind: 'cabin' }; F.position.set(hx, y - .003, z); T.position.set(r, 0, 0);
  K.add(rb(.012, .03, .044, .004), M.ring, { ...b, pos: [hx - .0125, y - .004, z] }); for (const e of [1, -1]) K.cyl(.0066, .012, M.metal, [hx, y - .003, z + e * .0152], 'z', { ...b, seg: 22 });
  K.cyl(.0066, .017, M.ring, [0, 0, 0], 'z', { ...f, seg: 22 }); K.add(rb(.016, .0072, .026, .003), M.metal, { ...f, pos: [.0065, 0, 0] });
  K.add(lathe([[.0392, -.0052], [.0446, -.0046], [.0458, -.002], [.0458, .002], [.0446, .0046], [.0392, .0052]]), M.metal, { ...f, pos: [r, 0, 0] }); K.add(lathe([[.0394, -.005], [.0374, -.0034], [.0368, 0], [.0374, .0034], [.0394, .005]]), M.black, { ...f, pos: [r, 0, 0] });
  for (let i = 0; i < 4; i++) { const a = (i + .5) * TAU / 4; K.add(rb(.0058, .0078, .013, .0022), M.black, { ...f, pos: [r + Math.cos(a) * .0347, .0006, Math.sin(a) * .0347], rot: [0, -a, 0] }); }
  K.add(new THREE.TorusGeometry(.0424, .0011, 6, 48).rotateX(Math.PI / 2), K.amb, { ...f, pos: [r, -.0048, 0] }).castShadow = false;
  for (const e of [1, -1]) K.tube([[0, -.003, .0422 * e], [0, -.03, .0422 * e], [0, -.0462, .0395 * e], [0, -.0525, .029 * e]], .0021, M.metal, t); K.cyl(.0305, .0036, M.ring, [0, -.0532, 0], 'y', { ...t, seg: 36 }); K.cyl(.0272, .0016, M.black, [0, -.0506, 0], 'y', { ...t, seg: 36 });
  K.anim(q => { const k = q.cup ?? (m.visible ? 0 : 1); F.rotation.z = -1.545 * k; T.scale.y = 1 - .9 * k; });
  return [x, y - .0496, z];
}

// ---------- the oxygen bottle's cradle ----------
// a stitched half sleeve holds it under the seat, with two straps, and a gauge on the valve that anyone can read from behind
export function cradle({ K, M, rb }, G, bx, by, br, bl, sd) {
  const o = { parent: G, kind: 'cabin' }, L = bl * .62, a0 = -2.88, a1 = -.78, arc = (r, len, u0, u1) => new THREE.CylinderGeometry(r, r, len, 30, 1, true, u0, u1 - u0).rotateX(Math.PI / 2), at = (r, a, z) => [bx + Math.sin(a) * r, by - Math.cos(a) * r, z];
  M.pouch ??= Object.assign(M.seatD.clone(), { side: THREE.DoubleSide }); M.gaugeO ??= new THREE.MeshStandardMaterial({ roughness: .4, map: ctex(128, 128, (c, w) => { c.fillStyle = '#f4f6f8'; c.fillRect(0, 0, w, w); c.lineWidth = 15; for (const [u, v, k] of [[2.4, 3.2, '#e5383b'], [3.2, 4, '#ffb020'], [4, 7, '#1fb35c']]) { c.strokeStyle = k; c.beginPath(); c.arc(64, 64, 44, u, v); c.stroke(); } c.strokeStyle = '#14181f'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + 38 * Math.cos(6.35), 64 + 38 * Math.sin(6.35)); c.stroke(); c.fillStyle = '#14181f'; c.beginPath(); c.arc(64, 64, 8, 0, TAU); c.fill(); c.textAlign = 'center'; c.font = '700 21px Figtree,Arial,sans-serif'; c.fillText('O₂', 64, 104); }) });
  const r = br + .0032, e = K.add(arc(r, L, a0, a1), M.pouch, { ...o, pos: [bx, by, 0] }); e.castShadow = true; const z = L / 2, P = []; for (let i = 0; i <= 8; i++) P.push(at(r, a0 + (a1 - a0) * i / 8, -z)); for (let i = 8; i >= 0; i--) P.push(at(r, a0 + (a1 - a0) * i / 8, z)); { const g = new THREE.CatmullRomCurve3(P.map(p => V3(...p)), true, 'catmullrom', .12); K.add(new THREE.TubeGeometry(g, 80, .0019, 6, true), M.thread, o).castShadow = false; }
  for (const s of [1, -1]) { K.add(arc(r + .0016, .015, a0 - .16, a1 + .08), M.strapB ??= Object.assign(M.black.clone(), { side: THREE.DoubleSide }), { ...o, pos: [bx, by, s * L * .27] }); const c = at(r + .0032, -1.95, s * L * .27); K.add(rb(.0046, .016, .019, .0018), M.metal, { ...o, pos: c, rot: [0, 0, -.38] }); K.add(rb(.02, .014, .018, .004), M.ring, { ...o, pos: [bx + br + .004, by + .012, s * L * .27] }); }
  const gz = sd * (bl / 2 + .013); K.cyl(.0138, .013, M.ring, [bx - .0165, by, gz], 'x', { ...o, seg: 28 }); K.add(new THREE.CircleGeometry(.0118, 28).rotateY(-Math.PI / 2), M.gaugeO, { ...o, pos: [bx - .0234, by, gz] }).castShadow = false; K.add(new THREE.TorusGeometry(.0124, .0014, 8, 30).rotateY(Math.PI / 2), M.metal, { ...o, pos: [bx - .0232, by, gz] });
}

// ---------- the rudder pedals ----------
// the lower half steers. The upper half is on its own hinge: press it with your toes and the wheel on that side brakes. g: the arm's group, q.toe: 0 to 1
export function pedal({ K, M, rb }, G) {
  const g = { parent: G, kind: 'cabin' }, B = K.group(G, [-.004, .0895, 0]), t = { parent: B, kind: 'cabin' }; M.alu ??= new THREE.MeshStandardMaterial({ color: 0x8d97a5, metalness: .55, roughness: .38 });
  K.add(rb(.016, .05, .02, .005), M.metal, { ...g, pos: [0, .025, 0] }); K.add(rb(.011, .064, .088, .005), M.alu, { ...g, pos: [-.004, .0535, 0] }); for (let i = 0; i < 3; i++) K.add(rb(.008, .0085, .074, .003), M.black, { ...g, pos: [-.0118, .0345 + i * .0185, 0] });
  for (const s of [1, -1]) { K.add(rb(.022, .038, .0034, .0015), M.ring, { ...g, pos: [-.0085, .068, s * .0452] }); K.cyl(.0052, .004, M.metal, [-.004, .0895, s * .0468], 'z', { ...g, seg: 18 }); } K.cyl(.0036, .092, M.metal, [-.004, .0895, 0], 'z', { ...g, seg: 14 });
  K.add(rb(.011, .064, .086, .005), M.alu, { ...t, pos: [0, .0385, 0] }); for (let i = 0; i < 3; i++) K.add(rb(.008, .0085, .072, .003), M.black, { ...t, pos: [-.0078, .0205 + i * .0175, 0] }); K.add(rb(.0075, .0022, .072, .001), M.red, { ...t, pos: [-.0052, .0668, 0] });
  K.cyl(.0062, .036, M.ring, [.0115, .064, 0], 'y', { ...g, seg: 18 }); K.cyl(.0028, .03, M.metal, [.0105, .096, 0], 'y', { ...g, seg: 12 });   // the brake cylinder behind it
  K.anim(q => { B.rotation.z = -.2 * (q.toe || 0); });
}
