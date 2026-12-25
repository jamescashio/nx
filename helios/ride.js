// Smooth ride. One gust, felt twice: once with nothing done, once with the lidar, the nose vanes and the quick tabs at work.
// The aircraft is a stiff body that can rise, fall and pitch. The lift builds up over a moment the way it does on a real wing (Kussner for the gust, Wagner for the motion), and the gust reaches the tail later than the wing.
// It was written twice, here and in Python, and the two agree within 0.02 g. The wing does not flex in it and the gust is the same from tip to tip, so it is an estimate and not a test.
import { X5, TAIL, NP, WTS, BAYS, isa, KT, LB, G0 } from './aero5.js';
import { CTRL, RING, wingAt, clamp } from './geom.js';
import { lineChart } from './chart.js';

const D = Math.PI / 180, FT = .3048, slope = A => 2 * Math.PI * A / (A + 2), nf = (v, d = 0) => (+v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const behind = ([a, b]) => { let s = 0; for (let i = 0; i < 200; i++) s += wingAt(a + (i + .5) * (b - a) / 200).c * (b - a) / 200; return 2 * s; };   // wing area that has this surface at its back edge
const eff = e => { const t = Math.acos(2 * e - 1); return 1 - (t - Math.sin(t)) / Math.PI; };   // how much a flap of this share of the chord works like turning the whole wing (thin aerofoil theory)
// the tabs: the last tenth of the chord behind each flap, four a side. deg is how far they turn, rate how fast in degrees a second, see how far ahead the laser feels in metres, looks how often a second
export const TAB = { cut: .1, n: 4, deg: 20, rate: 150, ail: 10, see: 200, looks: 50 };
export const AIR = { cruise: ['Cruise', 270, 35000, { kp: .3, sg: .2, lead: .06 }], descent: ['Descent', 210, 10000, { kp: .3, sg: .12, lead: 0 }], approach: ['Approach', 120, 1500, { kp: .75, sg: .12, lead: 0 }] };

let memo = {};
function craftNumbers() {
  const key = X5.ver + X5.pack; if (memo.key === key) return memo; const mac = X5.mac, cgm = .2, xcg = X5.xac + .25 * mac - cgm * mac; let I = 10900; for (const [k, w, x] of WTS()) { I += w * LB * (x - xcg) ** 2; if (/battery$/.test(k)) for (const [, f, u] of BAYS()) I += f * w * LB * (u - x) ** 2; }   // how hard it is to pitch: every part at its own place, the battery spread along the floor
   for (const x of [4.25, 2.87]) I += 380 * LB * (x - xcg) ** 2;
  return memo = { key, xcg, I, lt: xcg - TAIL.xq, cgm, np: NP().mid, sF: behind(CTRL.flap) / X5.S, sA: behind(CTRL.ail) / X5.S, tF: eff(TAB.cut) * .8, tA: eff(1 - CTRL.f) * .75 };
}
// where: a key of AIR. U: strength of the gust in ft/s. H: half its length in ft. use: { lidar, vane }
export function ride(where, U, H, use = {}, dt = .002, T = 3.4) {
  const [, kt, ft, P] = AIR[where], C = craftNumbers(), A = isa(ft), V = kt * KT, mass = X5.lb * LB, q = .5 * A.rho * V * V, M = V / A.a, be = Math.sqrt(1 - M * M), AR = X5.AR, S = X5.S, mac = X5.mac, xw = X5.xac - C.xcg;
  const aw = 2 * Math.PI * AR / (2 + Math.sqrt((AR * be) ** 2 + 4)), dR = 2 * RING.r, at = .9 * (TAIL.S * slope(TAIL.AR) * Math.cos(44 * D) ** 2 + dR * RING.c * 2 * slope(dR / RING.c)) / S, de = 2 * aw / (Math.PI * AR), Cma = -(C.np - C.cgm) * (aw + at * (1 - de)), Cmb = Cma - (xw / mac * aw - C.lt / mac * at * (1 - de)), dT = aw * C.tF * C.sF, dA = aw * C.tA * C.sA;
  const n = Math.round(T / dt), s2 = 2 * V / mac, G = new Float64Array(n), up = U >= 0 ? 1 : -1; for (let i = 0; i < n; i++) { const x = (i * dt - .6) * V, L = 2 * H * FT; if (x > 0 && x < L) G[i] = U * FT / 2 * (1 - Math.cos(2 * Math.PI * x / L)) / V; } void up;
  const lag = u => { const o = new Float64Array(n), e1 = Math.exp(-.13 * s2 * dt), e2 = Math.exp(-s2 * dt); let a = 0, b = 0; for (let i = 0; i < n; i++) { a = a * e1 + u[i] * (1 - e1); b = b * e2 + u[i] * (1 - e2); o[i] = .5 * a + .5 * b; } return o; };
  const shift = (u, k) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) { const j = i + k; o[i] = j >= 0 && j < n ? u[j] : 0; } return o; }, blur = (u, sg) => { const w = Math.max(1, sg / dt), r = Math.ceil(4 * w), K = []; let t = 0; for (let j = -r; j <= r; j++) { const k = Math.exp(-.5 * (j / w) ** 2); K.push(k); t += k; } const o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = -r; j <= r; j++) s += K[j + r] * u[clamp(i + j, 0, n - 1)]; o[i] = s / t; } return o; };
  const Gw = lag(G), kT = Math.round(C.lt / V / dt), Gt = shift(G, -kT); let lead = new Float64Array(n), th0 = new Float64Array(n);
  if (use.lidar) { // each look averages 82 ft (25 m) of air
    const k = Math.max(1, Math.round(25 / V / dt)), o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += G[clamp(i + j - (k >> 1), 0, n - 1)]; o[i] = s / k; } const Ge = lag(blur(o, .012)); lead = shift(Ge, Math.round(1.6 / 60 / dt)); const hz = Math.min((TAB.see / V - .05) / 2.5, P.sg), b = shift(blur(Ge, hz), Math.round(P.lead / dt)); for (let i = 0; i < n; i++) th0[i] = clamp(-P.kp * b[i], -6 * D, 6 * D); th0 = blur(th0, .05); }   // eased, so the nose never moves with a jerk
  if (use.vane) { const o = shift(G, Math.round((5.85 / V - .03) / dt)), f = Math.exp(-dt / .015); let z = 0; for (let i = 0; i < n; i++) { z = z * f + o[i] * (1 - f); o[i] = z; } lead = lag(o); }
  const on = use.lidar || use.vane, dm = TAB.deg * D, am = TAB.ail * D, tot = dT * dm + dA * am, rl = TAB.rate * D, ra = 60 * D, f1 = Math.exp(-.0455 * s2 * dt), f2 = Math.exp(-.3 * s2 * dt), eps = new Float64Array(n + kT + 1), O = { g: new Float64Array(n), tab: new Float64Array(n), ail: new Float64Array(n), th: new Float64Array(n), y: new Float64Array(n), el: new Float64Array(n), gust: G, n, dt, V };
  let w = 0, th = 0, qq = 0, x1 = 0, x2 = 0, t = 0, vt = 0, a = 0, va = 0, e = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const m = th - w / V; x1 = x1 * f1 + m * (1 - f1); x2 = x2 * f2 + m * (1 - f2); const al = .5 * m + .165 * x1 + .335 * x2 + Gw[i]; eps[i + kT] = de * al; const k = on ? clamp(-lead[i] * aw / tot, -1, 1) : 0;
    vt = clamp(vt + (3600 * (k * dm - t) - 96 * vt) * dt, -rl, rl); t += vt * dt; va = clamp(va + (1600 * (k * am - a) - 64 * va) * dt, -ra, ra); a += va * dt;
    const j = Math.min(n - 1, i + 1), h = Math.max(0, i - 1), qr = (th0[j] - th0[h]) / ((j - h) * dt), qd0 = (th0[j] - 2 * th0[i] + th0[h]) / (dt * dt), cmd = clamp(1.2 * (th - th0[i]) + .6 * (qq - qr) - C.I * qd0 / (q * S * at * C.lt), -.21, .21); e += clamp((cmd - e) * 15, -.44, .44) * dt;
    const CLw = aw * al + dT * t + dA * a, CLt = at * (m + qq * C.lt / V + Gt[i] - eps[i] + e), wd = q * S * (CLw + CLt) / mass, qd = q * S * (xw * CLw - C.lt * CLt + mac * Cmb * al - mac * (.55 * t * C.sF + .6 * a * C.sA)) / C.I;
    w += wd * dt; qq += qd * dt; th += qq * dt; y += w * dt; O.g[i] = (wd + qd * (2.75 - C.xcg)) / G0; O.tab[i] = t / D; O.ail[i] = a / D; O.th[i] = th / D; O.y[i] = y; O.el[i] = e / D;
  }
  O.peak = Math.max(...O.g.map(Math.abs)); return O;
}
// how rough the FAA calls a gust of this strength
export const rough = u => u < 20 ? 'light' : u < 35 ? 'moderate' : u < 50 ? 'severe' : 'extreme';

