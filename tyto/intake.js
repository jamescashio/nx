// The inside of each fan mouth. Every fan gets a duct of its own, one smooth skin that starts as its share of the wide mouth and ends as the round fan ring.
// Between two ducts stands a divider with a rounded metal nose. Plain numbers only: craft.js turns them into meshes. Metres, for the right side; the left side is its mirror.
import { clamp, lerp, sstep, TAU } from './kit.js';
import { top, lip, lipA, lipAt, lipD, noz, HZ0, HZ1, FZ, fanX } from './shape.js';
// DV: where the dividers stand, picked so each fan gets the same share of the mouth. DT: half their thickness. RF: the round corner at floor and roof. RB: how far their nose sits back from the floor edge. RR, RX: where the duct meets the fan ring
export const DV = [1.55, 2.28], DT = .016, RF = .055, RB = .15, RR = .336, RX = .13, SILL = .024, LAP = -.02;
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const fl = z => { const x = lip(z) - SILL; return [x, top(x, z) - .0012, z]; };
// the roof edge, tucked up behind the round lip so the joint does not show. Close to the ends the housing turns down to the deck, so it is stopped at the floor
const rfA = z => { const p = lipAt(lipA(z) + LAP, z, -1); return [p[0], Math.max(p[1] + .003, top(p[0], p[2]) - .001), p[2]]; };
// the same edge, looked up by where it really ends up sideways
const rf = z => { let a = z; for (let i = 0; i < 8; i++) a += z - rfA(a)[2]; const p = rfA(a); return [p[0], p[1], z]; };
// how steeply the housing climbs toward the back just behind that edge
const rs = z => { const a = rfA(z), p = lipAt(lipA(z) + LAP + .05, z, -1); return clamp((p[1] + .003 - a[1]) / Math.max(.01, a[0] - p[0]), -.4, .8); };
// heights up the side of a divider, close together in the round corners
const HT = (() => { const L = [], n = 9; for (let i = 0; i <= n; i++) L.push([RF * (1 - Math.cos(i / n * Math.PI / 2)), 0]); for (let i = 1; i < 12; i++) L.push([null, i / 12]); for (let i = n; i >= 0; i--) L.push([RF * (1 - Math.cos(i / n * Math.PI / 2)), 1]); return L; })();
const wall = (zd, sd) => { const F0 = fl(zd), R0 = rf(zd), H = R0[1] - F0[1]; return HT.map(([a, b]) => { const h = a == null ? lerp(RF, H - RF, b) : b ? H - a : a, e = Math.min(h, H - h), q = clamp(1 - e / RF), w = DT + RF * (1 - Math.sqrt(1 - q * q)), z = zd + sd * w, F = fl(z), R = rf(z), k = h / H;
  // the nose leans back in one curve: it leaves the floor edge flat, swings up, and comes forward again flat into the roof. Two quarter ovals
  const ov = (d, r) => { const t = clamp(d / r); return Math.sqrt(1 - (1 - t) ** 2); }, x = lerp(F[0], R[0], sstep(0, 1, k)) - RB * ov(h, .17) * ov(H - h, .11), nose = .05 * ov(h, .06) * ov(H - h, .05); return [x, lerp(F[1], R[1], k), z, nose, k]; }); };
