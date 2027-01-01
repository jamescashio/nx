// Tyto-X numbers: textbook level sizing, noise, sky, heat and radar estimates. Everything here is an estimate, not a test result.
export const G = 9.81, RHO = 1.225, CA = 340.3, KT = .514444, LB = .45359237, FT = .3048, NU = 1.48e-5;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lg = Math.log10, dbS = L => 10 * lg(L.reduce((s, v) => s + 10 ** (v / 10), 1e-12));
export const AC = {
  span: 17.8, area: 48.8, wet: 103, empty: 1224.9 /* 13 of it the fold out front flaps, 6 the crash bags, headrests and filter, 14.6 round 2: split power, fire sheets, vanes and slot valves */, packKg: 640, whkg: 285, payload: 309 /* 14.6 less than before, so the takeoff weight stays the same */, seats: 4,
  nf: 6, D: .66, hub: .36, B: 23, V: 55 /* fixed vanes behind each fan. 49 let the second and fourth fan tones out in cruise, see modes() */, shut: 1 /* the slot in the fan mouths closes all the way in quiet cruise */, eta: .86 * .95, Cd0: .011056,   /* .00004 of it is the seams and hinge covers of the fold out front flaps, estimated, .00015 of it is the intake strakes, .000026 the canopy raised level with the fan housings, .00004 the higher roof and deeper side glass, estimated from .3 sq m more skin and .04 sq m more front */ e: .86, clMax: 1.05, clQuiet: .91, clBlow: 0,   /* the most lift it can hold while balanced without a tail, fans pushing nothing. clMax: fold out front flaps open, front edges drooped. clQuiet: flaps shut, front edges drooped. From the vortex lattice of the final shape: a linear program finds the panel setting with the most lift before the first strip of wing reaches its limit. Strip limits are wind tunnel results for a drooped front edge and for one with a slot (NACA TN 3007), taken down for a smaller, rounder wing and for the 32 degree sweep. Likely range .98 to 1.13 and .84 to .98. The first figure here was 1.18, and it was too hopeful */ tMax: 10400
};
AC.ar = AC.span ** 2 / AC.area; AC.gross = AC.empty + AC.packKg + AC.payload; AC.max = 4900 * LB /* the most it may weigh at takeoff. gross is the everyday weight behind the numbers on this page. The wing is sized for 3.8 g at gross, which is 3.72 g here, and the usual rule for a light plane, 2.1 + 24,000 / (pounds + 10,000), asks for 3.71 */; AC.kwh = AC.packKg * AC.whkg / 1000;
AC.disk = AC.nf * Math.PI / 4 * AC.D ** 2 * (1 - AC.hub ** 2);

