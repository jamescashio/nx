// The seats. Shapes come from seatdata.js; the frame, the crush block, the scissor legs, the floor tracks and the moving parts are built here.
import { THREE, nlf } from './kit.js';
import { HDRS, SEAMS, B64S } from './seatdata.js';
import { clamp, lerp } from './geom.js';
void nlf;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const HREST = .600;   // the quilting stops here, at a cross seam
export const BACK = .0375;   // the new shell is this much slimmer than the first one, so what hangs on its back moved ahead with it
export const TILT = .2;
// the crush block under each seat, metres: floor of the seat frame, bottom and top of the block, its ends, half width, and the farthest it folds. It is cut narrower at the bottom, so it starts to give at 2,000 lb (8.9 kN) and ends at 3,000 lb (13.3 kN).
export const BLOCK = { fl: -.16, y0: -.1385, y1: -.0125, x0: -.175, x1: .135, z: .125, cut: 2 / 3, max: .092 };
let G3 = null;
export function seatGeo() {
  if (G3) return G3; const bin = Uint8Array.from(atob(B64S), c => c.charCodeAt(0)).buffer;
  const part = names => { const P = [], N = [], T = [], C = [], I = []; let o = 0; for (const k of names) { const [n, ni, q] = HDRS[k], p = new Int16Array(bin, q, n * 3), t = new Int16Array(bin, q + n * 6, n * 2), m = new Int8Array(bin, q + n * 10, n * 3), a = new Uint8Array(bin, q + n * 13, n), ix = new Uint16Array(bin, q + n * 14, ni);
    for (const s of [1, -1]) { for (let i = 0; i < n; i++) { P.push(p[i * 3] / 16000, p[i * 3 + 1] / 16000, s * p[i * 3 + 2] / 16000); N.push(m[i * 3] / 127, m[i * 3 + 1] / 127, s * m[i * 3 + 2] / 127); const u = t[i * 2] / 8192; T.push(s > 0 ? u : 1 - u, t[i * 2 + 1] / 8192); const c = (a[i] / 255) ** .72; C.push(c, c, c); } for (let i = 0; i < ni; i += 3) s > 0 ? I.push(ix[i] + o, ix[i + 1] + o, ix[i + 2] + o) : I.push(ix[i] + o, ix[i + 2] + o, ix[i + 1] + o); o += n; } }
    const g = new THREE.BufferGeometry(); for (const [k, v, w] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, w)); g.setIndex(I); return g; };
  // a sewn cord in each groove
  const cord = (() => { const P = [], N = [], I = [], m = 5, r = .0021; for (const L of Object.values(SEAMS)) for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3(L.map(q => V3(q[0] / 1e4, q[1] / 1e4, s * q[2] / 1e4))), n = 44, F = c.computeFrenetFrames(n), b = P.length / 3; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); for (let j = 0; j < m; j++) { const a = j / m * Math.PI * 2, d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); P.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); N.push(d.x, d.y, d.z); if (i < n) { const k = b + i * m + j, l = b + i * m + (j + 1) % m; I.push(k, l, k + m, l, l + m, k + m); } } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g; })();
  return G3 = [part(['back', 'cush', 'head']), part(['shell']), cord];
}
// aluminum honeycomb standing on end. The two ends are cut on a slope, so open cells show there. Only what can be seen is drawn, in rings that can fold as it crushes
const HB = { rows: 9 }; let HC = null;
function comb() {
  if (HC) return HC; const { x0, x1, z, y0, y1, cut } = BLOCK, s = .0098, dx = s * 1.5, dz = s * Math.sqrt(3), P = [], I = [], M = HB.rows, seen = new Set(), xm = (x0 + x1) / 2, hw = (x1 - x0) / 2, nx = Math.floor((x1 - x0 - 2 * s) / dx), nz = Math.floor((2 * z - 2 * s) / dz), wx = nx * dx, wz = nz * dz, lo = x => lerp(y0, y1, clamp((Math.abs(x - xm) / hw - cut) / (1 - cut)));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const cx = xm - wx / 2 + i * dx, cz = -wz / 2 + j * dz + (i & 1 ? dz / 2 : 0) - dz / 4; if (Math.abs(cx - xm) < hw * cut - .02 && j > 1 && j < nz - 1) continue; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = a + Math.PI / 3, A = [cx + s * Math.cos(a), cz + s * Math.sin(a)], B = [cx + s * Math.cos(b), cz + s * Math.sin(b)], key = [Math.round((A[0] + B[0]) * 5e3), Math.round((A[1] + B[1]) * 5e3)].join(); if (seen.has(key)) continue; seen.add(key); const ya = lo(A[0]), yb = lo(B[0]); if (ya > y1 - .004 && yb > y1 - .004) continue; const o = P.length / 3; for (let r = 0; r <= M; r++) { P.push(A[0], lerp(ya, y1, r / M), A[1], B[0], lerp(yb, y1, r / M), B[1]); if (r < M) { const q = o + r * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.p = P.slice(); g.userData.s = -1; return HC = g;
}
// crush it by s metres: it folds from the bottom up, a layer at a time, like a real block
function crush(g, s) { if (Math.abs(s - g.userData.s) < 1e-5) return; g.userData.s = s; const { y0, y1 } = BLOCK, H = y1 - y0, A = g.attributes.position.array, P = g.userData.p, n = P.length / 3, dn = H * .8, f = clamp(s / dn), M = HB.rows; for (let i = 0; i < n; i++) { const t = (P[i * 3 + 1] - y0) / H, r = Math.round(t * M), packed = Math.min(t, f), y = y0 + packed * H * .2 + Math.max(0, t - f) * H, k = f > .002 && t < f + .06 && r % 2 && t < .99 ? .0032 * clamp((f - t + .06) / .08) : 0, a = Math.atan2(P[i * 3 + 2], P[i * 3] + .02); A[i * 3] = P[i * 3] + Math.cos(a) * k; A[i * 3 + 1] = y; A[i * 3 + 2] = P[i * 3 + 2] + Math.sin(a) * k; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
// all eight scissor bars of a seat in one shape, shared by every seat and laid out again whenever the seats move down
let LG = null; function legs(rb) {
  if (LG) return LG; const { y0, y1, x0, x1, z } = BLOCK, yb = y0 + .008, yt = y1 - .008, xa = x0 + .012, W0 = x1 - x0 - .024, H0 = yt - yb, L = Math.hypot(W0, H0), out = {}, sets = { bar: [], pin: [] };
  const put = (k, g, zc, d, dx = 0) => { g = g.index ? g.toNonIndexed() : g; sets[k].push({ p: Float32Array.from(g.attributes.position.array, (v, i) => i % 3 ? v : v + dx), n: g.attributes.normal.array, zc, d }); };
  for (const s of [1, -1]) for (const d of [1, -1]) { const zc = s * (z + .0105) + s * (d > 0 ? .0045 : -.0005); put('bar', rb(L + .012, .013, .0042, .0018), zc, d); for (const e of [-1, 1]) put('pin', new THREE.CylinderGeometry(.0052, .0052, .0065, 14).rotateX(Math.PI / 2), zc, d, e * L / 2); if (d > 0) put('pin', new THREE.CylinderGeometry(.0062, .0062, .0125, 16).rotateX(Math.PI / 2), zc - s * .0025, d); }
  for (const k in sets) { const n = sets[k].reduce((a, q) => a + q.p.length, 0), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n / 3 * 2), 2)); out[k] = g; }
  let was = -1; out.set = s => { if (Math.abs(s - was) < 1e-5) return; was = s; const h = H0 - s, w = Math.sqrt(Math.max(1e-6, L * L - h * h)), a = Math.atan2(h, w), X = xa + W0 / 2 + (w - W0) / 2, Y = yb + h / 2; for (const k in sets) { const P = out[k].attributes.position, N = out[k].attributes.normal; let o = 0; for (const { p, n, zc, d } of sets[k]) { const cs = Math.cos(a), sn = d * Math.sin(a); for (let i = 0; i < p.length; i += 3, o += 3) { P.array[o] = X + p[i] * cs - p[i + 1] * sn; P.array[o + 1] = Y + p[i] * sn + p[i + 1] * cs; P.array[o + 2] = zc + p[i + 2]; N.array[o] = n[i] * cs - n[i + 1] * sn; N.array[o + 1] = n[i] * sn + n[i + 1] * cs; N.array[o + 2] = n[i + 2]; } } P.needsUpdate = N.needsUpdate = true; } }; out.set(0); return LG = out;
}
// the part that stays on the floor. F: its group, at the seat's own origin. turn: a turntable instead of tracks
export function seatBase(K, M, rb, F, B, turn) {
  const o = { parent: F, kind: 'cabin' }, b = { parent: B, kind: 'cabin' }, { fl, y0, y1, x0, x1, z, max } = BLOCK, xm = (x0 + x1) / 2, keep = (m, f = .002) => { m.userData.keep = true; m.userData.fine = f; return m; };
  M.comb ??= new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: .75, roughness: .38, side: THREE.DoubleSide, emissive: 0x596270, emissiveIntensity: .16 }); M.aluS ??= new THREE.MeshStandardMaterial({ color: 0xb4bbc6, metalness: .8, roughness: .34 });
  if (turn) { K.cyl(.168, .007, M.aluS, [-.04, fl + .0035, 0], 'y', { ...o, seg: 56 }); K.cyl(.156, .006, M.ring, [-.04, fl + .0095, 0], 'y', { ...o, seg: 56 }); }
  else for (const s of [1, -1]) { const zt = s * .115; K.add(rb(.6, .0085, .034, .003), M.aluS, { ...o, pos: [0, fl + .0043, zt] }); K.add(rb(.59, .0088, .009, .002), M.black, { ...o, pos: [0, fl + .0046, zt] }); for (const e of [1, -1]) { K.add(rb(.02, .0125, .038, .0035), M.ring, { ...o, pos: [e * .295, fl + .0063, zt] }); K.cyl(.0042, .003, M.metal, [e * .295, fl + .0132, zt], 'y', { ...o, seg: 12 }); } for (let i = 0; i < 12; i++) K.cyl(.0072, .009, M.black, [-.275 + i * .05, fl + .0046, zt], 'y', { ...o, seg: 14 }); for (const x of [x0 + .02, x1 - .02]) K.add(rb(.046, .008, .03, .003), M.servo, { ...o, pos: [x, fl + .0115, zt] }); }
  K.add(rb(x1 - x0 + .03, .0065, z * 2 + .022, .0025), M.ring, { ...o, pos: [xm, y0 - .0033, 0] }); K.add(rb(x1 - x0 + .03, .0065, z * 2 + .022, .0025), M.ring, { ...b, pos: [xm, y1 + .0033, 0] });   // plates under and over the block
  const g = comb(), h = keep(K.add(g, M.comb, o)); h.castShadow = false; h.frustumCulled = false;
  // two pairs of scissor legs carry every fore and aft load and let the seat move one way only: down
  for (const s of [1, -1]) { const zz = s * (z + .0205); K.add(rb(x1 - x0 + .01, .014, .004, .0015), M.ring, { ...o, pos: [xm, y0 + .008, zz] }); K.add(rb(x1 - x0 + .01, .014, .004, .0015), M.ring, { ...b, pos: [xm, y1 - .008, zz] }); }
  const a = legs(rb); for (const [k, m] of [['bar', M.aluS], ['pin', M.ring]]) { const q = keep(K.add(a[k], m, o), .001); q.castShadow = false; q.frustumCulled = false; }
  // a red flag stands in front of the block. A seat that has gone down has pushed it over, and it stays over
  const flag = K.group(F, [x1 + .008, y0 + .005, z * .72]); keep(K.add(rb(.016, .05, .0022, .0008), M.red, { parent: flag, kind: 'cabin', pos: [0, .025, 0] })).castShadow = false;
  return s => { s = clamp(s, 0, max); crush(g, s); a.set(s); flag.rotation.z = -Math.acos(clamp((.091 - s) / .05)); };
}