// ---------- the panel in Safety ----------
export function makeRide({ seg, onSee }) {
  const $ = id => document.getElementById(id), box = $('rdC'); if (!box) return { refresh() { } }; const Q = { at: 'cruise', U: 25, H: 100, lidar: true, vane: true };
  function draw() {
    const a = ride(Q.at, Q.U, Q.H), b = ride(Q.at, Q.U, Q.H, Q), cut = Math.round(100 * (1 - b.peak / a.peak)), W = 340, H = 176, x = t => 34 + t * (W - 44), top = Math.max(.25, Math.ceil(Math.max(a.peak, b.peak) * 10 + .4) / 10), y = g => 88 - g / top * 72, t0 = .45, t1 = Math.min(3.2, .6 + 2 * Q.H * FT / a.V + 1.15), P = o => { let s = ''; for (let i = 0; i < o.n; i += 4) { const t = i * o.dt; if (t < t0 || t > t1) continue; s += (s ? 'L' : 'M') + x((t - t0) / (t1 - t0)).toFixed(1) + ' ' + y(o.g[i]).toFixed(1); } return s; };
    const g0 = x((.6 - t0) / (t1 - t0)), g1 = x((.6 + 2 * Q.H * FT / a.V - t0) / (t1 - t0)), tick = top > .8 ? .5 : top > .4 ? .3 : .2;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="What your seat feels in this gust. With nothing done the push peaks at ${nf(a.peak, 2)} g. With the system it peaks at ${nf(b.peak, 2)} g."><rect x="${g0}" y="12" width="${g1 - g0}" height="152" rx="4" class="gz"/><text x="${(g0 + g1) / 2}" y="173" text-anchor="middle">in the gust</text>${[tick, 0, -tick].map(v => `<line x1="34" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="gl${v ? '' : ' z'}"/><text x="30" y="${y(v) + 4}" text-anchor="end">${v ? nf(v, 1) : '0'}</text>`).join('')}<text x="4" y="10">g</text><path d="${P(a)}" class="ra"/><path d="${P(b)}" class="rb"/></svg>`;
    $('rdA').textContent = nf(a.peak, 2) + ' g'; $('rdB').textContent = nf(b.peak, 2) + ' g'; $('rdUo').textContent = `${nf(Q.U)} ft/s (${nf(Q.U * FT, 1)} m/s), ${rough(Q.U)}`; $('rdHo').textContent = `${nf(2 * Q.H)} ft (${nf(2 * Q.H * FT)} m)`; const most = Math.max(...b.tab.map(Math.abs)) > TAB.deg - .8, s = TAB.see / a.V;
    $('rdT').innerHTML = !Q.lidar && !Q.vane ? '<b>Both sensors are off.</b> The tabs stay still, and the ride is what any stiff wing would give you.' : `<b>${cut < 3 ? 'No real change.' : `It takes out ${cut}% of the push.`}</b> ${Q.lidar ? `The laser gives ${nf(s, 1)} seconds of warning here.` : 'With the laser out, only the vanes on the nose feel the gust, a few hundredths of a second ahead of the wing.'} ${most ? 'The tabs reach their stops in this one, so part of it still gets through.' : Q.H <= 40 ? 'Very short bumps are the hard ones. They are over before the tabs can turn all the way.' : 'The tabs stay clear of their stops.'}`;
  }
  seg('rdW', d => { Q.at = d.v; draw(); }); for (const [id, k] of [['rdU', 'U'], ['rdH', 'H']]) $(id).addEventListener('input', e => { Q[k] = +e.target.value; draw(); }); for (const [id, k] of [['rdL', 'lidar'], ['rdV', 'vane']]) $(id).addEventListener('change', e => { Q[k] = e.target.checked; draw(); }); $('rdP').addEventListener('click', onSee); draw(); void lineChart;
  return { refresh: draw };
}

// ---------- the little trace beside the aircraft while the scene plays ----------
export function makeTrace(el) {
  let last = ''; const W = 200, H = 74, y = g => 38 - g / .6 * 30;
  return { show(o) { if (!el) return; el.hidden = !o; if (!o) { last = ''; return; } const key = [o.i, o.ka | 0, o.kb | 0].join(); if (key === last) return; last = key; const P = (r, k) => { let s = ''; const i0 = 200, i1 = 1040; for (let i = i0; i <= Math.min(i1, k); i += 6) s += (s ? 'L' : 'M') + (4 + (i - i0) / (i1 - i0) * (W - 8)).toFixed(1) + ' ' + y(r.g[i]).toFixed(1); return s; }, v = (r, k) => { let m = 0; for (let i = 0; i <= Math.min(k, r.n - 1); i++) m = Math.max(m, Math.abs(r.g[i])); return m; };
    el.innerHTML = `<b>What your seat feels</b><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="4" x2="${W - 4}" y1="${y(0)}" y2="${y(0)}" class="gl z"/><path class="ra" d="${P(o.a, o.ka)}"/><path class="rb" d="${P(o.b, o.kb)}"/></svg><span class="a">Nothing done <i>${nf(v(o.a, o.ka), 2)} g</i></span><span class="b">With the lidar <i>${o.kb > 0 ? nf(v(o.b, o.kb), 2) + ' g' : ''}</i></span>`; } };
}