// thinner air up high, next to sea level. h in m
export const thin = h => (1 - 2.25577e-5 * h) ** 4.2559, VTOP = 150 * KT, VSAFE = 130 * KT, VQ = 75 * KT, SOFT = .15;   // the top speed the wing feels. Bumps set it. The wing is sized for 3.8 g. With no help the rule gust stays under that up to VSAFE. With the gust laser warning the panels it only has to be softened by SOFT, about a quarter of the goal set for them. If the laser or the panels report a fault, VSAFE is the limit again
// smooth outer wings: on the front third the air stays in calm sheets. The real wing sections, run through a section drag tool, lose about 24% of their drag that way from 80 kt up, 6 to 7% of the drag at no lift. Three quarters of that is counted. Nose high and slow it does nothing. Takeoff and landing count a dirty wing
// the balancing drag. A wing with no tail has to hold its own nose up. The first shape could only do it with the back panels bent up as much as 20 degrees, and that drag was never counted here. Now the back of the wing curls up and the tips are twisted the other way (CURL in shape.js), the panels sit almost flush, and the e in AC is what the wing really gets. From a vortex lattice of the real outline and curve, joined to a section drag tool. lift number, drag of the first shape and of this one, both in ten thousandths, outer wings about 60 of it
export const POLAR = [[0.1, 94.8, 59.4], [0.14, 104.7, 63.7], [0.18, 117.3, 71.5], [0.22, 132.0, 80.0], [0.27, 153.1, 94.1], [0.32, 177.6, 110.9], [0.38, 211.6, 134.7], [0.44, 251.1, 163.0], [0.5, 296.9, 200.6], [0.56, 359.9, 246.8], [0.62, 444.2, 303.8]];
// how much more drag the first shape had, at one lift number
export const oldMore = cl => { const L = POLAR; let i = 0; while (i < L.length - 2 && cl > L[i + 1][0]) i++; const f = clamp((cl - L[i][0]) / (L[i + 1][0] - L[i][0])), d = q => q[1] - q[2]; return (d(L[i]) + (d(L[i + 1]) - d(L[i])) * f) / 1e4; };
// the panels and the drooping front edge set themselves for each speed. lift number, then degrees: body flap, two inner flaps, two elevons (back edge down is plus), and how far the outer front edge droops
export const TRIMS = [[0.1, 1.4, 0.6, 1.4, -0.4, -0.6, 4], [0.14, 1, 0.2, 1.1, 0, -0.5, 4], [0.18, 0.6, -0.6, 0.5, 0.7, 0, 8], [0.22, 0.3, -0.9, 0.1, 1, 0, 8], [0.27, -0.3, -1.9, -0.5, 1.9, 0.4, 12], [0.32, -0.4, -2, -1, 1.7, 0.3, 12], [0.38, -0.8, -2.8, -2, 2, 1, 16], [0.44, -0.8, -4, -3.2, 3.1, 1.5, 20], [0.5, -0.6, -4.9, -2.4, 2.2, 1.2, 20], [0.56, -0.7, -6, -1.7, 2, 0.9, 20], [0.62, -1.1, -5.1, -1, 0.7, -0.2, 20]];
export const trimAt = cl => { const L = TRIMS; let i = 0; while (i < L.length - 2 && cl > L[i + 1][0]) i++; const f = clamp((cl - L[i][0]) / (L[i + 1][0] - L[i][0])); return L[i].slice(1).map((a, j) => a + (L[i + 1][j + 1] - a) * f); };
// the same, ready for the model: five panel angles and the droop, in radians, at a speed the wing feels in m/s
// and last, how far the front flaps are out: they open by themselves as it slows from about 67 to 62 kt
export const trimRad = (v, m = AC.gross) => { const cl = m * G / (.5 * RHO * v * v * AC.area), k = clamp((cl - .6) / .1), a = trimAt(clamp(cl, .1, .62)).map(q => q * Math.PI / 180); a[5] += (.44 - a[5]) * k; a.push(k); return a; };
// flying slow, the outer wings start to lose their smooth flow. The rounder front edge (NOSER in shape.js) puts that off and makes it milder. Fitted to the same runs. Past a lift number of .86 the flaps take over
export const slowD = cl => .17 * clamp(cl - .5, 0, .36) ** 2;
export const CLEAN = { cd: .00055, off: .56, on: .42 }, clean = cl => CLEAN.cd * clamp((CLEAN.off - cl) / (CLEAN.off - CLEAN.on));
// what a climb costs once the glide back down has paid its share. Stopped fans cost about a fifth of the glide. On the way down they now keep turning, just fast enough to push nothing: IDLE kW of blade drag, and a twentieth of the climb still lost
export const IDLE = 4, climbKwh = (h, m = AC.gross) => .05 * m * G * h / (AC.eta * .93 * .88) / 3.6e6 + IDLE * h * 17 / 51.4 / 3600, climbOld = (h, m = AC.gross) => .2 * m * G * h / (AC.eta * .93 * .88) / 3.6e6;
export const AIKW = .5, HOTEL = 1.2 + AIKW;   // computers, radios, pumps and cabin, plus the AI supercomputer at its usual load
// nose angle in level flight: lift slope and zero lift angle from the same lattice run
export const aoaAt = (v, m = AC.gross) => Math.min(.27, m * G / (.5 * RHO * v * v * AC.area) / 3.6 + .0115);   // balanced, with the panels where they really sit
// level flight: lift, drag, fan power. screen = belly display power in kW
export function level(v, o = {}) {
  const m = o.m ?? AC.gross, W = m * G, sig = o.sig ?? 1, q = .5 * RHO * sig * v * v, cl = W / (q * AC.area), gear = o.gear || 0, lam = gear ? 0 : clean(cl);
  const cd = AC.Cd0 - lam + (o.dcd || 0) + .012 * gear + cl * cl / (Math.PI * AC.ar * AC.e) + (gear ? .02 * Math.max(0, cl - 1) ** 2 : slowD(cl)), D = q * AC.area * cd, f = fans(D, v, sig);
  return { cl, cd, D, lam, ld: W / D, ...f, hotel: HOTEL + (o.screen ?? 0), kw: f.shaft * (1 + (D < QUIET * AC.tMax && AC.shut ? 0 : TRICKLE)) / .93 + HOTEL + (o.screen ?? 0) };
}
// how hard the blades may work: pressure rise over blade speed squared. At full power it drops from .23 to .205, so they turn 6% faster. At .23 they sat at the edge of a stall there, a diffusion factor of .61 where about .6 is the limit
export const HARD = dp => .23 - .025 * clamp((dp - 1500) / 2500) ** 2 * (3 - 2 * clamp((dp - 1500) / 2500));
// ducted fans as one disk that keeps its full area at the exit. thr newtons, v m/s
export function fans(thr, v, sig = 1) {
  const A = AC.disk, rho = RHO * sig, ve = Math.sqrt(v * v + 2 * Math.max(thr, 1) / (rho * A)), vd = (ve + v) / 2, mdot = rho * A * vd, ideal = thr * vd;
  const dp = .5 * rho * (ve * ve - v * v), tip = Math.max(24, Math.sqrt(dp / (rho * HARD(dp))) * (1 + .0012 * v)), rps = tip / (Math.PI * AC.D);
  return { ve, vd, mdot, dp, tip, rpm: rps * 60, bpf: rps * AC.B, ideal: ideal / 1000, shaft: ideal / AC.eta / 1000 };
}
// power off: stopped fans are assumed to cost about a fifth of the glide
export function glide(v, h, stop = 30.48) { const ld = level(v).ld * .8, sink = v / ld, d = Math.max(0, h - stop); return { ld, sink, t: d / sink, nm: d * ld / 1852 }; }
export const vStall = (blow = 0, m = AC.gross) => Math.sqrt(2 * m * G / (RHO * AC.area * (AC.clMax + AC.clBlow * blow))), vQuiet = (m = AC.gross) => Math.sqrt(2 * m * G / (RHO * AC.area * AC.clQuiet));   // vQuiet: the same with the front flaps folded away
// what the fan mouths cost on takeoff, as a share of the thrust. The lip keeps its air because a thin slot blows 2.4% of the fan air along it, and that air does no pushing.
// k: pressure lost at the lip, in units of the speed pressure in the opening. .05 when the air stays on, from tables for smooth round pipe mouths. .5 is the thick lip and .8 the old thin lip once the air lets go
export const MOUTH = { k: .05, blow: .024, open: 1.67 /* sq m of opening, both sides */ }, TRICKLE = .006 /* while the slot is open a crack, a little air leaves fast enough to hold the flow with bugs on the lip */, QUIET = .25 /* below this share of full push the strip shuts tight. The lips are lightly loaded then. Pressure taps watch the air and open it again within a fifth of a second if it starts to let go */;
export function mouth(thr, v, o = MOUTH) { const f = fans(thr, v), u = f.mdot / RHO / o.open; return (1 + o.k * .5 * RHO * u * u / f.dp) ** (-2 / 3) * (1 - o.blow); }
export function takeoff(m = AC.gross, wind = 0, o = MOUTH) {   // ground roll by small steps, then the climb to 50 ft (15 m)
  const vr = vStall(.8, m) * 1.12; let v = wind, x = 0, t = 0, pk = 0; const dt = .02;
  while (v < vr && t < 60) { const T0 = Math.min(AC.tMax, .97 * AC.tMax / (1 + v / 95)), T = T0 * mouth(T0, v, o), L = .5 * RHO * v * v * AC.area * .35, D = .5 * RHO * v * v * AC.area * .034, f = fans(T0, v); pk = Math.max(pk, f.shaft); v += (T - D - .035 * Math.max(0, m * G - L)) / m * dt; x += (v - wind) * dt; t += dt; }
  const T0 = AC.tMax / (1 + vr / 95), T = T0 * mouth(T0, vr, o), l = level(vr * 1.04, { m, gear: 1 }), g = Math.min(.34, (T - l.D) / (m * G)), air = 15.24 / Math.tan(Math.asin(g)) + vr * 1.1;
  return { vr, roll: x, over: x + air, t, g, pk };
}
export function landing(m = AC.gross, wind = 0) { const vs = vStall(.5, m), va = vs * 1.2, gs = 6 * Math.PI / 180, vt = vs * 1.08 - wind, a = .38 * G + .9; return { va, vt, roll: vt * vt / (2 * a) + vt * .6, over: 15.24 / Math.tan(gs) + va * 1.1 + vt * vt / (2 * a) + vt * .6 }; }
export function mission(v, o = {}) { const m = o.m ?? AC.gross, l = level(v, { m, screen: o.screen ?? 0, sig: thin(o.h || 0) }), tk = 2.6 + climbKwh(o.h || 0, m), use = AC.kwh * .9, res = l.kw * .5, h = Math.max(0, (use - tk - res) / l.kw); return { ...l, hours: h, km: h * v * 3.6, nm: h * v * 3600 / 1852 }; }
export function best(o = {}) { let b = null; for (let v = 22; v < 70; v += .5) { const r = mission(v, o); if (v > vQuiet() * 1.2 && (!b || r.hours > b.hours)) b = { ...r, v }; } return b; }

