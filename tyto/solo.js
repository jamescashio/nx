// Tyto-X Solo: the version with nobody on board. Weights, fuel, height, range and time over the job. Hand formulas and round numbers, all estimates.
import { AC, GEN, MOD, PARTS, AIKW, SAFE, G, RHO, KT, LB, GENX, FT, clamp, thin, takeoff, vStall, noise, noiseBand, genDcd, slowD } from './phys.js';
export const NM = 1852;
// the outer wings unbolt at the fold joint. Long ones stretch that part by half. Lift point and average chord come from the same lattice method as the standard wing.
export const WING = { std: { k: 1, span: 17.8, area: 48.8, np: .604, mac: 4.036, cl: .91 /* front flaps folded away, as it flies on the job */, e: .86, kg: 0, wx: -.45 }, long: { k: 1.5, span: 22.3, area: 54.4, np: .163, mac: 3.756, cl: 1.0, e: .78 /* what the new shape gets, section drag that grows with lift included */, kg: 58, wx: -.86 } };
// what each job puts on board. kg and where it sits, metres ahead of the model's middle
export const LOADS = {
  watch: { n: 'Watch', s: 'Cameras, up high', wing: 'long', gens: 2, mods: 4, kw: .35, h: 25000, pay: [['Camera pod', 55, -.02]] },
  relay: { n: 'Relay', s: 'A cell tower in the sky', wing: 'long', gens: 2, mods: 4, kw: 1.6, h: 22000, pay: [['Phone and radio relay', 60, -.08]] },
  rescue: { n: 'Rescue', s: 'Find and drop help', wing: 'std', gens: 2, mods: 8, kw: .35, h: 8000, pay: [['Camera pod', 55, -.02], ['Four rescue kits', 120, -.24]] },
  drop: { n: 'Supply drop', s: 'Aid by parachute', wing: 'std', gens: 2, mods: 8, kw: .15, h: 8000, pay: [['Eight supply packs', 240, .34], ['Drop rack and rollers', 16, .34], ['Marking laser', 1 /* one watt, in the belly camera ball, estimated */, 1.8]] },
  carry: { n: 'Carry', s: 'Small cargo, short strips', wing: 'std', gens: 2, mods: 8, kw: .05, h: 10000, pay: [['Cargo', 360, .36]] },
  quiet: { n: 'Silent', s: 'All battery, short range', wing: 'std', gens: 0, mods: 25, kw: .35, h: 3000, pay: [['Camera pod', 55, -.02]] },
  far: { n: 'Farthest', s: 'Nothing but fuel', wing: 'long', gens: 2, mods: 4, kw: .05, h: 18000, pay: [] }
};
export const TRIM = ['Trim weight in the nose', 29, 3.1];   // only with the standard wings, so it never gets tail heavy as the tank empties
const OUT = ['Seats, trim and dash', 'Airbag belts, headrests and filter', 'Canopy', 'Cabin heat pump', 'Boarding ladder and floor lid', 'Second parachute handle and cable'];   // what comes out with the people
export const BASE = PARTS.filter(([n]) => !OUT.includes(n)), ADD = [['Flat lid where the canopy was', 13.3, 1.25], ['Self flying computers, traffic radar and cameras', 18, 1.75], ['Two Starlink kits and a backup radio', 4.45, .2]];
const HOT = .9 + AIKW, sum = (L, f) => L.reduce((a, q) => a + f(q), 0);
// air at a height: how thin it is, next to sea level
// ---------- solar skin ----------
const TAU2 = Math.PI * 2, R2 = Math.PI / 180;
// Thin panels bonded to the top. The French lab CEA-Liten built one under 800 grams a square meter that makes more than 190 watts in full sun. Areas leave out the front edge, the moving panels, the intakes and the hatches.
export const SOLAR = { eff: .19, kg: .8, loss: .93, lat: 30.4, start: 8, area: { wing: w => w.k > 1 ? 10.2 : 7.8, top: w => w.k > 1 ? 20.3 : 17.8 } }, DOY = m => (m - 1) * 30.4 + 21;
export const sunUp = (hod, doy, lat = SOLAR.lat) => { const d = -23.44 * Math.cos(TAU2 * (doy + 10) / 365) * R2, l = lat * R2; return Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos((hod - 12) / 24 * TAU2); };
export function sunKw(m2, h, hod, doy) { const s = sunUp(hod % 24, doy + Math.floor(hod / 24)); if (s < .03) return 0; const a = Math.min(.9, .14 * h / 1000), I = 1353 * ((1 - a) * .7 ** ((1 / s) ** .678) + a); return m2 * SOLAR.eff * SOLAR.loss * I / 1000 * s; }   // clear sky, thinner air up high
export const sunDay = (m2, h, doy) => { let q = 0; for (let t = 0; t < 24; t += .25) q += sunKw(m2, h, t, doy) * .25; return q; };
export { thin }; export const horizon = h => 3.57 * Math.sqrt(h);   // km to the horizon from h metres
export function level(L, m, v, h, o = {}) {   // true airspeed in m/s, height in m
  const w = WING[L.wing], rho = RHO * thin(h), q = .5 * rho * v * v, cl = m * G / (q * w.area), cd0 = AC.Cd0 + (o.pod ? .0007 : 0) + cl * cl / (Math.PI * w.span ** 2 / w.area * w.e) + slowD(cl), air = L.gens && L.air !== 0 /* turbines breathe through their own mouths; fuel cells and piston engines are not counted here */, kw0 = air ? q * w.area * cd0 * (Math.sqrt(v * v + 2 * q * w.area * cd0 / (rho * AC.disk)) + v) / 2 / AC.eta / 930 + HOT + L.kw : 0, cd = cd0 + (air ? genDcd(Math.min(kw0, L.gkw ?? L.gens * GEN.kw), v, { rho, area: w.area, n: L.gens }) : 0), D = q * w.area * cd, ve = Math.sqrt(v * v + 2 * D / (rho * AC.disk)), vd = (ve + v) / 2;
  return { cl, D, ld: m * G / D, kw: D * vd / AC.eta / 930 + HOT + L.kw };
}
export const slow = (L, m, h) => Math.sqrt(2 * m * G / (RHO * thin(h) * WING[L.wing].area * WING[L.wing].cl)) * 1.2;   // slowest safe speed, 20% over the stall
const MEM = new Map(), speed = (L, m, h, f, pod) => { m = Math.round(m / 10) * 10; h = Math.round(h / 60) * 60; const id = L.wing + L.kw + f + +!!pod + '|' + m + '|' + h + '|' + (L.gens || 0) + (L.gkw ?? '') + (L.air ?? ''), hit = MEM.get(id); if (hit) return hit; let b = null; const v0 = slow(L, m, h); for (let v = v0; v < v0 * 2.1; v += v0 * .03) { const r = level(L, m, v, h, { pod }), k = f === 'far' ? r.kw / v : r.kw; if (!b || k < b.k) b = { k, v, ...r }; } if (MEM.size > 40000) MEM.clear(); MEM.set(id, b); return b; };
export const genKw = (L, h) => (L.gkw ?? L.gens * GEN.kw) * thin(h) ** .8;   // generators lose power as the air thins (assumed)
const CEIL = new Map();
export function ceiling(L, m) { m = Math.round(m / 10) * 10; const id = L.wing + L.gens + (L.gkw ?? '') + L.kw + '|' + m, c = CEIL.get(id); if (c != null) return c; const r = ceil1(L, m); CEIL.set(id, r); return r; }
function ceil1(L, m) { let a = 0, b = 13000; for (let i = 0; i < 24; i++) { const h = (a + b) / 2, r = speed(L, m, h, 'long'), up = m * G * .508 / AC.eta / 930; (L.gens ? genKw(L, h) : 400) > r.kw + up ? a = h : b = h; } return L.gens ? a : Math.min(a, 6000); }   // still able to climb 100 ft a minute
export function fit(key, o = {}) {   // weights and fuel for a load. o.cargo kg changes the cargo, o.wing the wings
  const L0 = LOADS[key], L = { ...L0, wing: o.wing || L0.wing, pay: L0.pay.map(q => q[0] === 'Cargo' && o.cargo != null ? [q[0], o.cargo, q[2]] : q) }, w = WING[L.wing], P = [...BASE.map(q => q[0] === 'Outer wings' ? [q[0], q[1] + w.kg, w.wx] : q), ...(w.k > 1 || !L.gens ? [] : [TRIM]), ...(o.sun ? [['Solar skin', SOLAR.area[o.sun](w) * SOLAR.kg, o.sun === 'top' ? .2 : w.k > 1 ? -.75 : -.5]] : [])], empty = sum(P, q => q[1]) + sum(ADD, q => q[1]), pay = sum(L.pay, q => q[1]), pw = L.gens && o.pw, gen = pw ? pw.kg : L.gens * GEN.kg / 2, bat = L.mods * MOD, room = AC.gross - empty - pay - gen - bat, fuel = !L.gens ? 0 : !pw ? room : pw.fuel.f ? Math.max(0, Math.min(room * pw.fuel.f, pw.box[1] * pw.fuel.rho)) : Math.max(0, room - pw.fuel.tank), tank = !pw ? 0 : pw.fuel.f ? fuel * (1 / pw.fuel.f - 1) : pw.fuel.tank, kwh = bat * AC.whkg / 1000; if (pw) { L.gkw = pw.kw; L.air = pw.air ? 1 : 0; }   // o.pw: another kind of generator, from power.js
  return { sun: o.sun ? SOLAR.area[o.sun](w) : 0, key, L, w, P, empty, pay, gen, bat, fuel, tank, pw, e1: pw ? pw.fuel.lhv * pw.eff : E1, kwh, gal: fuel / .804 / 3.78541, gross: empty + pay + gen + bat + fuel + tank };
}
const MODX = { 4: 2.14, 8: 1.92, 25: 1.45 }, GX = GENX, TANK = { L: .24, S: 1.3 };   // where the batteries, the generators and the two tanks sit
export const tankOf = A => A.w.k > 1 ? 'L' : 'S';
export function balance(A, f = 1, gone) {   // center of weight with the tank a fraction full
  const L = A.L, I = [...A.P, ...ADD, ...L.pay.filter(q => q[0] !== gone), ['g', A.gen - (A.gen && !A.pw ? 18 : 0), A.pw?.gx ?? GX], ['t', A.tank + (A.gen && !A.pw ? 18 : 0), TANK[tankOf(A)]], ['b', A.bat, MODX[L.mods]]], m0 = sum(I, q => q[1]), q0 = sum(I, q => q[1] * q[2]), tx = TANK[tankOf(A)], m = m0 + A.fuel * f, x = (q0 + A.fuel * f * tx) / m; return { m, x, tx, sm: (x - A.w.np) / A.w.mac * 100 };
}
// fly it: out to the job, stay, and home, burning fuel as it goes. stay in hours, or null for the longest that still leaves the reserve. A tenth of the energy is held for weather, plus 45 minutes.
const E1 = GEN.lhv * GEN.eff;   // electric kWh from a kilogram of fuel
export function fly(A, d, o = {}) {
  const E1 = A.e1, L = A.L, want = o.h ?? L.h * FT, lift = A.gross * G / 3.6e6 / AC.eta / .93, bat0 = A.kwh * .9, dt = 1 / 6, climb = h => h * lift, doy = o.doy ?? 172;
  const go = stay => { let m = A.gross, E = L.gens ? A.fuel * E1 * .9 : bat0 * .9, t = 0, x = 0, st = 0, hi = 0, top = 0; const h0 = Math.min(want, ceiling(L, m)); E -= climb(h0) + 2.6; top = h0; let ph = 0, log = [];
    while (t < 200) { const h = Math.min(want, ph || L.gens ? ceiling(L, m) : h0), r = speed(L, m, h, ph === 1 ? 'long' : 'far', ph === 1 && L.pay.some(q => /pod/.test(q[0]))), net = A.sun ? Math.max(0, r.kw - sunKw(A.sun, h, SOLAR.start + t, doy)) : r.kw, need = ph === 2 ? 0 : (d - 0) / (r.v * 3.6) * r.kw, rs = r.kw * .75; if (h > top) { E -= climb(h - top); top = h; } hi = Math.max(hi, h); log.push([t, h, ph, r.kw, r.v, m]);
      if (ph === 0) { const s = Math.min(dt, (d - x) / (r.v * 3.6)); x += s * r.v * 3.6; t += s; E -= s * net; if (L.gens) m -= s * net / E1; if (x >= d - 1e-6) { ph = 1; } }
      else if (ph === 1) { const left = stay - st, s = Math.min(dt, left); if (s <= 1e-6) { ph = 2; x = 0; continue; } st += s; t += s; E -= s * net; if (L.gens) m -= s * net / E1; void need; }
      else { const s = Math.min(dt, (d - x) / (r.v * 3.6)); x += s * r.v * 3.6; t += s; E -= s * net; if (L.gens) m -= s * net / E1; if (x >= d - 1e-6 || d === 0) return { ok: E >= rs, t, hi, st, E, rs, log, m }; }
      if (E < 0) return { ok: false, t, hi, st, E, rs, log, m }; } return { ok: false, t, hi, st, E, rs: 0, log, m }; };
  if (o.stay != null) return go(o.stay); let r = go(0); if (!r.ok) return { ...r, st: -1 }; let a = 0, b = 130; for (let i = 0; i < 16; i++) { const s = (a + b) / 2; go(s).ok ? a = s : b = s; } return go(a);
}
export function reach(A, o = {}) { let a = 0, b = 20000; for (let i = 0; i < 15; i++) { const d = (a + b) / 2, r = oneway(A, d, o); r ? a = d : b = d; } return a; }   // km, one way
function oneway(A, d, o) { const E1 = A.e1, L = A.L, want = o.h ?? L.h * FT, lift = A.gross * G / 3.6e6 / AC.eta / .93; let m = A.gross, E = (L.gens ? A.fuel * E1 : A.kwh * .9) * .9, x = 0, top = 0, t = SOLAR.start; const doy = o.doy ?? 172; E -= 2.6; for (let i = 0; i < 900; i++) { const h = Math.min(want, ceiling(L, m)), r = speed(L, m, h, 'far'); if (h > top) { E -= (h - top) * lift; top = h; } const s = Math.min(.5, (d - x) / (r.v * 3.6)); const net = A.sun ? Math.max(0, r.kw - sunKw(A.sun, h, t, doy)) : r.kw; t += s; x += s * r.v * 3.6; E -= s * net; if (L.gens) m -= s * net / E1; if (E < r.kw * .75) return false; if (x >= d - .01) return true; } return false; }
export const runway = A => { const full = takeoff().pk / .93, pm = A.L.gens * GEN.kw + GEN.maxC * A.kwh, pf = Math.min(1, (pm / full) ** (2 / 3)), t0 = AC.tMax; AC.tMax = t0 * pf; const r = takeoff(A.gross); AC.tMax = t0; return { pf, roll: r.roll, over: r.over }; };
// what a camera can tell at a distance. Textbook rule: about 2 dots across to spot a thing, 8 to say what kind, 13 or more to say which one.
export const CAMERA = { px: 3840, fov: .9 }, DOTS = { spot: 2, kind: 8, which: 13 }, dots = (size, r, fov = CAMERA.fov) => size / (r * fov * Math.PI / 180) * CAMERA.px, sees = (size, n, vis = 40000) => { let r = size / (n * CAMERA.fov * Math.PI / 180) * CAMERA.px; return Math.min(r, vis); };
export const bandUnder = (A, h, v = 34) => noiseBand({ v, thr: level(A.L, A.gross * .85, v, 0).D, r: Math.max(30, h) });
export const heardUnder = (A, h, v = 34) => noise({ v, thr: level(A.L, A.gross * .85, v, 0).D, r: Math.max(30, h) }).dBA;
void SAFE; void LB; void KT; void vStall;