export function intake() {
  const cells = [], caps = [], NT = 18, W = DV.map(z => [wall(z, -1), wall(z, 1)]);
  FZ.forEach((f, c) => {
    const Lw = c ? W[c - 1][1] : null, Rw = c < 2 ? W[c][0] : null, za = Lw ? Lw[0][2] : HZ0 + .006, zb = Rw ? Rw[0][2] : HZ1 - .03, M = [], n = c === 2 ? 46 : 34, zs = i => { const u = i / n, e = c === 0 ? u ** 1.5 : c === 2 ? 1 - (1 - u) ** 1.35 : u; return lerp(za, zb, e); };
    for (let i = 0; i <= n; i++) M.push([...fl(zs(i)), 0]); if (Rw) for (const p of Rw.slice(1)) M.push([p[0], p[1], p[2], 1]);
    const rb = Rw ? Rw.at(-1)[2] : zb, ra = Lw ? Lw.at(-1)[2] : za; for (let i = n - 1; i >= 0; i--) { const z = lerp(ra, rb, (zs(i) - za) / (zb - za)); M.push([...rf(z), 2]); } if (Lw) for (let i = Lw.length - 2; i > 0; i--) M.push([Lw[i][0], Lw[i][1], Lw[i][2], 3]);
    const N = M.length, fx = fanX(f), cy = top(fx, f) - .05, ca = Math.cos(-.06), sa = Math.sin(-.06), ym = z => (fl(z)[1] + rf(z)[1]) / 2;
    // each point of the mouth goes to its own point on the ring: half by the angle it is seen at from the middle, half by distance walked round the edge
    const zc = clamp(f, (za + zb) / 2 - .08, (za + zb) / 2 + .08), y0 = ym(zc), A = [], S = [0]; for (let j = 0; j < N; j++) { let a = Math.atan2(M[j][1] - y0, M[j][2] - zc); if (j) { while (a < A[j - 1] - .2) a += TAU; } A.push(a); if (j) S.push(S[j - 1] + hyp(M[j], M[j - 1])); } const Lp = S[N - 1] + hyp(M[N - 1], M[0]), a0 = A[0], P = [], D = [], th = []; let sh = 0, sw = 0;
    for (let j = 0; j < N; j++) { th.push(.5 * (A[j] - a0) + .5 * S[j] / Lp * TAU); } for (let j = 0; j < N; j++) { const w = j ? S[j] - S[j - 1] : 0; sh += w * (A[j] - th[j]); sw += w; } sh /= sw;
    const rows = []; for (let i = 0; i <= NT; i++) rows.push([]);
    for (let j = 0; j < N; j++) { const m = M[j], a = th[j] + sh, ry = Math.sin(a) * RR, rz = Math.cos(a) * RR, C = [fx + RX * ca - ry * sa, cy + RX * sa + ry * ca, f + rz], d = hyp(m, C), x = m[0], z = m[2];
      const sf = (top(x - .02, z) - top(x + .02, z)) / .04, kr = sstep(0, 1, clamp((m[1] - fl(z)[1]) / Math.max(.02, rf(z)[1] - fl(z)[1]))), sl = lerp(sf, rs(z), kr), nm = 1 / Math.hypot(1, sl), T0 = [-nm, sl * nm, 0], T1 = [-ca, -sa, 0], s0 = d * .95, s1 = d * 1.0;
      for (let i = 0; i <= NT; i++) { const t = i / NT, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; rows[i].push([0, 1, 2].map(q => h0 * m[q] + h1 * s0 * T0[q] + h2 * C[q] + h3 * s1 * T1[q])); } }
    // distance walked back from the edge, and round it, for the lining's holes and joints
    const du = []; for (let j = 0; j < N; j++) { let a = 0; const L = [0]; for (let i = 1; i <= NT; i++) L.push(a += hyp(rows[i][j], rows[i - 1][j])); du.push(L); }
    cells.push({ N, NT, rows, S, Lp, du, M, za, zb });
  });
  DV.forEach((zd, c) => { const A = W[c][0], B = W[c][1], n = 12, G = A.map((a, i) => { const b = B[i], nose = a[3], r = []; for (let q = 0; q <= n; q++) { const v = q / n * Math.PI, u = (1 - Math.cos(v)) / 2; r.push([lerp(a[0], b[0], u) + nose * Math.sin(v), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]); } return r; }); caps.push({ G, n }); });
  return { cells, caps };
}
// Behind each fan the same idea runs the other way: a round duct that flattens into its share of the thin slot over the back deck, so the air is never let loose inside the housing.
// EX: how far ahead of the slot edge the ducts end. EF: the round corners. ED: half the thickness of the blades between them. EB: where a duct meets the back of its fan ring
export const EX = .022, EF = .011, ED = .005, EB = -.185;
const ex = z => noz(z) + EX, ey = (x, z) => lipAt(lipD(x, z), z, -1)[1] - .002, ef = z => top(ex(z), z) + .0025, eg = z => ey(ex(z), z) - ef(z);
// the slot tapers to nothing at both ends. The ducts reach as far as it is at least half an inch tall, and share the rest so every fan has the same opening
export const EZ = (() => { let a = HZ0, b = HZ1; while (eg(a) < .012) a += .001; while (eg(b) < .012) b -= .001; const n = 600, C = [0]; for (let i = 0; i < n; i++) C.push(C[i] + eg(lerp(a, b, (i + .5) / n))); const at = q => { let i = 0; while (C[i + 1] < q * C[n]) i++; return lerp(a, b, (i + (q * C[n] - C[i]) / (C[i + 1] - C[i])) / n); }; return [a, at(1 / 3), at(2 / 3), b]; })();
const EH = (() => { const L = [], n = 4; for (let i = 0; i <= n; i++) L.push([1 - Math.cos(i / n * Math.PI / 2), 0]); L.push([null, .5]); for (let i = n; i >= 0; i--) L.push([1 - Math.cos(i / n * Math.PI / 2), 1]); return L; })();
const blade = (zd, sd, t) => { const H = eg(zd), r = Math.min(EF, H * .42); return EH.map(([a, b]) => { const h = a == null ? H / 2 : b ? H - a * r : a * r, e = Math.min(h, H - h), q = clamp(1 - e / r), w = t + r * (1 - Math.sqrt(1 - q * q)), z = zd + sd * w; return [ex(z), lerp(ef(z), ef(z) + eg(z), h / H), z, 0, h / H]; }); };
export function exhaust() {
  const cells = [], caps = [], NT = 14, n = 26, W = [1, 2].map(i => [blade(EZ[i], -1, ED), blade(EZ[i], 1, ED)]), ends = [blade(EZ[0], 1, 0), blade(EZ[3], -1, 0)];
  FZ.forEach((f, c) => {
    const Lw = c ? W[c - 1][1] : ends[0], Rw = c < 2 ? W[c][0] : ends[1], za = Lw[0][2], zb = Rw[0][2], M = [], U = [], ws = p => (p - .5) * .12;   // U: where a point sits on the ring, 0 to 1 along the floor half, 1 to 2 along the roof half
    for (let i = 0; i <= n; i++) { const u = i / n, z = lerp(za, zb, u); M.push([ex(z), ef(z), z]); U.push(lerp(.06, .94, u)); }
    for (const p of Rw.slice(1)) { M.push(p.slice(0, 3)); U.push(1 + ws(p[4])); } for (let i = n - 1; i >= 0; i--) { const u = i / n, z = lerp(za, zb, u); M.push([ex(z), ef(z) + eg(z), z]); U.push(2 - lerp(.06, .94, u)); } for (let i = Lw.length - 2; i > 0; i--) { M.push(Lw[i].slice(0, 3)); U.push(2 + ws(1 - Lw[i][4])); }
    const N = M.length, fx = fanX(f), cy = top(fx, f) - .05, ca = Math.cos(-.06), sa = Math.sin(-.06), S = [0]; for (let j = 1; j < N; j++) S.push(S[j - 1] + hyp(M[j], M[j - 1])); const Lp = S[N - 1] + hyp(M[N - 1], M[0]);
    // half by even steps round the ring, half straight back, so neither the sides nor the middle bunch up
    const ang = u => { const h = Math.floor(u), v = u - h, a = v * Math.PI, b = Math.acos(clamp(1 - 2 * v, -1, 1)); return Math.PI + (h + .5 * (a + b) / Math.PI) * Math.PI; };
    const rows = []; for (let i = 0; i <= NT; i++) rows.push([]);
    for (let j = 0; j < N; j++) { const m = M[j], a = ang(U[j]), ry = Math.sin(a) * RR, rz = Math.cos(a) * RR, C = [fx + EB * ca - ry * sa, cy + EB * sa + ry * ca, f + rz], d = hyp(m, C), x = m[0], z = m[2], k = clamp((m[1] - ef(z)) / Math.max(.004, eg(z)));
      const sf = (top(x + .03, z) - top(x, z)) / .03, sr = (ey(x + .03, z) - ey(x, z)) / .03, sl = lerp(sf, sr, k), nm = 1 / Math.hypot(1, sl), T0 = [nm, sl * nm, 0], T1 = [ca, sa, 0], s0 = d * .9, s1 = d * .8;
      for (let i = 0; i <= NT; i++) { const t = i / NT, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2, p = [0, 1, 2].map(q => h0 * m[q] + h1 * s0 * T0[q] + h2 * C[q] + h3 * s1 * T1[q]); if (i && k > .4) p[1] = Math.min(p[1], ey(p[0], p[2]) - .001); rows[i].push(p); } }
    const du = []; for (let j = 0; j < N; j++) { let a = 0; const L = [0]; for (let i = 1; i <= NT; i++) L.push(a += hyp(rows[i][j], rows[i - 1][j])); du.push(L); }
    cells.push({ N, NT, rows, S, Lp, du, za, zb });
  });
  W.forEach(([A, B]) => { const n = 6; caps.push({ n, G: A.map((a, i) => { const b = B[i], r = []; for (let q = 0; q <= n; q++) { const v = q / n * Math.PI, u = (1 - Math.cos(v)) / 2; r.push([lerp(a[0], b[0], u) - .008 * Math.sin(v), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]); } return r; }) }); });
  return { cells, caps };
}