// ---------- noise on the ground, third octaves ----------
export const BANDS = [63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000];
export const aW = f => { const q = f * f; return 20 * lg(12194 ** 2 * q * q / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2))) + 2; };
const air = f => .0052 * f / 1000 + .00085 * (f / 1000) ** 2;   // dB per metre
const shape = (tot, pk, w, B = BANDS) => { const r = B.map(f => -((Math.log2(f / pk) / w) ** 2) * 3 - Math.max(0, Math.log2(f / pk)) * 1.1), n = dbS(r); return r.map(v => v + tot - n); };
const hi = f => clamp(Math.log2(f / 900) / 2.3);
// Fan whine leaves a duct only as a spinning pattern. A slow pattern with many lobes dies out inside it, a fast one with few lobes gets away. Blades times h, less the nearest whole number of vane sets, is how many lobes harmonic h has.
// xi above 1: it gets out. The numbers for the lobes are the first turning points of Bessel functions, by the usual short formula. science/tyto_sizing.py checks them with the real ones, hub included
const LOBE = m => m < 1 ? 1e-3 : m < 2 ? 1.55 : m + .8086 * Math.cbrt(m) + .072 / Math.cbrt(m);
export function modes(tip, vd, V = AC.V, B = AC.B, n = 5) { return Array.from({ length: n }, (_, i) => { const h = i + 1, m = h * B - Math.round(h * B / V) * V, xi = h * B * tip / CA / (LOBE(Math.abs(m)) * Math.sqrt(1 - (vd / CA) ** 2)); return { h, m, xi, on: xi > 1, hz: h * B * tip / (Math.PI * AC.D) }; }); }
export const barrier = f => Math.min(15, 10 * lg(3 + 20 * 2 * .34 * f / CA)) - 3;   // Maekawa edge screen: fans sit .34 m of extra path above the edge
// Every guess in the sum below, with a low, a likely and a high value. Nothing here has been measured on a real Tyto-X, so each one can be wrong by this much.
// u: 0 fan formula dB, 1 dirty air dB, 2 body shield factor, 3 lining factor, 4 fan whine dB, 5 wing edge formula dB, 6 fringe factor, 7 fan jet dB, 8 blown lip slot dB
export const DOUBT = [['The fan noise formula', -5, 0, 5], ['Rough air going into the fans', -4, 0, 7], ['How well the body hides the fans', .4, 1, 1.4], ['How much the duct walls soak up', .3, 1, 1.4], ['Fan whine getting out of the duct', -4, 0, 12], ['The wing edge formula', -5, 0, 5], ['How well the owl fringe works', .2, 1, 1.15], ['Air rushing out of the slot', -5, 0, 5], ['The blown slot in the fan mouths', -5, 0, 5]];
const U0 = DOUBT.map(q => q[2]), tri = ([, a, m, b], p) => { const f = (m - a) / (b - a); return p < f ? a + Math.sqrt(p * (b - a) * (m - a)) : b - Math.sqrt((1 - p) * (b - a) * (b - m)); }, PR = [2, 3, 5, 7, 11, 13, 17, 19, 23], halt = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const DRAW = Array.from({ length: 240 }, (_, i) => DOUBT.map((q, j) => tri(q, halt(i + 21, PR[j]))));
const atP = (L, p) => { const x = p * (L.length - 1), i = Math.floor(x); return L[i] + (L[Math.min(L.length - 1, i + 1)] - L[i]) * (x - i); };
// all the guesses wrong at once, 240 different ways. Eight in ten land between lo and hi
export function noiseBand(s, f = noise) { const L = DRAW.map(u => f({ ...s, u }).dBA).sort((a, b) => a - b); return { lo: atP(L, .1), mid: atP(L, .5), hi: atP(L, .9) }; }
// one guess at a time: how far each can move the answer
export const doubts = s => DOUBT.map((q, j) => { const g = x => noise({ ...s, u: U0.map((v, k) => k === j ? x : v) }).dBA, a = g(tri(q, .1)), b = g(tri(q, .9)); return { n: q[0], lo: Math.min(a, b), hi: Math.max(a, b) }; }).sort((a, b) => (b.hi - b.lo) - (a.hi - a.lo));
// the blown slot inside the fan mouths. It opens with power: 1 wide for takeoff, 0 shut in quiet cruise. The air leaves faster than fan pressure alone would push it, because the lip pulls on it
export const SLOT = { len: [3.9, 1.6], h: [[.0008, .0025], [.0016, .005]], hi: [12500, 16000, 20000, 25000, 31500, 40000, 50000, 63000] };   // m of slot in the straights and in the corners, height closed and open
export function slot(thr, v, f = fans(thr, v)) { const op = clamp((thr / AC.tMax - .25) / .3), c = Math.hypot(Math.sqrt(1.6 * f.dp / RHO), f.mdot / RHO / MOUTH.open + 30); return { op, v: c, h: SLOT.h.map(([a, b]) => op <= 0 && AC.shut ? 0 : a + (b - a) * op) }; }
export function noise(s) {   // v m/s, thr N, r m, hide: body hides fans, line: lined ducts, fringe: soft trailing edge, gear 0..1, tipK tip speed factor
  const r = s.r ?? 76.2, u = s.u || U0, v = Math.max(s.v, 3), f = fans(s.thr, s.v), tip = f.tip * (s.tipK ?? 1), B = s.B ?? AC.B, sig = .95, rm = AC.D / 2 * .72, ch = sig * 2 * Math.PI * rm / B, w = .74 * Math.hypot(tip, f.vd), de = .37 * ch * (w * ch / NU) ** -.2, sp = AC.D / 2 * (1 - AC.hub);
  const load = clamp(f.dp / (RHO * tip * tip), .05, 1), fan = 50 * lg(w / 51.44) + 10 * lg(de * sp * B * AC.nf / (r * r)) + 93.3 + 6 + 4 + u[0] + u[1] + 46 * Math.max(0, load - .3);   // +6 rotor calibration from Tyto, +4 for dirty air off the body
  const pk = clamp(.1 * w / de, 300, 4000), F = shape(fan, pk, 1.9).map((L, i) => L - (s.hide === false ? 0 : barrier(BANDS[i]) * u[2]) - (s.line === false ? 0 : 2 + 5 * Math.exp(-((Math.log2(BANDS[i] / 1800) / 1.2) ** 2))) * u[3]);
  const bpf = tip / (Math.PI * AC.D) * B, th = modes(tip, f.vd, s.V ?? AC.V, B).find(q => q.on)?.h ?? 6, tone = fan - 4 + u[4] - (s.hide === false ? 0 : barrier(bpf) * u[2]) - (s.line === false ? 0 : 5 * u[3]) - 8 - 4 * (th - 2);   // the lowest tone the duct lets out. The second is 8 dB under the first, and each one after it 4 more, assumed
  const cb = AC.area / AC.span, dl = .37 * cb * (v * cb / NU) ** -.2, wing = 50 * lg(v / 51.44) + 10 * lg(dl * AC.span / (r * r)) + 101.3 - 8 + u[5], wp = clamp(.1 * v / dl, 80, 900);
  const Wn = shape(wing, wp, 2).map((L, i) => L + (s.fringe === false ? 0 : (-2.4 - 7.4 * hi(BANDS[i])) * u[6]));
  const jet = 80 * lg(Math.max(f.ve - .6 * s.v, 5) / 100) + 10 * lg(AC.disk / (r * r)) + 84 + u[7] - (s.hide === false ? 0 : 6), J = shape(jet, 220, 2.2);
  const gr = s.gear > .02 ? 60 * lg(v / 99.8) + 20 * lg(.6 / r) + 121 + 10 * lg(s.gear) : -60, Gn = shape(gr, 500, 2);
  const so = slot(s.thr, s.v, f), AB = [...BANDS, ...SLOT.hi], Sn = SLOT.len.map((n, i) => { const d = so.h[i] / 2; if (d < 1e-5) return BANDS.map(() => -90); const q = shape(50 * lg(so.v / 51.44) + 10 * lg(d * n / (r * r)) + 101.3 + u[8], .1 * so.v / d, 2, AB); return BANDS.map((b, j) => q[j] - (s.hide === false ? 0 : barrier(b) * u[2])); }), Sl = BANDS.map((_, j) => s.blow === false ? -90 : dbS([Sn[0][j], Sn[1][j]]));   // the same edge formula as the wing, on a layer half as thick as the slot. Most of it is too high to carry far. The lining gets no credit
  const ds = BANDS.map(q => air(q) * r), A = BANDS.map(aW), tot = L => dbS(L.map((x, i) => x + A[i] - ds[i]));
  const q0 = s.off ? -90 : 0;   // fans stopped: only air over the wing is left
  const src = { fans: tot(F) + q0, tones: tone + aW(bpf * th) - air(bpf * th) * r + q0, edges: tot(Wn), jet: tot(J) + q0, slot: tot(Sl) + q0, gear: tot(Gn) };
  return { dBA: dbS(Object.values(src)), src, bpf, th, rpm: s.off ? 0 : tip / (Math.PI * AC.D) * 60, tip: s.off ? 0 : tip, bands: BANDS.map((b, i) => dbS([F[i] + q0, Wn[i], J[i] + q0, Sl[i] + q0, Gn[i]]) - ds[i]) };
}
// how far away it fades into a background level
export function heard(s, bg) { let a = 5, b = 20000; for (let i = 0; i < 40; i++) { const m = Math.sqrt(a * b); noise({ ...s, r: m }).dBA > bg - 3 ? a = m : b = m; } return a; }

