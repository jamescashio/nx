// Aero-X3 numbers: one small model feeds the tunnel, the hover rig, the spec sheet and the flight gauges. SI inside.
export const KT = .514444, LB = .45359237, G0 = 9.80665, D = Math.PI / 180;
export const X3 = { lb: 7500, useful: 1600, S: 30.4, b: 17.8, L: 12.2, e: .88, seats: 7, pack: 110, gen: 850, genHi: 520, packMax: 563, burst: 850, W: 7500 * LB * G0 };
X3.AR = X3.b ** 2 / X3.S; X3.k = 1 / (Math.PI * X3.AR * X3.e);
export const isa = ft => { const h = ft * .3048, T = 288.15 - .0065 * h, p = 101325 * (T / 288.15) ** 5.2559, rho = p / (287.05 * T), mu = 1.458e-6 * T ** 1.5 / (T + 110.4); return { T, rho, mu, a: Math.sqrt(1.4 * 287.05 * T) }; };
const cT = r => .455 / Math.log10(Math.max(r, 1e4)) ** 2.58, cL = r => 1.328 / Math.sqrt(Math.max(r, 1e3)), cl = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (Re, x) => x < .02 ? cT(Re) : cT(Re) - x * cT(Re * x) + x * cL(Re * x);
const PARTS = [['wing', 54, 1.3, 1.75], ['body', 53, 1.15, 12.2], ['tail', 16, 1.25, .95]];
export const CL0 = .15, CLa = 2 * Math.PI * X3.AR / (X3.AR + 2) * D, STALL = 14;
export const trim = (kt, ft) => cl((X3.W / (.5 * isa(ft).rho * (kt * KT) ** 2 * X3.S) - CL0) / CLa, -4, 16);
// q: {kt, ft, al (deg), bugs 0..24, step (inches), rain, suck}
export function aero(q) {
  const A = isa(q.ft), V = q.kt * KT, rm = A.rho * V / A.mu, dyn = .5 * A.rho * V * V, st = q.al > STALL;
  const CL = st ? CL0 + CLa * STALL - .09 * (q.al - STALL) : CL0 + CLa * q.al, Rw = rm * 1.75, fR = cl(1 - (Rw - 11e6) / 18e6, .25, 1);
  // natural transition points as a fraction of length; suction through the skin holds the flow longer
  let up = cl(.52 - .55 * Math.max(0, CL - .45), .04, .52) * fR, lo = cl(.6 - .5 * Math.max(0, .1 - CL), .06, .6) * fR, bd = Math.min(.42, 17e6 / rm / 12.2) * cl(1 - Math.max(0, Math.abs(q.al) - 4) / 14, .3, 1), tl = .45 * fR;
  if (q.suck) { up = Math.min(.7, up + .16); lo = Math.min(.72, lo + .1); bd = Math.min(.55, bd + .18); }
  const crit = 900 / rm / .0254, trip = q.step > crit;
  if (q.rain) { up = lo = bd = tl = .03; }
  if (st) { up = .02; }
  const wedge = Math.min(.8, (q.bugs || 0) * .0115), fan = trip ? .34 : 0;
  const eff = { up: up * (1 - wedge) * (1 - fan) + fan * Math.min(up, .16), lo: lo * (1 - wedge * .5) * (1 - fan) + fan * Math.min(lo, .16), bd: bd * (1 - (trip ? .25 : 0)), tl: tl * (1 - wedge) };
  const xt = { wing: (eff.up + eff.lo) / 2, body: eff.bd, tail: eff.tl }, parts = {}, turb = {}; let f = 0, ft = 0;
  for (const [n, s, ff, len] of PARTS) { parts[n] = s * ff * mix(rm * len, xt[n]) * dyn; turb[n] = s * ff * cT(rm * len) * dyn; f += parts[n]; ft += turb[n]; }
  const misc = .10 * dyn + (st ? .06 * X3.S * dyn : 0), ind = X3.k * CL * CL * X3.S * dyn, Dg = f + misc + ind, Dt = ft + misc + ind, lift = CL * dyn * X3.S, eta = .80 * .93;
  return { CL, lift, D: Dg, Dt, LD: lift / Dg, LDt: lift / Dt, parts, turb, misc, ind, kw: Dg * V / eta / 1e3, kwt: Dt * V / eta / 1e3, up, lo, bd, tl, eff, crit, trip, st, rm, mach: V / A.a, lam: (xt.wing * 54 + xt.body * 53 + xt.tail * 16) / 123, save: 1 - Dg / Dt };
}
export function level(kt, ft, o = {}) { return aero({ kt, ft, al: trim(kt, ft), bugs: 0, step: 0, ...o }); }
// Lift fans: [name, x, z, radius]. Two counter turning motors in every bay.
export const FANS = [['Nose', 4.0, 0, .58], ['Left outer', .1, -3.42, .725], ['Left inner', .1, -1.78, .725], ['Right inner', .1, 1.78, .725], ['Right outer', .1, 3.42, .725], ['Tail', -3.6, 0, .52]];
const AR = FANS.map(f => Math.PI * f[3] ** 2), AT = AR.reduce((a, b) => a + b);
// Share the load: least effort split that balances weight, pitch and roll within what each bay can still give
export function hover(q) {
  const rho = isa(q.ft || 0).rho, cgx = .18 + (q.cg || 0), W = (q.lb || X3.lb) * LB * G0, nom = AR.map(a => W * a / AT), cap = nom.map((n, i) => X3.W * AR[i] / AT * [0, .95, 1.75][q.on[i]]);
  const T = new Array(6).fill(0), fix = cap.map(c => c === 0), w = AR.map(a => a * a); let res = null;
  for (let it = 0; it < 8; it++) {
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r = [W, 0, 0];
    for (let i = 0; i < 6; i++) { const g = [1, FANS[i][1] - cgx, FANS[i][2]]; if (fix[i]) { for (let a = 0; a < 3; a++) r[a] -= g[a] * T[i]; continue; } for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) M[a][b] += w[i] * g[a] * g[b]; }
    const L = solve(M, r); if (!L) break; let hit = false;
    for (let i = 0; i < 6; i++) if (!fix[i]) { const g = [1, FANS[i][1] - cgx, FANS[i][2]]; T[i] = w[i] * (L[0] * g[0] + L[1] * g[1] + L[2] * g[2]); }
    for (let i = 0; i < 6; i++) if (!fix[i] && (T[i] > cap[i] || T[i] < 0)) { T[i] = T[i] < 0 ? 0 : cap[i]; fix[i] = true; hit = true; }
    if (!hit) break;
  }
  const sum = T.reduce((a, b) => a + b), mx = T.reduce((a, t, i) => a + t * (FANS[i][1] - cgx), 0), mz = T.reduce((a, t, i) => a + t * FANS[i][2], 0);
  const kw = T.reduce((a, t, i) => a + t ** 1.5 / Math.sqrt(4 * rho * AR[i]) / .69 / 1e3, 0), ok = sum > W * .985 && Math.abs(mx) < W * .04 && Math.abs(mz) < W * .04;
  return { T, cap, sum, W, kw, mx, mz, ok, pwr: kw <= X3.gen + X3.packMax ? 2 : kw <= X3.gen + X3.burst ? 1 : 0, vi: Math.sqrt(W / AT / rho) };
}
function solve(M, r) { const a = M.map((m, i) => [...m, r[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let j = i; j < 3; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; if (Math.abs(a[p][i]) < 1e-9) return null; [a[i], a[p]] = [a[p], a[i]]; for (let j = 0; j < 3; j++) if (j !== i) { const f = a[j][i] / a[i][i]; for (let k = i; k < 4; k++) a[j][k] -= f * a[i][k]; } } return a.map((x, i) => x[3] / x[i]); }
// Range in nautical miles at FL250 with a 45 minute reserve: usable pack plus fuel at 0.58 lb per shaft horsepower hour
export function range(kt, fuel, o) { const P = level(kt, 25000, o), kwh = fuel / .58 * .7457 * .95, res = level(185, 25000).kw * .75, climb = X3.W * 7620 / 3.6e6 / .744 * .45 + 40; return Math.max(0, (X3.pack * .9 + kwh - res - climb) / P.kw * kt); }
