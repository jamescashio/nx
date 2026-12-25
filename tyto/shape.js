// Tyto-X outline. Metres: +X nose, +Y up, +Z right wing. Every edge runs in one of two directions, 32 degrees either side of straight across.
import { clamp, lerp, sstep, D2R, nlf } from './kit.js';
export const T = Math.tan(32 * D2R), NOSE = 3.6, TAIL = -3.4, CO = 1.45, SP = 8.9, Z0 = SP - CO / (2 * T), ZK = (NOSE - TAIL - CO) / (2 * T), GY = -1.36;
export const LE = z => NOSE - T * Math.abs(z);
export const TE = z => { z = Math.abs(z); return z < ZK ? TAIL + T * z : z < Z0 ? LE(z) - CO : LE(Z0) - CO + T * (z - Z0); };
const TH = [[0, 1.24], [.7, 1.16], [1.2, 1.02], [2, .8], [3, .5], [ZK, .215], [6.2, .18], [Z0, .15], [SP, .012]];
const pch = (L, x) => { let i = 0; while (i < L.length - 2 && x > L[i + 1][0]) i++; const s = j => j <= 0 || j >= L.length - 1 ? 0 : (() => { const a = (L[j][1] - L[j - 1][1]) / (L[j][0] - L[j - 1][0]), b = (L[j + 1][1] - L[j][1]) / (L[j + 1][0] - L[j][0]); return a * b > 0 ? 2 * a * b / (a + b) : 0; })(), [x0, y0] = L[i], [x1, y1] = L[i + 1], h = x1 - x0, u = clamp((x - x0) / h), u2 = u * u, u3 = u2 * u; return y0 * (2 * u3 - 3 * u2 + 1) + h * s(i) * (u3 - 2 * u2 + u) + y1 * (3 * u2 - 2 * u3) + h * s(i + 1) * (u3 - u2); };
export const thick = z => Math.max(.004, pch(TH, Math.abs(z)));
export const hat = (x, z) => { const l = LE(z), c = l - TE(z); return c < .002 ? .5 : clamp((l - x) / c); };
const base = z => .017 * Math.abs(z), tw = z => -.05 * sstep(ZK * .8, SP, Math.abs(z)), bump = (x, z) => { const k = 1 - (z / 1.06) ** 2; return k <= 0 ? 0 : .3 * k ** 1.5 * sstep(3.35, 1.9, x) * sstep(-1.75, .5, x); };
// the canopy can be raised so its top sits level with the fan housings. h: how far up, s: how far the seats go up with it, both in metres
export const CAN = { h: .13, s: .05, f: .126 /* the floor, with everything on it, up by this much */, r: .04 /* the back seats, a little more */, d: .15 /* the shoulders beside the canopy, cut down by this much so the side glass reaches lower */, zw: .86, p: 3.4, q: 1.5, xf: 3.1, xa: 1.6, xb: .35, xr: -2.4 };
const lift = (x, z) => { z = Math.abs(z); return !CAN.h || z >= CAN.zw ? 0 : CAN.h * (1 - (z / CAN.zw) ** CAN.p) ** CAN.q * sstep(CAN.xf, CAN.xa, x) * sstep(CAN.xr, CAN.xb, x); };
const dip = (x, z) => { z = Math.abs(z); return !CAN.d || z < .5 || z > 1.1 ? 0 : CAN.d * sstep(.5, .72, z) * (1 - sstep(.7, 1.1, z)) * sstep(.1, 1.35, x) * (1 - sstep(1.9, 2.7, x)); };
// the back of the wing curls up a little, and the tips are no longer twisted nose up, so the wing holds its own nose up. Without that every back panel had to stay bent up to do the job, and the air made it pay.
// b, o: how far the back edge rises, as a share of the front to back length there, on the body and on the outer wings. t: how much the tips are twisted back nose down, in radians, on top of tw
export const CURL = { b: .027, o: .008, h: .6, t: .06 };
const curl = (h, z) => { z = Math.abs(z); return (h <= CURL.h ? 0 : lerp(CURL.b, CURL.o, sstep(2.9, 4.6, z)) * ((h - CURL.h) / (1 - CURL.h)) ** 2) + (h - .3) * CURL.t * sstep(3.55, SP, z); };
// a slightly rounder front edge on the outer wings. The section drag tool says it holds about a fifth more lift before the air lets go and rubs less when flying slowly, for almost nothing in cruise. A share of the front to back length, at most about .3 in (8 mm) on each side
export const NOSER = .06, blunt = (h, z) => NOSER * sstep(2.9, 4.4, Math.abs(z)) * Math.sqrt(h) * Math.exp(-h / .05);
export const top = (x, z) => { const h = hat(x, z), c = LE(z) - TE(z); return base(z) + 1.2 * nlf(h) * thick(z) + c * blunt(h, z) - (h - .3) * c * tw(z) * -1 + c * curl(h, z) + bump(x, z) + lift(x, z) - dip(x, z); };
export const bot = (x, z) => { const h = hat(x, z), c = LE(z) - TE(z); return base(z) - .8 * nlf(h) * thick(z) - c * blunt(h, z) - (h - .3) * c * tw(z) * -1 + c * curl(h, z); };
// fan housing: a low hump each side with a zigzag mouth, ending in a thin slot that blows along the back deck
export const HZ0 = .7, HZ1 = 3.2, FZ = [1.08, 1.78, 2.48], fanX = z => -.55 + .2 * (Math.abs(z) - 1);
// the corners of the zigzag are rounded: LIPW at the outer points, LIPI at the inner corners, where the air runs fastest. Each is how far the rounding reaches to either side, as a share of one zigzag
export const LIPW = .1, LIPI = .25, lip = z => { z = Math.abs(z); const u = ((z - HZ0) / 1.12 + 1) % 1; let m = u < .5 ? u : 1 - u; if (.5 - m < LIPI) m = .5 - (.5 - m) ** 2 / (2 * LIPI) - LIPI / 2; else if (m < LIPW && z > 1.2) m = m * m / (2 * LIPW) + LIPW / 2; return .98 - T * 1.12 * m; };
// the metal edge under the rounded cover keeps the sharp zigzag. It sits 1.4 in (3.5 cm) back, so the cover always reaches past it
export const lipM = z => { const u = ((Math.abs(z) - HZ0) / 1.12 + 1) % 1; return .945 - T * 1.12 * (u < .5 ? u : 1 - u); };
export const noz = z => TE(z) + .86;
// seen from ahead, the zigzag used to make the lip rise and sag by about an inch, because the deck climbs toward the back. LEV lifts the low spots and lowers the high ones onto one smooth line. Ups and downs cancel. LEVU raises the whole lip a quarter inch to make up for the thickness of the dividers, so the opening keeps its size
const LEVU = .006, LEVN = 100, LEV = (() => { const Y = [], z = i => HZ0 + (HZ1 - HZ0) * i / LEVN, m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i <= LEVN; i++) { const a = z(i), x = lip(a) - .06; Y.push(top(x, a) + .025 * (Math.exp(-(((a - 1.26) / .2) ** 2)) + Math.exp(-(((a - 2.38) / .2) ** 2)))); if (a < .92 || a > 2.84) continue; const v = [1, a - 1.9, (a - 1.9) ** 2]; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) m[r][c] += v[r] * v[c]; m[r][3] += v[r] * Y[i]; } }
  for (let i = 0; i < 3; i++) for (let r = 0; r < 3; r++) if (r !== i) { const k = m[r][i] / m[i][i]; for (let c = i; c < 4; c++) m[r][c] -= k * m[i][c]; } const [p, q, w] = m.map((r, i) => r[3] / r[i]); return Y.map((y, i) => { const a = z(i) - 1.9; return p + q * a + w * a * a - y + LEVU; }); })();