// ---------- sky and eye ----------
// luminance in nits (cd/m2) straight up, how even the sky is, and how far you can see in km
export const SKIES = { clear: ['Clear', 4200, .06, 40], broken: ['Clouds', 6500, .34, 30], over: ['Overcast', 2600, .05, 14], dusk: ['Dusk', 90, .12, 30], stars: ['Stars', .0012, .05, 40] };
export const BELLY = 24, SCREEN_LMW = 42;   // lit belly area m2, lumens per watt at the glass
// tracking error of brightness and color when the screen can keep up, and the unlit silhouette when it can't
export function sight(o) {   // sky key, on, max nits, h height m, off viewer offset m, lamps, edge
  const [, L, uneven, vis] = SKIES[o.sky], want = L, can = o.on ? Math.min(want, o.max) : 0, night = L < 1, ground = L * .16;   // an unlit matte belly still bounces light off the ground
  const lum = can > 0 ? can + .012 * ground : ground * .35, par = o.on ? uneven * clamp(o.off / Math.max(60, o.h) * 1.1) * (o.all ? .25 : 1) : 0, calib = o.on ? .025 : 0,   /* open: the camera window and the hinge gaps left dark, about 7 sq ft (0.67 m2) of the 258 sq ft (24 m2) that glow */ cr = Math.hypot((lum - L) / L, par, calib) * (o.lamps ? .86 : 1);
  const C0 = Math.max(Math.hypot(cr, o.on && o.open ? .028 : 0), .004), size = Math.sqrt(AC.area * 1.0);
  let a = 10, b = 60000; const see = R => { const C = C0 * Math.exp(-3.0 * R / (vis * 1000)), al = size / R * 3437.7, La = night ? 4 : L < 200 ? 1.5 : 1, th = (.0125 + .95 / (al * al)) * La * (night ? 30 / Math.max(1, al / 6) : 1); return C > th; };
  for (let i = 0; i < 44; i++) { const m = Math.sqrt(a * b); see(m) ? a = m : b = m; }
  const kw = can * Math.PI * BELLY / SCREEN_LMW / 1000 + (o.on ? .25 : 0);
  return { L, can, contrast: C0, sign: lum < L ? -1 : 1, see: a, kw, short: want > o.max && o.on, par };
}

