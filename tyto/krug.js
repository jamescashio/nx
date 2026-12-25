// Fold out front flaps under the outer wings, the kind called Krueger flaps. Shut, each one is part of the lower skin and the top of the wing has no seam.
// Open, it swings down and forward until it sits just ahead of the drooped front edge, with a slot between them. Air rushes up through the slot and keeps the wing holding on at a steeper angle.
import { THREE, clamp, lerp, sstep } from './kit.js';
import { top, bot, LE, TE, CO } from './shape.js';
export const FF = { a: .045, w: .205, z: [[3.46, 4.3], [4.5, 6.27], [6.33, 8.06]], gap: .022 };   // how far behind the front edge it starts, its width, the three pieces on each side, the slot. Metres
const DRH = .36, DRA = 3.3, DRB = 8.3, NU = 11, NN = 7, NZ = 8, LP = NU * 2 + NN, D = Math.PI / 180;
// the front edge bends down by r. The same bend the skin gets
const bend = (x, y, z, r, o) => { const t = clamp(1 - (LE(z) - x) / DRH), f = sstep(DRA, DRA + .3, z) * (1 - sstep(DRB - .25, DRB, z)); o[0] = x - r * r * f * DRH * .2 * t * t; o[1] = y - r * f * DRH * .55 * t * t; return o; };
const A = [0, 0], B = [0, 0], wd = z => FF.w * clamp((LE(z) - TE(z)) / CO, .7, 1), skinY = (d, z) => bot(LE(z) - d, z);
// one slice at z. k: 0 shut, 1 open, r: droop in radians. Fills P with a closed outline: outer skin, round nose, inner skin
const O = new Float32Array(LP * 2), N = new Float32Array(LP * 2);
function slice(z, k, r) {
  const w = wd(z), le = LE(z), y0 = (top(le - .001, z) + bot(le - .001, z)) / 2; bend(le - FF.a, skinY(FF.a, z), z, r, A); const hx = A[0], hy = A[1]; bend(le, y0, z, r, B); const ex = B[0] + FF.gap * .9, ey = B[1] + .006, cx = B[0] + .03, cy = hy - .05;
  const e = sstep(.2, 1, k), q = 1 - e, X0 = q * q * hx + 2 * q * e * cx + e * e * ex, Y0 = q * q * hy + 2 * q * e * cy + e * e * ey, turn = sstep(0, .9, k), fl = sstep(0, .12, k); let x = X0, y = Y0; const ds = w / (NU - 1), px = [], py = [], an = [];
  for (let i = 0; i < NU; i++) { const u = i / (NU - 1), a = lerp(180, 26 + 48 * u, turn) * D; if (i) { x += Math.cos(a) * ds; y -= Math.sin(a) * ds; } an.push(a); bend(le - FF.a - w * u, skinY(FF.a + w * u, z) - .0006, z, r, A); px.push(lerp(A[0], x, fl)); py.push(lerp(A[1], y, fl)); }
  const th = u => .0032 + .0105 * sstep(0, .55, u) * lerp(.7, 1, k), set = (j, x, y, nx, ny) => { O[j * 2] = x; O[j * 2 + 1] = y; N[j * 2] = nx; N[j * 2 + 1] = ny; };
  for (let i = 0; i < NU; i++) { const a = an[i], nx = Math.sin(a), ny = Math.cos(a); set(i, px[i], py[i], nx, ny); set(LP - 1 - i, px[i] - nx * th(i / (NU - 1)), py[i] - ny * th(i / (NU - 1)), -nx, -ny); }
  { const a = an[NU - 1], nx = Math.sin(a), ny = Math.cos(a), dx = Math.cos(a), dy = -Math.sin(a), R = th(1) / 2, mx = px[NU - 1] - nx * R, my = py[NU - 1] - ny * R; for (let i = 0; i < NN; i++) { const b = (i + 1) / (NN + 1) * Math.PI, c = Math.cos(b), s = Math.sin(b); set(NU + i, mx + (nx * c + dx * s) * R, my + (ny * c + dy * s) * R, nx * c + dx * s, ny * c + dy * s); } }
  return { hx, hy, mid: [px[6] - Math.sin(an[6]) * (th(.6) + .013), py[6] - Math.cos(an[6]) * (th(.6) + .013)] };
}
// the air that comes up through the slot at z, with the front edge drooped by r: ahead of the wing, behind the flap, around the nose and back along the top
export function slotPath(z, r = .44) {
  const le = LE(z), y0 = (top(le - .001, z) + bot(le - .001, z)) / 2, o = bend(le, y0, z, r, [0, 0]), [x, y] = o, p = [[x + 1.5, y - .36], [x + .6, y - .34], [x + .16, y - .23], [x + .03, y - .09], [x + .012, y - .012], [x - .012, y + .034]];
  for (const d of [.07, .16, .3, .5, .8, 1.15]) { const q = le - Math.min(d, le - TE(z) - .01); bend(q, top(q, z) + .022, z, r, o); p.push([o[0], o[1]]); } p.push([TE(z) - .5, top(TE(z) + .01, z) - .03]); return p.map(([a, b]) => [a, b, z]);
}
export function addFrontFlaps(X, { st, sec }) {
  const R = sec('ff', 0, -.22, 0), skin = st({ color: 0x7c8795, roughness: .38, metalness: .25 }), inn = st({ color: 0x3a434e, roughness: .55, metalness: .3 }), pocket = st({ color: 0x0b0e12, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), arm = X.M.steel || st({ color: 0x9aa4b0, roughness: .3, metalness: .9 });
  const nP = FF.z.length * 2, geo = (n, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(I); return g; };
  const I1 = [], I2 = [], IP = [], IA = [], row = NZ + 1; let v = 0, w = 0, a0 = 0;
  for (let p = 0; p < nP; p++) {
    const f = p % 2, tri = (L, a, b, c) => f ? L.push(a, b, c) : L.push(a, c, b), triA = (L, a, b, c) => f ? L.push(a, c, b) : L.push(a, b, c);
    for (let i = 0; i < NZ; i++) for (let j = 0; j < LP - 1; j++) { const a = v + i * LP + j, b = a + LP, L = j < NU + 3 ? I1 : I2; tri(L, a, a + 1, b); tri(L, b, a + 1, b + 1); }
    for (const [i, s] of [[0, 1], [NZ, 0]]) for (let j = 0; j < NU + 2; j++) { const a = v + i * LP + j, b = v + i * LP + LP - 1 - j; if (s) { tri(I2, a, b, a + 1); tri(I2, a + 1, b, b - 1); } else { tri(I2, a, a + 1, b); tri(I2, a + 1, b - 1, b); } }
    v += row * LP; for (let i = 0; i < NZ; i++) for (let j = 0; j < 5; j++) { const a = w + i * 6 + j, b = a + 6; tri(IP, a, a + 1, b); tri(IP, b, a + 1, b + 1); } w += row * 6;
    for (let q = 0; q < 2; q++) { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = a0 + i * 4 + j, b = a0 + i * 4 + (j + 1) % 4; triA(IA, a, a + 4, b); triA(IA, b, a + 4, b + 4); } a0 += 28; }
  }
  const g1 = geo(v, I1), g2 = new THREE.BufferGeometry(); g2.setAttribute('position', g1.attributes.position); g2.setAttribute('normal', g1.attributes.normal); g2.setIndex(I2); const g3 = geo(w, IP), g4 = geo(a0, IA), M = [[g1, skin], [g2, inn], [g3, pocket], [g4, arm]].map(([g, m]) => { const o = X.add(g, m, R, null, null, 'mech'); o.castShadow = false; o.frustumCulled = false; return o; });
  X.ff = { M, g1, g3, g4, k: -1, r: -1 }; poseFrontFlaps(X, .001, 0); poseFrontFlaps(X, 0, 0);
}
// k: how far out, 0 to 1. r: how far the front edge droops, radians
export function poseFrontFlaps(X, k, r) {
  const F = X.ff; if (!F) return; k = clamp(k); const on = k > .004; for (const m of F.M) m.visible = on; F.on = on; if (!on && F.k >= 0 || Math.abs(k - F.k) < 1e-4 && Math.abs(r - F.r) < 1e-4) { if (!on) F.k = 0; return; } F.k = k; F.r = r;
  const P = F.g1.attributes.position.array, Q = F.g1.attributes.normal.array, W = F.g3.attributes.position.array, V = F.g3.attributes.normal.array, U = F.g4.attributes.position.array, S = F.g4.attributes.normal.array; let v = 0, w = 0, u = 0;
  for (const [za, zb] of FF.z) for (const s of [1, -1]) {
    for (let i = 0; i <= NZ; i++) { const z = lerp(za, zb, i / NZ); slice(z, k, r); for (let j = 0; j < LP; j++) { P[v] = O[j * 2]; P[v + 1] = O[j * 2 + 1]; P[v + 2] = z * s; Q[v] = N[j * 2]; Q[v + 1] = N[j * 2 + 1]; Q[v + 2] = 0; v += 3; } const wz = wd(z); for (let j = 0; j < 6; j++) { const d = FF.a + wz * j / 5; bend(LE(z) - d, skinY(d, z) - .0012, z, r, A); W[w] = A[0]; W[w + 1] = A[1]; W[w + 2] = z * s; V[w] = 0; V[w + 1] = -1; V[w + 2] = 0; w += 3; } }
    // two bent arms carry each piece
    for (const f of [.2, .8]) { const z = lerp(za, zb, f), q = slice(z, k, r); bend(LE(z) - FF.a - .1, skinY(FF.a + .1, z) + .004, z, r, A); const x0 = A[0], y0 = A[1], x1 = q.mid[0], y1 = q.mid[1], dip = -.05 * sstep(.1, .8, k), t0 = .011;
      for (let i = 0; i <= 6; i++) { const t = i / 6, x = lerp(x0, x1, t), y = lerp(y0, y1, t) + dip * Math.sin(t * Math.PI), tx = x1 - x0, ty = y1 - y0 + dip * Math.PI * Math.cos(t * Math.PI), l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l; for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { U[u] = x + nx * a * t0; U[u + 1] = y + ny * a * t0; U[u + 2] = (z + b * .006) * s; S[u] = nx * a * .7; S[u + 1] = ny * a * .7; S[u + 2] = b * s * .7; u += 3; } } }
  }
  for (const g of [F.g1, F.g3, F.g4]) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; }
}