export const lev = z => { const u = clamp((Math.abs(z) - HZ0) / (HZ1 - HZ0)) * LEVN, i = Math.min(LEVN - 1, u | 0); return lerp(LEV[i], LEV[i + 1], u - i); };
export const hump = (s, z) => { z = Math.abs(z); const e = sstep(HZ0, HZ0 + .22, z) * (1 - sstep(HZ1 - .36, HZ1, z)); return e * ((s < .6 ? .384 + .035 * Math.sin(s / .6 * Math.PI) : lerp(.384, .085, sstep(.6, 1, s))) + (s < .45 ? lev(z) * (1 - sstep(0, .45, s)) : 0)); };
// the front of each mouth is a thick round lip. LIPT: how thick it is. The extra goes on the outside and fades out LIPB behind the tip, so the opening keeps its size. LIPF: how much of the thickness is the flare inside. LIPL: length of the flare over its height
export const LIPT = .095, LIPB = .45, LIPF = .75, LIPL = 1.6;
// a little thicker still at the two inner corners
export const lipT = z => { z = Math.abs(z); return LIPT + .025 * (Math.exp(-(((z - 1.26) / .2) ** 2)) + Math.exp(-(((z - 2.38) / .2) ** 2))); };
const lipE = z => { z = Math.abs(z); return sstep(HZ0, HZ0 + .22, z) * (1 - sstep(HZ1 - .36, HZ1, z)); }, lipC = z => { const q = (lip(z + .004) - lip(z - .004)) / .008; return 1 / Math.sqrt(1 + q * q); };
// how much the thick lip raises the fan housing at one spot
export const lipUp = (x, z) => { const a = Math.abs(z), L = lip(z); return a > HZ0 && a < HZ1 && x < L + .03 ? (lipT(z) - .036) * lipE(z) * (1 - sstep(0, LIPB, Math.max(0, (L - x) * lipC(z) + .017))) : 0; };
// how far back inside the mouth the lip starts to flare open
export const lipA = z => LIPF * LIPL * (.036 + (lipT(z) - .036) * lipE(z));
// how far behind the lip tip a spot at x is
export const lipD = (x, z) => (lip(z) - x) * lipC(z) + .017 * lipE(z);
// a point on the housing, d behind the lip tip. side 1: outside, -1: inside. Measured straight out from the housing, so the lip stays round where it turns down to the deck
export const lipAt = (d, z, side) => { const a = Math.abs(z), L = lip(z), x = L + (.017 * lipE(z) - d) / lipC(z), u = Math.max(0, (L - x) / (L - noz(z))), h = hump(u, z), q = (hump(u, a + .004) - hump(u, a - .004)) / .008, n = 1 / Math.sqrt(1 + q * q), t = .036 + (lipT(z) - .036) * lipE(z), B = LIPF * t, A = LIPL * B, A2 = 1.1 * t, tip = -.034 + B; let o = side > 0 ? .002 + lipUp(x, z) : -.034; if (side > 0) { if (d < A2) o = tip + (o - tip) * Math.sqrt(1 - ((A2 - d) / A2) ** 2); } else if (d < A) o += B * (1 - Math.sqrt(1 - ((A - d) / A) ** 2)); return [x, Math.max(top(x, z) - .03, top(x, z) + h + o * n), a - o * q * n]; };
// the blowing slot just inside the lip: how far behind the tip it sits, and how tall it is. Taller at the inner corners, where the air runs fastest
export const slotD = .04, slotH = z => { z = Math.abs(z); return .0025 + .0025 * Math.max(Math.exp(-(((z - 1.26) / .2) ** 4)), Math.exp(-(((z - 2.38) / .2) ** 4))); };
// a six sided outline whose slanted ends match the wing edges: [front x at center, back x at center, half width, center z]
export const HEX = { canopy: [3.0, -.42, .7, 0], nose: [3.41, 2.12, .17, 0], main: [-.12, -1.82, .3, 1.3], chute: [-.62, -1.5, .34, 0], lens: [2.02, 1.56, .24, 0], bay: [.5, -.62, .36, 0], hatch: [1.56, .56, .32, 0] };
export const hexD = (h, x, z) => { const d = Math.abs(z - h[3]); return Math.max(x - (h[0] - T * d), h[1] + T * d - x, d - h[2]); };
// planform area by strips
export const AREA = (() => { let a = 0; const n = 4000; for (let i = 0; i < n; i++) { const z = (i + .5) / n * SP; a += (LE(z) - TE(z)) * SP / n; } return a * 2; })();
// the parts of the back edge that move: name, inner end, outer end, hinge distance ahead of the back edge. All hinges run on the same two angles.
export const SURF = [['body', 0, .64, .55], ['flapI', .8, 1.9, .46], ['flapO', 1.94, 3.04, .46], ['elevI', 4.66, 5.62, .4], ['elevO', 5.66, 6.62, .4], ['split', 6.66, 7.62, .4]];
export const HD = z => { z = Math.abs(z); const c = LE(z) - TE(z); return z < .66 ? .55 : z < .78 ? lerp(.55, .46, (z - .66) / .12) : z < 3.1 ? .46 : z < 4.5 ? lerp(.46, .4, (z - 3.1) / 1.4) : Math.min(.4, c * .276); };
// the curved duct behind each mouth dips under the skin, so the whole fan is in the air and none of it is in view from straight ahead
export const FR = .382, DZ0 = .705, DZ1 = 2.87;
export const duct = (x, z) => { z = Math.abs(z); let d = 9, f = 0; for (const q of FZ) if (Math.abs(z - q) < d) { d = Math.abs(z - q); f = q; } const fx = fanX(f), k = sstep(lip(z) - .02, fx + .2, x) * sstep(Math.max(noz(z) + .12, fx - .85), fx - .18, x), e = sstep(DZ0, DZ0 + .02, z) * (1 - sstep(DZ1 - .02, DZ1, z)); return top(x, z) - k * e * (.05 + Math.sqrt(Math.max(0, FR * FR - d * d))); };
// intake strakes: thin fins that start at nothing and grow into the mouth. [front x, back x, z at the front, z at the back, height, thickness, 1 if it runs into the nose of a divider]
export const STRAKE = [[2.2, .9, .84, .8, .17, .05], [1.62, .625, 1.57, 1.55, .12, .036, 1], [1.5, .56, 2.3, 2.28, .12, .036, 1], [1.5, .76, 3.02, 3.02, .13, .04]];