// ---------- heat ----------
export const WARM = { deck: 4.4, wing: 16, cp: 1.0 };   // m2 of back deck radiator, m2 of warm wing panels, kJ per kg per degree for the batteries
export function heat(o) {   // v m/s, thr N, amb C, sky: clear air or cloud, screen kW, loop: glycol loop on, path: deck, wing or bank
  const f = fans(o.thr, o.v), ch = f.shaft / .93, loss = ch - f.shaft + ch * .02 + .2 + AIKW, air = (loss - AIKW) * 1000 / (f.mdot * 1005), fanRise = (f.shaft - f.ideal * .93) * 1000 / (f.mdot * 1005);
  const hc = v => 5.8 + 3.1 * Math.max(v, 1.5) ** .78, h = hc(o.v), hd = hc(Math.max(o.v, f.ve * .9)), rec = .88 * o.v ** 2 / 2 / 1005, scr = o.screen * 1000 * .72 / BELLY, bellyT = o.amb + rec + (o.loop ? scr * .22 : scr) / h;
  const load = (loss * 1000 + (o.loop ? scr * .78 * BELLY : 0)), path = o.loop ? o.path || 'wing' : 'deck', dk = path === 'deck' ? load / (hd * WARM.deck) : path === 'wing' ? load / (hd * WARM.deck + h * WARM.wing) : 0, base = o.amb + rec, deck = base + dk, wing = base + (path === 'wing' ? dk : 0), rise = load / 1000 / (AC.packKg * WARM.cp / 1000) * 60 / 1000;   // degrees a minute when the batteries soak it up
  const sky = o.sky === 'over' ? o.amb - 6 : o.sky === 'broken' ? o.amb - 24 : o.amb - 48;
  return { loss, air: (path === 'deck' ? air : path === 'wing' ? air * hd * WARM.deck / (hd * WARM.deck + h * WARM.wing) : 0) + fanRise, motorAir: air, rec, belly: bellyT, top: base + .3, deck, wing, path, bankMin: 18 / rise, rise, sky, dSky: bellyT - sky, ex: base + fanRise + (path === 'bank' ? 0 : air * (path === 'wing' ? .28 : 1)), turbine: 520 };
}

