// How hard each control panel pushes: thin airfoil flap theory, a lifting wing correction, and a quarter off for real air.
import { SURF, LE, TE, SP } from './shape.js';
import { AC } from './phys.js';
export const PN = ['Body flap', 'Inner flap', 'Outer flap', 'Inner elevon', 'Outer elevon', 'Split rudder'];
const tau = E => { const t = Math.acos(Math.max(-1, Math.min(1, 2 * E - 1))); return 1 - (t - Math.sin(t)) / Math.PI; };
// A: twelve angles in radians, left wing first, back edge down is plus. v in m/s. Answers in newtons.
export function push(A, v) {
  const q = .6125 * v * v, cla = 2 * Math.PI * AC.ar / (AC.ar + 2), P = []; let lift = 0, roll = 0, yaw = 0, drag = 0;
  SURF.forEach(([, a, b, h], i) => { for (const s of [-1, 1]) { const d = A[(s > 0 ? 6 : 0) + i], z = (a + b) / 2, c = LE(z) - TE(z); let f = 0; if (i < 5) { const e = Math.sign(d) * Math.min(Math.abs(d), .3 + .5 * Math.max(0, Math.abs(d) - .3)); f = q * c * (b - a) * cla * tau(h / c) * .75 * e; lift += f; roll -= f * z * s; } else { f = 2.2 * q * h * (b - a) * Math.sin(d) ** 2; drag += f; yaw += f * z * s; } P.push({ i, s, z: z * s, x: TE(z) + h * .5, d, f }); } });
  // steady roll: the wing going down pushes back about half as hard as a perfect one
  return { P, lift, roll, yaw, drag, rate: roll / (q * AC.area * AC.span) / .5 * 2 * v / AC.span, SP };
}
