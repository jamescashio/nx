// Two bug wipers, one for each outer wing. A small padded arm hugs the front edge and a motor in the wing pulls it to the tip and back, the way racing gliders do it.
// Parked, each arm folds away inside the wing root behind a flush cover, so nothing shows and nothing trips the air. In use it is dark like the wing.
import { THREE, clamp, lerp } from './kit.js';
import { top, bot, LE, T } from './shape.js';
const ZP = 3.46, ZE = 8.06, ZB = 6, Q = Math.sqrt(1 + T * T), mid = z => (top(LE(z) - .001, z) + bot(LE(z) - .001, z)) / 2, thick = z => top(LE(z) - .1, z) - bot(LE(z) - .1, z), CY = 11;
export function addWipers(X, { st, rb, tube, sec }) {
  const R = sec('wipe', 0, .12, 0), M = X.M, pad = st({ color: 0x15171b, roughness: .85 }), shell = st({ color: 0x39414b, roughness: .45, metalness: .15 }), add = X.add; X.wipers = []; const all = [];
  // the arm's shape: down the top skin, around the nose and back along the bottom, square to the front edge
  const P = [], n = 26, xz = d => [LE(ZB) - d / Q, ZB - d * T / Q]; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, d = .19 * Math.abs(t) ** 1.7 + .0006; P.push([d, (t < 0 ? top : bot)(...xz(d)) - mid(ZB)]); }
  const off = k => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dd = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dd, dy) || 1, [x, z] = xz(p[0] + dy / l * k); return [x - LE(ZB), p[1] - dd / l * k, z - ZB]; }), A = off(.0075), B = off(.0165);
  for (const s of [1, -1]) {
    const g = new THREE.Group(), m = L => L.map(([x, y, z]) => [x, y, z * s]); R.add(g); const o = [add(tube(m(A), .0065, 60, 8), pad, g), add(tube(m(B.slice(2, -2)), .0055, 60, 8), shell, g)];
    for (const i of [2, n - 2]) { const p = B[i]; o.push(add(rb(.075, .016, .034, .006), shell, g, [p[0], p[1], p[2] * s], [0, s * Math.atan(T) * -1, i < n / 2 ? .06 : -.06])); }
    const c = add(new THREE.CylinderGeometry(.0022, .0022, 1, 6), pad, R); c.castShadow = false; X.wipers.push({ g, c, s }); all.push(...o);
  }
  for (const q of all) q.castShadow = false; X.wipeM = all; poseWipers(X, 0, true);
}
const a = new THREE.Vector3(), b = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
// w: 0 parked by the body, 1 out at the tip
export function poseWipers(X, w, first) {
  w = clamp(w); if (!first && X.wipeW === w) return; X.wipeW = w; const z = lerp(ZP, ZE, w);
  const e = clamp(w / .03); for (const { g, c, s } of X.wipers) { g.visible = e > .02; if (!g.visible) { c.visible = false; continue; } g.position.set(LE(z), mid(z), z * s); g.scale.set(e, e * thick(z) / thick(ZB), e); a.set(LE(ZP) + .012, mid(ZP), ZP * s); b.set(LE(z) + .012, mid(z), z * s); const l = a.distanceTo(b); c.visible = l > .06; if (!c.visible) continue; c.position.copy(a).add(b).multiplyScalar(.5); c.scale.y = l; c.quaternion.setFromUnitVectors(Y, b.sub(a).normalize()); }
}
export const wave = t => { const q = (t % CY) / CY; return q < .82 ? .5 - .5 * Math.cos(q / .82 * Math.PI * 2) : 0; };   // out, back and a short rest