// ---------- radar: a teaching sketch, strength against direction in the flat plane ----------
// Each straight edge flashes at right angles to itself; a fan face glints over a wide cone; gear and gaps add clutter. Levels are round numbers.
export const SWEEP = 32;
export function echo(deg, o) {   // deg from the nose; returns relative dB, 0 = ordinary light plane seen side on
  const d = ((deg % 360) + 540) % 360 - 180, lobe = (c, w, k) => { let q = Math.abs(d - c); q = Math.min(q, 360 - q); return k * Math.exp(-((q / w) ** 2)); }, L = [];
  if (o.kind === 'plain') { L.push(-11 + 2.4 * Math.sin(d * .31) + 1.8 * Math.sin(d * .73 + 1)); for (const [c, w, k] of [[90, 9, 0], [-90, 9, 0], [0, 16, -2], [180, 14, -5], [4, 7, -3], [-4, 7, -3]]) L.push(-60 + lobe(c, w, 60 + k)); return dbS(L); }
  L.push(-44 + 1.6 * Math.sin(d * .21) + .9 * Math.sin(d * .55 + .7));
  const ed = o.align ? [SWEEP, -SWEEP, 180 - SWEEP, SWEEP - 180] : [SWEEP, -SWEEP, 180 - SWEEP, SWEEP - 180, 8, -11, 58, -55, 74, -79, 104, -98, 126, -133, 168, -171];
  ed.forEach((c, i) => L.push(-60 + lobe(c, o.align ? 2.4 : 3.2, (o.soft ? 31 : 42) + (i % 3))));
  if (!o.hide) { L.push(-60 + lobe(0, 34, 44)); L.push(-60 + lobe(180, 30, 42)); }
  if (o.gear) { L.push(-26 + 4 * Math.sin(d * .9) + 3 * Math.sin(d * 2.3)); }
  if (!o.closed) L.push(-31 + 2.5 * Math.sin(d * 3.1));
  return dbS(L);
}
export const mean = o => { const a = []; for (let d = -180; d < 180; d += 2) a.push(echo(d, o)); a.sort((x, y) => x - y); return a[a.length >> 1]; };
export const rel = db => 10 ** (db / 40);   // detection distance goes with the fourth root of the echo

// ---------- range version: swap some battery modules for two small generators and fuel, same weight ----------
// Round numbers from public data sheets: a recuperated turbogenerator of about 53 kW weighs 65 kg with its electronics; a 65 kW microturbine makes 65 to 70 dBA at 10 m and 309 C exhaust at .49 kg/s.
export const GEN = { n: 2, kw: 53, kg: 165 /* both, with mounts, mufflers and tanks, and 5 kg for the two air mouths, their ducts, flaps and traps, the mixers and the exhaust troughs */, eff: .27, lhv: 11.9, dB10: 67.5, ref: 65, muf: 10 /* muffler, lining and body between it and you, assumed */, exT: 309, exM: .49, maxC: 3.5, cda: .005 /* sq m of drag area while the turbines run: the two open air doors .001 and the rough air behind them .004, estimated. Shut, the doors lie flush and cost nothing */, exV: 25 /* m/s the gas leaves the slot at, assumed */ };
// what the generators' own air costs: the mouths and the rough air behind them, plus bringing the air they swallow up to flight speed, less what it still carries as it leaves. kw is what they make, v the speed, area what cd is counted on, n how many mouths
export const genDcd = (kw, v, { rho = RHO, area = AC.area, n = GEN.n } = {}) => (GEN.cda * n / GEN.n + GEN.exM * kw / GEN.ref * Math.max(0, v - GEN.exV) / (.5 * rho * v * v)) / area;
export const MOD = AC.packKg / 16;
export function genDb(kw, r) { return GEN.dB10 + 10 * lg(Math.max(kw, 1) / GEN.ref) - 20 * lg(r / 10) - GEN.muf - .004 * (r - 10); }
// how hot the exhaust is where it leaves. Each turbine's gas is wrapped in cold air from the outer fan, through a duct of 200 square cm on each side
export const exOut = (kw, vd, duct = .02) => { const g = GEN.exM * kw / GEN.ref / 2 * 1.08, c = RHO * duct * vd * 1.005; return (g * GEN.exT + c * 15) / (g + c); };
let PK = null;
export function hyb(out, v, o = {}) {   // out: battery modules taken out, 0 for all battery. o.h: height in m, and then v is speed through the thin air up there
  const on = out > 0, kwh = AC.kwh * (16 - out) / 16, fuel = on ? out * MOD - GEN.kg : 0; if (o.h) o = { ...o, sig: thin(o.h) }; const l0 = level(v, o), l = on ? level(v, { ...o, dcd: genDcd(Math.min(l0.kw, GEN.n * GEN.kw), v, { rho: RHO * (o.sig ?? 1) }) }) : l0, elec = fuel * GEN.lhv * GEN.eff, use = kwh * .9, res = l.kw * .5, tk = 2.6 + climbKwh(o.h || 0), h = Math.max(0, (use + elec - tk - res) / l.kw);
  const pMax = GEN.maxC * kwh + (on ? GEN.n * GEN.kw : 0), full = PK ??= takeoff().pk / .93, pf = Math.min(1, (pMax / full) ** (2 / 3)), n0 = noise({ v: v * Math.sqrt(o.sig ?? 1), thr: l.D, r: o.r }), gdb = on ? genDb(l.kw, o.r ?? 76.2) : -60;
  return { ...l, kwh, fuel, gal: fuel / .804 / 3.78541, elec, hours: h, nm: h * v * 3600 / 1852, km: h * v * 3.6, silent: Math.max(0, (use - tk - res) / l.kw), burn: on ? l.kw / (GEN.lhv * GEN.eff) : 0, pf, dB: dbS([n0.dBA, gdb]), dBq: n0.dBA, gdb, exOut: on ? exOut(l.kw, l.vd) : 0 };
}
// a trip of d metres: what comes out of the battery and the tank, and what is left
export function trip(out, v, d, o = {}) { const r = hyb(out, v, o), need = r.kw * d / v / 3600 + 2.6 + climbKwh(o.h || 0), fromFuel = out ? Math.min(r.elec, Math.max(0, need - .35 * r.kwh * .9)) : 0, bat = need - fromFuel, ok = d <= r.km * 1000; return { ...r, ok, t: d / v, need, bat, left: clamp(1 - bat / r.kwh), galUsed: fromFuel / (GEN.lhv * GEN.eff) / .804 / 3.78541 }; }

