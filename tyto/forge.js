// Shapes with clean edges: the forged wheel face, soft cushions, the bolted foot of a post, air vents, the closed sides of the goggles and the pivot at the top of each wheel leg.
import { THREE, TAU, clamp, lerp, sstep } from './kit.js';
const geo = (P, I, K) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (K) g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; };
// One dished face with eight pockets. The mesh follows the outline of each pocket, so every edge is a true curve. Returns r wide geometry facing f (1 or -1)
const Q0 = .1, Q1 = .575, QC = .335, QR = .112, ES = 2 / 3.4, NP = 8;
const rays = (() => { const o = new Set(), A = []; const add = a => { a = ((a % TAU) + TAU) % TAU; const k = Math.round(a * 1e5); if (!o.has(k)) { o.add(k); A.push(a); } }; for (let i = 0; i < 34; i++) add((i + .5) / 34 * TAU); return A.sort((a, b) => a - b); })();
export function wheelFace(r, w, f) {
  const P = [], K = [], I = [], half = Math.PI / NP, wide = q => half * lerp(.62, .74, clamp((q - .22) / .23)), z = q => w * .34 + .055 * r * (sstep(.36, .56, q) + .5 * sstep(.3, .12, q)) + .009;
  // rings: [how far out from the pocket edge, or how far in when negative, how deep, how bright]
  const RG = [[1, 0, 1], [.66, 0, 1], [.36, 0, 1], [.14, 0, 1], [.032, .0007, 1], [0, .0034, .95], [-.024, .009, .7], [-.042, .03, .16], [-.0425, .0302, .035], [-1, .0302, .03]], S = [];
  for (let i = 0; i < rays.length; i++) { const a = rays[i], c = Math.cos(a), s = Math.sin(a), eu = Math.sign(c) * Math.abs(c) ** ES * QR, ev = Math.sign(s) * Math.abs(s) ** ES; S.push([eu, ev]); }
  // where the straight line through the pocket edge meets the border of its slice. Corners are added so the slices join without a gap
  const edge = (eu, ev) => { const v = ev * wide(QC + eu), q = QC + eu, k = Math.min(eu > 1e-9 ? (Q1 - QC) / eu : eu < -1e-9 ? (Q0 - QC) / eu : 9e9, Math.abs(v) > 1e-9 ? half / Math.abs(v) : 9e9); return [QC + eu * k, v * k, q, v]; };
  const L = S.map(([u, v]) => edge(u, v)), out = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; out.push(a); const sa = Math.abs(Math.abs(a[1]) - half) < 1e-6, sb = Math.abs(Math.abs(b[1]) - half) < 1e-6; if (sa !== sb) { const C = [Math.abs((sa ? b : a)[0] - Q1) < 1e-6 ? Q1 : Q0, Math.sign((sa ? a : b)[1]) * half]; out.push([C[0], C[1], (a[2] + b[2]) / 2, (a[3] + b[3]) / 2]); } }
  const m = out.length, n = RG.length; for (let t = 0; t < NP; t++) { const a0 = t / NP * TAU, base = P.length / 3; for (const [k, d, b] of RG) for (const [bq, bv, eq, ev] of out) { let q, v; if (k >= 0) { q = lerp(eq, bq, k); v = lerp(ev, bv, k); } else { q = lerp(eq, QC, -k); v = lerp(ev, 0, -k); } const a = a0 + v; P.push(Math.cos(a) * q * r, Math.sin(a) * q * r, f * (z(q) - d)); K.push(.69 * b, .72 * b, .755 * b); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const j2 = (j + 1) % m, A = base + i * m + j, B = A + m, C = base + i * m + j2, D = C + m; f > 0 ? I.push(A, C, B, C, D, B) : I.push(A, B, C, C, B, D); } }
  const g = geo(P, I, K); g.computeVertexNormals(); return g;
}
// A cushion: a box with fully round edges and corners and a slight crown on top
export function cushion(w, h, d, r, crown = .003, k = 6) {   // k: steps round each corner. Small parts need only a few
  const ax = (L, n) => { const e = L / 2, o = []; for (let i = 0; i <= k; i++) o.push(-e + r * (1 - Math.cos(i / k * Math.PI / 2))); for (let i = 1; i < n; i++) o.push(lerp(-e + r, e - r, i / n)); for (let i = k; i >= 0; i--) o.push(e - r * (1 - Math.cos(i / k * Math.PI / 2))); return o; };
  const X = ax(w, k > 3 ? 8 : 1), Y = ax(h, 1), Z = ax(d, k > 3 ? 4 : 1), P = [], N = [], I = [], H = [w / 2, h / 2, d / 2], pt = p => { const c = p.map((v, k) => clamp(v, -(H[k] - r), H[k] - r)), e = p.map((v, k) => v - c[k]), q = Math.hypot(...e) || 1, n = e.map(v => v / q), o = c.map((v, k) => v + n[k] * r); if (n[1] > 0) o[1] += crown * n[1] * (1 - (o[0] / H[0]) ** 2) * (1 - (o[2] / H[2]) ** 2); P.push(...o); N.push(...n); };
  const face = (A, B, f, s) => { const b = P.length / 3; for (const u of A) for (const v of B) pt(f(u, v)); const n = B.length; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = b + i * n + j, c = a + n; s ? I.push(a, a + 1, c, c, a + 1, c + 1) : I.push(a, c, a + 1, a + 1, c, c + 1); } };
  face(X, Z, (u, v) => [u, H[1], v], 1); face(X, Z, (u, v) => [u, -H[1], v], 0); face(X, Y, (u, v) => [u, v, H[2]], 0); face(X, Y, (u, v) => [u, v, -H[2]], 1); face(Y, Z, (u, v) => [H[0], u, v], 0); face(Y, Z, (u, v) => [-H[0], u, v], 1);
  const g = geo(P, I); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); { const c = new Float32Array(P.length / 3 * 2); for (let i = 0; i < c.length / 2; i++) { c[i * 2] = P[i * 3] / .1; c[i * 2 + 1] = P[i * 3 + 2] / .1; } g.setAttribute('uv', new THREE.BufferAttribute(c, 2)); } return g;
}
// The foot of a post: a round flange on the floor, a short collar that grips the tube, and four bolts. Returns [flange and collar, bolts], standing on y = 0
export function postFoot(r) {
  const p = [[0, 0], [r * 3.1, 0], [r * 3.2, .0012], [r * 3.2, .0038], [r * 3.05, .0052], [r * 1.75, .0062], [r * 1.5, .0085], [r * 1.38, .013], [r * 1.34, .026], [r * 1.26, .0285], [r * 1.0, .0288]].map(v => new THREE.Vector2(...v)), B = []; for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; B.push(new THREE.CylinderGeometry(r * .3, r * .3, .0042, 6).translate(Math.cos(a) * r * 2.4, .0072, Math.sin(a) * r * 2.4), new THREE.CylinderGeometry(r * .44, r * .44, .0014, 20).translate(Math.cos(a) * r * 2.4, .0058, Math.sin(a) * r * 2.4)); }
  return [new THREE.LatheGeometry(p, 40), B];
}
// A round air vent: a metal bezel, a dark cup behind it, five tilted vanes with thin bright front edges and a small tab to turn them. Faces +z. [shape, 0 metal, 1 vane, 2 cup]
export function ventGeo(r) {
  const v = L => L.map(([x, y]) => new THREE.Vector2(x * r, y)), lathe = (L, n) => new THREE.LatheGeometry(v(L), n).rotateX(Math.PI / 2), o = [[lathe([[1.16, -.004], [1.17, .001], [1.12, .0048], [1.03, .0058], [.95, .0046], [.92, .002]], 48), 0], [lathe([[.94, .003], [.9, -.002], [.84, -.006], [.5, -.0075], [0, -.008]], 36), 2]];
  for (let i = -2; i <= 2; i++) { const y = i * r * .34, w = 2 * Math.sqrt(Math.max(.05, .86 - (i * .34) ** 2)) * r; o.push([new THREE.BoxGeometry(w, .0013, .009).rotateX(.5).translate(0, y, -.001), 1], [new THREE.BoxGeometry(w, .0011, .0009).translate(0, y - .0021, .0031), 0]); }
  o.push([new THREE.CapsuleGeometry(r * .085, r * .34, 4, 10).translate(0, 0, .0042), 0]); return o;
}
// The goggle frame as one closed loop, a dark foam skirt behind it and a joint on each side where the strap goes in. ring(y) gives the top (1) or bottom (-1) edge of the lens
export function goggleSides({ ring, grid, tube }) {
  const top = ring(1), bot = ring(-1), side = s => Array.from({ length: 5 }, (_, i) => { const y = 1 - (i + 1) / 3, b = 1 - .1 * y * y, a = s * 1.42; return [-.185 + .139 * b * Math.cos(a) - .001, .798 + .035 * y, .1 * b * Math.sin(a)]; }), L = [...top, ...side(1), ...bot.slice().reverse(), ...side(-1).reverse()];
  const sm = [...L, L[0]], n = sm.length - 1, sd = sm.map(p => sstep(.055, .088, Math.abs(p[2]))), dy = sm.map(p => (p[1] - .798) / .035), m = 5, skirt = grid(n, m, (u, v) => { const i = Math.round(u * n), p = sm[i], k = Math.sin(v * Math.PI / 2), c = sd[i]; return [p[0] - lerp(.006 * v + .010 * k, .016 * v, c), .798 + .035 * dy[i] * (1 - .09 * k), p[2] * (1 - .035 * k)]; });
  const jt = s => cushion(.026, .038, .0075, .0036, 0, 3).rotateY(s * -.2).translate(-.181, .7995, s * .0982); return [tube(sm, .0055, 96, 7), skirt, jt(1), jt(-1)];
}
// The pivot at the top of a wheel leg, along z: a painted barrel with a raised collar at each end, then a steel pin and its washer. pin: how far the pin sticks out
export function trunnion(r, L, pin) {
  const v = q => q.map(([x, z]) => new THREE.Vector2(x, z)), h = L / 2, rot = g => g.rotateX(Math.PI / 2), half = [[r, 0], [r, h - .03], [r * 1.03, h - .027], [r * 1.14, h - .022], [r * 1.16, h - .019], [r * 1.16, h - .006], [r * 1.12, h - .002], [r * 1.02, h], [r * .62, h], [r * .56, h - .004], [r * .4, h - .004]], p = r * .4;
  const pins = [1, -1].map(s => rot(new THREE.LatheGeometry(v([[p, h - .005], [p, h + pin - .003], [p * .86, h + pin], [0, h + pin]].map(([x, z]) => [x, z * s])).slice()[s > 0 ? 'slice' : 'reverse'](), 28)));
  return [rot(new THREE.LatheGeometry(v([...[...half].reverse().map(([x, z]) => [x, -z]), ...half.slice(1)]), 40)), ...pins];
}
// A bracket that holds one end of that pivot: a tapered plate from the pin up to the roof of the bay, a boss round the pin and a bolted foot. Drawn in the x, y plane, h: how far up the roof is. [plate and foot, bolts]
export function legBracket(r, h, t = .012) {
  const s = new THREE.Shape(), w = r * 1.5, f = Math.max(w * 1.25, h * .34); s.moveTo(-f, h); s.lineTo(-w * .96, r * .25); s.absarc(0, 0, w, Math.PI * .92, Math.PI * 2.08, false); s.lineTo(f, h); s.closePath(); const plate = new THREE.ExtrudeGeometry(s, { depth: t - .003, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -(t - .003) / 2);
  return [plate, new THREE.TorusGeometry(r * .72, r * .16, 8, 28).translate(0, 0, t / 2), new THREE.TorusGeometry(r * .72, r * .16, 8, 28).translate(0, 0, -t / 2), new THREE.BoxGeometry(f * 2.1, .01, t * 3.4).translate(0, h - .004, 0), ...[-1, 1].flatMap(a => [-1, 1].map(b => new THREE.CylinderGeometry(.0055, .0055, .006, 6).translate(a * f * .82, h - .011, b * t * 1.15)))];
}
// The boarding ladder: three nested sections that slide out of each other, on a hinge under the floor. It swings clear of the belly first, then it slides out. The steps and the feet turn on the way, so they always end up level.
// x, y: the hinge. a: how far it swings. far: from the hinge to the ground along the ladder. tilt: how far the body leans back while people board
export function boardingLadder({ lo, add, M, st, rb, joined, x, y, a, far, tilt }) {
  const alu = st({ color: 0xb4bcc6, metalness: .86, roughness: .36 }), mat = st({ color: 0xffffff, vertexColors: true, roughness: .82, metalness: .05 }), LS = .585, turn = -(a + tilt), foot = far - .036 / Math.sin(turn), slide = (foot + .006 - LS) / 2, g = new THREE.Group(), all = [], secs = [], level = [], Z = [.19, .1685, .1485], W = [.0165, .0155, .0145], D = [.042, .035, .028];
  const tint = (q, h) => { const c = new THREE.Color(h), n = q.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); return q; }, bar = (w, h, l, r) => rb(w, h, l, r).rotateY(Math.PI / 2), pin = (r, l, n = 18) => new THREE.CylinderGeometry(r, r, l, n).rotateX(Math.PI / 2), put = (q, m, p, pos) => { const o = add(q, m, p, pos); all.push(o); return o; };
  g.position.set(x, y, 0); lo.add(g);
  for (let i = 0; i < 3; i++) { const s = new THREE.Group(), z = Z[i], A = [], B = []; g.add(s); secs.push(s);
    for (const f of [z, -z]) { const o = Math.sign(f); A.push(bar(W[i], D[i], LS, .0045).translate(LS / 2, 0, f)); B.push(tint(new THREE.BoxGeometry(LS - .09, .007, .0012).translate(LS / 2 - .012, 0, f + o * (W[i] / 2 + .0002)), 0x15181c)); if (i < 2) B.push(tint(bar(W[i] + .009, D[i] + .01, .036, .006).translate(LS - .012, 0, f - o * .002), 0x1b1f25)); if (!i) A.push(pin(.027, W[0] + .006, 28).translate(0, 0, f)); }
    for (const k of [1, 2]) { const u = far * (k + i * 2) / 7 - slide * i, w = 2 * z - W[i] - .003, t = new THREE.Group(); t.position.set(u, 0, 0); s.add(t); level.push([t, i]); A.push(pin(.0062, 2 * z + W[i] + .008).translate(u, 0, 0));
      put(rb(.088, .017, w, .006), alu, t); const R = [tint(new THREE.BoxGeometry(.0105, .0042, w - .02).translate(.0345, .0098, 0), 0xe0a22a)]; for (let j = 0; j < 7; j++) R.push(tint(new THREE.BoxGeometry(.0052, .0042, w - .02).translate(.0225 - j * .0092, .0098, 0), 0x16191d)); put(joined(R), mat, t); }
    if (i === 2) for (const f of [z, -z]) { const t = new THREE.Group(); t.position.set(foot - slide * 2, 0, f); s.add(t); level.push([t, -1]); put(joined([rb(.03, .026, W[2] + .012, .006).translate(0, -.004, 0), pin(.0075, W[2] + .022)]), alu, t); const R = [tint(rb(.08, .024, .044, .006).translate(0, -.024, 0), 0x17191d)]; put(joined(R), mat, t); }
    put(joined(A), alu, s); put(joined(B), mat, s); }
  // the hinge itself stays with the body: a shaft, two cheeks and a plate on the back wall of the well
  const base = new THREE.Group(); base.position.set(x, y, 0); lo.add(base); put(joined([pin(.0105, .462, 24), ...[.216, -.216].flatMap(z => [rb(.05, .056, .011, .008).translate(-.004, 0, z), rb(.006, .078, .06, .002).translate(-.0155, 0, z)])]), alu, base); for (const z of [.232, -.232]) put(new THREE.CylinderGeometry(.0145, .0145, .009, 6).rotateX(Math.PI / 2), M.dark, base, [0, 0, z]);
  let cast = null;   // stowed inside the belly it throws no shadow
  return { g, base, all, pose(e) { const k = sstep(.4, 1, e), c = e > .001; if (c !== cast) { cast = c; for (const o of all) o.castShadow = c && o.material !== mat; } g.rotation.z = a * e; secs.forEach((s, i) => { s.position.x = slide * i * k; }); for (const [t, i] of level) { t.rotation.z = turn * e; if (i >= 0) t.position.y = -(1 - k) * .019 * i; } }, show(v) { g.visible = base.visible = v; } };
}
// The base of a sky camera: a low round collar whose skirt follows the skin all the way round, also across the ridge on the center line. h(x, z): height of the skin, G: where the camera sits
export function eyeBase(h, x, z, G, r = .05) {
  G.updateMatrix(); const n = 64, inv = G.matrix.clone().invert(), at = (a, q) => { let X = x + q * Math.cos(a), Z = z + q * Math.sin(a); const v = new THREE.Vector3(); for (let k = 0; k < 3; k++) { v.set(X, h(X, Z), Z).applyMatrix4(inv); X += q * Math.cos(a) - v.x; Z += q * Math.sin(a) - v.z; } return v.y; };
  let s = [], R1 = r * 1.3, raw = []; for (let i = 0; i < n; i++) raw.push(at(i / n * TAU, R1)); s = raw.slice(); for (let k = 0; k < 60; k++) s = s.map((v, i) => v * .5 + (s[(i + 1) % n] + s[(i + n - 1) % n]) * .25); const up = Math.max(...raw.map((v, i) => v - s[i]));
  const P = [], I = [], prof = i => { const y = s[i] + up; return [[r * .7, .0105], [r * .94, .0105], [r * .985, .0095], [r * 1.0, .0075], [r * 1.045, Math.max(.0012, y + .0052)], [r * 1.1, y + .0036], [R1 - .002, y + .003], [R1, y + .0015], [R1, raw[i] - .008]]; }; let m = 0;
  for (let i = 0; i <= n; i++) { const L = prof(i % n), a = i / n * TAU; m = L.length; for (const [q, y] of L) P.push(q * Math.cos(a), y, q * Math.sin(a)); } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = geo(P, I); g.computeVertexNormals(); { const N = g.attributes.normal; for (let j = 0; j < m; j++) { const a = j, b = n * m + j, v = [0, 1, 2].map(k => N.array[a * 3 + k] + N.array[b * 3 + k]), q = Math.hypot(...v) || 1; for (const c of [a, b]) N.setXYZ(c, v[0] / q, v[1] / q, v[2] / q); } } return g;
}
