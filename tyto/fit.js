// Fitting tall and short people. The seat frame never moves: an air cushion lets a tall person sink, so the crush room under the seat stays whole.
import { THREE, clamp, sstep } from './kit.js';
import { top } from './shape.js';
export const SINK = .0508, H0 = 1.778, SIT = .525;   // how far the cushion gives, the height of the people in the model, and sitting height as a share of standing height (.523 for the middle man and .527 for the middle woman in the body size tables of the NC State Ergonomics Center)
export const more = h => SIT * (h - H0), sinkFor = h => clamp(more(h), 0, SINK), GROW = .1;
// how much of the sinking each point of a seated body or cushion follows: all of it at the hips, none at the knees and feet
const down = (x, y, z, pilot) => 1 - Math.max(sstep(.08, .47, x), pilot ? sstep(.02, .18, x) * sstep(-.17, -.2, z) * sstep(.2, .27, y) : 0);
// a taller body gains its extra height between the lap and the neck. Head size, hands and legs stay
const up = (x, y) => sstep(.12, .6, y) * (1 - sstep(0, .2, x));
export function bodyFit(m, pilot) {
  const P = m.geometry.attributes.position, n = P.count, A = new Float32Array(n * 3), B = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); A[i * 3 + 1] = -SINK * down(x, y, z, pilot); B[i * 3 + 1] = GROW * up(x, y); }
  m.geometry.morphAttributes.position = [new THREE.BufferAttribute(A, 3), new THREE.BufferAttribute(B, 3)]; m.geometry.morphTargetsRelative = true; m.updateMorphTargets(); return m;
}
// the top of the cushion between the side bolsters goes down with the person
export function cushionFit(g) {
  const P = g.attributes.position, n = P.count, A = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = Math.abs(P.getZ(i)); if (x < -.2 || y > .12) continue; const back = x < -.17 && y > .085; if (back) continue; A[i * 3 + 1] = -SINK * down(x, y, 0) * sstep(-.035, .04, y) * (1 - .82 * sstep(.185, .232, z)); }
  g.morphAttributes.position = [new THREE.BufferAttribute(A, 3)]; g.morphTargetsRelative = true; return g;
}
export const shift = (p, pilot) => [down(p[0], p[1], p[2], pilot), up(p[0], p[1])];
// the smallest gap between a head and whatever is over it: the inside of the glass, or a roof hoop. dh: how much higher the head sits than in the model
export function room(craft, i, dh) {
  const P = craft.crew[i].geometry.attributes.position, o = craft.seatG[i].position, hx = craft.seat0[i], H = craft.hoops; let T = -9; for (let k = 0; k < P.count; k++) T = Math.max(T, P.getY(k));
  let best = { gap: 9 }; for (let k = 0; k < P.count; k += 3) { const y0 = P.getY(k); if (y0 < T - .12) continue; const x = P.getX(k) + hx[0], y = y0 + hx[1] + dh, z = P.getZ(k) + hx[2], gx = (top(x + .01, z) - top(x - .01, z)) / .02, gz = (top(x, z + .01) - top(x, z - .01)) / .02, L = Math.hypot(1, gx, gz), g = (top(x, z) - y) / L - .005;
    if (g < best.gap) best = { gap: g, a: [x, y, z], b: [x - gx / L * g, y + g / L, z - gz / L * g], on: 'glass' };
    for (const [a, b, c, r] of H) { const dx = a - x, dy = b - y, dz = c - z, d = Math.hypot(dx, dy, dz) - r; if (d < best.gap) { const q = d / (d + r); best = { gap: d, a: [x, y, z], b: [x + dx * q, y + dy * q, z + dz * q], on: 'roof hoop' }; } } }
  void o; return best;
}