// ---------- how much ground hears a departure ----------
// Straight out over flat ground: a takeoff roll, a steady climb to 1,000 ft (305 m), then level. Ground that ever gets louder than L is counted.
export function footprint(L, o) {   // o: {ref(dist) dBA on takeoff power, crs(dist) dBA in cruise, roll, grad}
  const reach = fn => { let a = 5, b = 60000; if (fn(a) < L) return 0; for (let i = 0; i < 40; i++) { const m = Math.sqrt(a * b); fn(m) > L ? a = m : b = m; } return a; }, R1 = reach(o.ref), R2 = reach(o.crs), top = 305, xC = o.roll + top / o.grad, P = [];
  const w = x => x < 0 ? Math.sqrt(Math.max(0, R1 * R1 - x * x)) : x < o.roll ? R1 : x < xC ? Math.sqrt(Math.max(0, R1 * R1 - ((x - o.roll) * o.grad) ** 2)) : Math.max(x < xC + R1 ? 0 : 0, Math.sqrt(Math.max(0, R2 * R2 - top * top)));
  const x0 = -R1, x1 = Math.max(o.roll + R1, 16000), N = 600; let A = 0, end = 0; for (let i = 0; i <= N; i++) { const x = x0 + (16000 - x0) * i / N, q = w(x); if (q > 1) { end = x; } P.push([x, q]); A += 2 * q * (16000 - x0) / N; } void x1;
  return { P, area: A, R1, R2, end, level: R2 > top };
}

// ---------- balance: does it stay nose heavy enough to fly, without a tail? ----------
// x in metres ahead of the model's origin. NP, the point the lift acts through as it changes, and the mean chord come from a vortex lattice run on the real outline.
export const NP = .604, MAC = 4.036, MLE = 1.845, SAFE = [-3, 6];   // safe band in percent of the mean chord, nose heavy positive. The control panels have the power to hold either end.
export const PARTS = [['Body shell', 221.7, .29], ['Outer wings', 165, -.45], ['Main landing gear', 52, -.5], ['Nose gear, stretching', 24, 2.28], ['Belly screen', 80, .1], ['Color changing skin', 40, 0], ['Six fans and motors', 84, -.38], ['Fan drives', 29 /* twelve half size ones, two for each fan. 5 more than six full size ones */, -.4], ['Ducts, lining and mouth lips', 47.4 /* 9 of it the thick foam and glass fiber lips on the fan mouths and the slot that blows along them, 1.5 the slot valves and pressure taps, .9 six more vanes in each duct, estimated */, .21], ['High voltage cables and boxes', 42 /* four boxes, not two, and a second run to each motor. The copper hardly changes, the boxes do */, .23], ['Fire sheets between battery modules', 3.2 /* .4 in (10 mm) of aerogel blanket in steel foil, estimated */, 1.48], ['Cooling loop and deck radiators', 46, -.7], ['Warm wing radiator', 27, .1], ['AI supercomputer', 25, 2.82], ['Flight computers', 9, 1.26], ['Sensors, data lines and nerves', 17, .47], ['Gust laser', 5, 3.2], ['Screen drivers', 12, -.3], ['Backup batteries', 12, 2.95], ['Control motors', 29, -1.2], ['Drooping front edge', 8, -.2], ['Fold out front flaps', 13 /* two thin carbon panels, 21 sq ft (1.9 sq m) in all, with their arms and four motors, estimated */, -.3], ['Smooth wing skin and bug wipers', 4.2 /* 2 kg of clear film on 120 sq ft (11 sq m) and two small wipers with their motors, estimated */, .7], ['Wing folds and locks', 12, .13], ['Canopy', 37.7 /* 2.2 of it the deeper sides: .37 sq m of 5 mm glass */, 1.31], ['Boarding hatch doors and frame', 16.5, 1.06], ['Boarding ladder and floor lid', 7.5, 1.03], ['Seats, trim and dash', 67.6 /* 1 of it the raised floor, 1.8 the four air cushions with their pump and valves, estimated */, 1.2], ['Airbag belts, headrests and filter', 6 /* four belts at 1.1, the quiet headrests .8 and the cabin filter .8, estimated */, 1.08], ['Cabin heat pump', 14, 1.95], ['Parachute and rocket', 46, -1.05], ['Second parachute handle and cable', .4, .2], ['Fire bottles', 8, 2.5], ['Radio box', 5, 1.95], ['Starlink patch and cable', 2, -.56], ['Lights, antennas and reflectors', 4, -2.2], ['Ground lamps', 2.7 /* four small laser lamps with lens and driver, 1.5 lb each, estimated */, .37]];
export const PX = [[2.29, 1.0], [1.85, 1.0], [1.41, 1.0], [.97, 1.0], [1.99, 1.5], [1.55, 1.5], [1.11, 1.5], [.67, 1.5]], GOUT = { 0: [], 6: [3, 6, 7], 8: [3, 6, 7, 2] }, SEATX = [1.5, 1.5, .4, .4], GENX = .38, GENZ = 3.36, BAGX = -.83, OLDX = -.55;   // OLDX: how far forward the batteries moved, so the first layout can be shown
export function balance(o) {   // seats: kg in each of four seats, bags kg, gen 0/6/8, fuel 0..1 of full, old: the first layout
  let m = 0, q = 0; const add = (w, x) => { m += w; q += w * x; }, gn = o.gen || 0; for (const [n, w, x] of PARTS) { if (o.old && /AI super|Gust|Warm wing|Drooping|front flaps|folds/.test(n)) continue; add(w, o.old ? { 'Backup batteries': -.82, 'Flight computers': 1.3, 'Cabin heat pump': -1.26, 'Radio box': -2.36 }[n] ?? x : x); } if (o.old) add(14, -1.98);
  PX.forEach(([x], i) => { if (!GOUT[gn].includes(i)) add(2 * MOD, x + (o.old ? OLDX : 0)); }); const mE = m, xE = q / m; if (gn) { add(GEN.kg - 18, GENX);   /* 117 kg of turbine, muffler and mounts in the wing roots at .25, 25 kg of power boxes in an empty battery bay at .97 */
     add(18, .84); add((gn * MOD - GEN.kg) * (o.fuel ?? 1), gn > 6 ? .95 : .84); } (o.seats || []).forEach((w, i) => w && add(w, SEATX[i])); if (o.bags) add(o.bags, BAGX);
  const x = q / m, sm = (x - NP) / MAC * 100; return { m, x, sm, xE, mE, ok: sm >= SAFE[0] && sm <= SAFE[1] && m <= AC.max + .5, heavy: m > AC.max + .5, noseLoad: clamp((x + .68) / 2.97) };
}

// ---------- gusts: how hard a bump pushes you, next to a small plane ----------
export const SLOPE = { x: 3.83, c172: 4.6 }, C172 = { m: 1111, s: 16.2, v: 62, c: 1.49 };
export function bump(w, o = {}) {   // sharp edged gust of w m/s with the usual softening for wing size; returns g either way
  const v = o.v ?? 36, m = o.m ?? AC.gross, k = (ws, c, a) => { const mu = 2 * ws / (RHO * G * c * a); return .88 * mu / (5.3 + mu); }, wx = m * G / AC.area, kx = k(wx, AC.area / AC.span, SLOPE.x), nx = kx * .5 * RHO * v * SLOPE.x * w / wx, wc = C172.m * G / C172.s, nc = k(wc, C172.c, SLOPE.c172) * .5 * RHO * C172.v * SLOPE.c172 * w / wc;
  return { raw: nx, soft: nx * (o.laser ? .45 : .7), c172: nc };   // panels that react after the bump take off about 30%, with the laser's warning about 55% (assumed goals)
}

// standing on its wheels nose up: how far the body rises as it tips about the main wheels, and how far the nose leg has to stretch (0..1 of .75 m)
export const TIP = .244, stance = a => ({ lift: .25 + 1.11 * Math.cos(a) + .68 * Math.sin(a) - 1.36, tall: clamp(((.05 + 1.11 * Math.cos(a) + 2.97 * Math.sin(a)) / Math.cos(a) - 1.16) / .75) });

// ---------- when power fails ----------
// Four battery buses, four modules each. Every motor has two windings on two different buses. WIND: the buses of each fan, left outer to right outer. Of all the ways to wire it, this one turns the nose least when any one bus dies. science/tyto_sizing.py tries them all
export const FANZ = [-2.48, -1.78, -1.08, 1.08, 1.78, 2.48], WIND = [[0, 1], [2, 3], [2, 3], [0, 1], [0, 1], [2, 3]], ONEW = .65 /* a motor on one winding, for a minute: this share of its power. Assumed */, YAW = { cda: 1.0, arm: 7.14 } /* a split rudder wide open, and how far out it sits */;
// out: fans that stopped, bus: buses that died, v: speed. share: push left next to all six, climb in m/s, trim: how much of the split rudder it takes to fly straight. If that is more than all of it, the computers ease the strong side
export function engineOut({ out = [], bus = [], v = 1.2 * vStall(), m = AC.gross } = {}) {
  const full = AC.tMax / (1 + v / 95) / AC.nf, q = .5 * RHO * v * v, can = q * YAW.cda * YAW.arm, T = FANZ.map((_, i) => out.includes(i) ? 0 : full * [0, ONEW ** (2 / 3), 1][WIND[i].filter(b => !bus.includes(b)).length]), dead = T.filter(t => t === 0).length, yaw = () => T.reduce((s, t, i) => s + t * FANZ[i], 0), y0 = yaw();
  if (Math.abs(y0) > can) { const sg = Math.sign(y0); for (const i of [0, 1, 2, 3, 4, 5].filter(i => FANZ[i] * sg > 0).sort((a, b) => Math.abs(FANZ[b]) - Math.abs(FANZ[a]))) { const over = Math.abs(yaw()) - can; if (over <= 0) break; T[i] -= Math.min(T[i], over / Math.abs(FANZ[i])); } }
  const thr = T.reduce((s, t) => s + t, 0), D = level(v, { m }).D + dead * q * .298 * .6 + Math.min(1, Math.abs(yaw()) / can) * q * YAW.cda;   // stopped fans block their ducts, and an open rudder drags
  return { thr, share: thr / full / AC.nf, grad: (thr - D) / (m * G), climb: (thr - D) / (m * G) * v, trim: Math.abs(y0) / can, dead };
}
// falling speed under the 76 ft parachute. 1.15 is what a Cirrus SR22 gets from its own: 65 ft across, 3,600 lb, about 1,700 ft a minute
export const CHUTED = 76 * FT, chuteFall = (m = AC.gross) => Math.sqrt(2 * m * G / (RHO * 1.15 * Math.PI / 4 * CHUTED ** 2));

// ---------- reading a landing place from the air ----------
// 1.2 million laser points a second over 35 degrees either side, each good to 1.2 in (3 cm). Assumed, like survey lidars sold today. h height, v speed
export function survey(h, v = VQ, pts = 1.2e6) { const swath = 2 * h * Math.tan(35 * Math.PI / 180), dens = pts / (swath * v), foot = .0005 * h; return { swath, dens, slope: Math.atan(.03 / Math.sqrt(dens * 9 * 9 / 12)) * 180 / Math.PI, foot, wire: dens * (foot + .01) }; }
