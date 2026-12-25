// The way aboard. Once Pegasus kneels, the middle floor is still 47 in (1.18 m) off the ground. This is a stair of five treads and six equal rises of 7.7 in (197 mm), one behind each gull door.
// It folds in three and lies flat under the floor, inside the seal of the door, so the smooth skin gets no new door and no new hole.
// Order of moves: the sill panel folds down, two sets of slides carry the pack out, the three parts swing open in a Z, the treads stay level, and a handrail swings out from the front frame.
import { sstep } from './kit.js';
import { ring, clamp, DECK } from './geom.js';
export const STAIR = (() => {
  const x = 3.27, w = .56, ground = .2, rise = (DECK - ground) / 6, run = .254, edge = .87, deep = .275, p = .065, d = .025, y = 1.34, th = Math.atan2(rise, run), s = Math.hypot(rise, run), pv = k => [edge + run * k - p, DECK - rise * k - .022];
  const a = (y - pv(1)[1]) / Math.sin(th), z = pv(1)[0] - a * Math.cos(th), LA = a + s + .075, LB = 2 * s, LC = s - .075 + (pv(5)[1] - ground - .02) / Math.sin(th), z0 = .835 - LA;
  return { x, w, ground, rise, run, edge, deep, p, d, y, th, s, a, z, LA, LB, LC, z0, slide: z - z0, n: 5, lb: 40 };
})();
// the angles of the three parts, from flat (0) to open (1), measured down from straight out
export const swing = u => { const T = STAIR.th; return [T * sstep(.42, 1, u), Math.PI - (Math.PI - T) * sstep(0, 1, u), T * sstep(.5, 1, u)]; };
export const PANEL = { x0: 2.925, x1: 3.615, a0: 113.6, a1: 128.7 };
export function addSteps(X, { K, M, rb, lit, skin, badge, THREE }) {
  const S = STAIR, V3 = (x, y, z) => new THREE.Vector3(x, y, z), top = X.sillG, kind = 'mech', RUB = M.rubber || M.black; X.stairs = {};
  const A = (s, p, q) => s > 0 ? [p, q] : [-q, -p];
  for (const s of [1, -1]) {
    const G = K.group(top), o = { parent: G, kind }, key = 'stair' + (s > 0 ? 'R' : 'L');
    // the sill panel, hinged along its lower edge
    const h0 = V3(...ring(PANEL.x0, s * PANEL.a1, -.036)), h1 = V3(...ring(PANEL.x1, s * PANEL.a1, -.036)), ax = h1.clone().sub(h0).normalize(), P = K.group(G, h0.toArray()), po = { parent: P, pos: h0.clone().negate().toArray(), kind };
    K.add(skin(PANEL.x1 - .004, PANEL.x0 + .004, ...A(s, PANEL.a0, PANEL.a1 - .3), -.036), M.trim, po); K.add(skin(PANEL.x1 - .008, PANEL.x0 + .008, ...A(s, PANEL.a0 + .3, PANEL.a1 - .5), -.046), M.hoop, po);
    for (const [a, b] of [[PANEL.a0 + 1.3, PANEL.a0 + 1.9]]) K.add(skin(PANEL.x1 - .05, PANEL.x0 + .05, ...A(s, a, b), -.0478), lit.cabin, po);
    for (const x of [PANEL.x0 + .09, S.x, PANEL.x1 - .09]) { const t = (x - PANEL.x0) / (PANEL.x1 - PANEL.x0), c = K.cyl(.0055, .07, M.steel, h1.clone().sub(h0).multiplyScalar(t).toArray(), 'x', { parent: P, seg: 14, kind }); c.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), ax)); }
    // the inside of the panel greets you once it hangs open: the maker's name, right way up from the ground
    { const am = (PANEL.a0 + PANEL.a1) / 2 - .4, xm = S.x, c = V3(...ring(xm, s * am, -.0475)), e = V3(...ring(xm + .05, s * am, -.0475)), f = V3(...ring(xm, s * (am + 1.5), -.0475)), xd = e.sub(c).normalize().multiplyScalar(s), yd = f.sub(c).normalize(), n = xd.clone().cross(yd).normalize(); badge(K, c.sub(h0).addScaledVector(n, .0004).toArray(), xd.toArray(), yd.toArray(), .3, .004, 0, { parent: P, kind }); }
    // the slot it leaves behind
    const px = PANEL.x1 - PANEL.x0 - .012, cx = (PANEL.x0 + PANEL.x1) / 2; K.box(px, .004, .72, M.well, [cx, 1.3725, s * .49], o); K.box(px, .004, .6, M.well, [cx, 1.2085, s * .41], o); K.box(px, .164, .004, M.well, [cx, 1.29, s * .112], o); for (const e of [1, -1]) K.box(.004, .164, .64, M.well, [cx + e * px / 2, 1.29, s * .43], o);
    // three stage slides beside the pack
    const ry = 1.296, rail = (g, off, a, b, m) => { for (const e of [1, -1]) K.box(.009, .03, b - a, m, [S.x + e * off, ry, s * (a + b) / 2], { parent: g, kind }); }; const R1 = K.group(G), R2 = K.group(G); rail(G, .331, .12, .54, M.steel); rail(R1, .3205, .12, .54, M.metal); rail(R2, .31, .12, .4, M.steel);
    // the pack: three pairs of side beams and five treads
    const C = K.group(G, [S.x, S.y, s * S.z0]), PA = K.group(C), PB = K.group(PA, [0, -S.d, s * S.LA]), PC = K.group(PB, [0, 2 * S.d, s * S.LB]), T = [], bx = S.w / 2 + .007;
    const beam = (g, L, y) => { for (const e of [1, -1]) { K.add(rb(.014, .042, L, .005), M.carbon || M.black, { parent: g, pos: [e * bx, y, s * L / 2], kind }); for (const f of [.02, L - .02]) K.add(rb(.0152, .0432, .04, .005), M.metal, { parent: g, pos: [e * bx, y, s * f], kind }); } };
    const pin = (g, y, z) => { for (const e of [1, -1]) K.cyl(.0125, .021, M.ring, [e * bx, y, s * z], 'x', { parent: g, seg: 20, kind }); K.cyl(.006, S.w, M.steel, [0, y, s * z], 'x', { parent: g, seg: 12, kind }); };
    beam(PA, S.LA, 0); beam(PB, S.LB, S.d); beam(PC, S.LC, -S.d); pin(PA, 0, 0); pin(PA, -S.d, S.LA); pin(PB, 2 * S.d, S.LB);
    for (const e of [1, -1]) K.box(.018, .075, .04, M.steel, [e * (bx + .0105), -.022, 0], { parent: C, kind });
    // once the stair is out, a foot under the top pivot stands on the sill, so the slides never carry a person
    for (const e of [1, -1]) { K.add(rb(.01, .07, .026, .003), M.steel, { parent: C, pos: [e * (bx + .0105), -.088, 0], kind }); K.add(rb(.016, .012, .15, .004), M.steel, { parent: C, pos: [e * (bx + .0105), -.119, -s * .062], kind }); for (const f of [-.01, -.12]) K.cyl(.0052, .014, RUB, [e * (bx + .0105), -.1246, s * f], 'x', { parent: C, seg: 14, kind }); }
    // weight on the stair closes the first joint and opens the second, so a bolt on each side locks the second one. A green light shows when both are home
    const bolts = [], okM = X.okM ??= new THREE.MeshStandardMaterial({ color: 0x0c2a18, emissive: 0x2dff8a, emissiveIntensity: 0, roughness: .4 }); for (const e of [1, -1]) { K.add(rb(.0075, .018, .07, .003), M.steel, { parent: PB, pos: [e * (bx + .0105), S.d - .008, s * (S.LB - .042)], kind }); K.add(rb(.0075, .018, .03, .003), M.steel, { parent: PC, pos: [e * (bx + .0105), -S.d - .008, s * .022], kind }); const B = K.group(PB, [e * (bx + .0105), S.d - .008, s * (S.LB - .03)]); K.cyl(.0032, .06, M.ring, [0, 0, 0], 'z', { parent: B, seg: 14, kind }); bolts.push(B); K.cyl(.0032, .002, okM, [e * (bx + .0148), S.d - .008, s * (S.LB - .062)], 'x', { parent: PB, seg: 14, kind }); }
    const tread = (g, y, z, i) => { const Q = K.group(g, [0, y, s * z]), zc = s * (S.p - S.deep / 2), q = { parent: Q, kind }; T.push([Q, i]);
      K.add(rb(S.w - .004, .019, S.deep - .006, .006), M.trim, { ...q, pos: [0, .0105, zc] }); K.add(rb(S.w - .004, .0215, .016, .005), M.metal, { ...q, pos: [0, .0108, s * (S.p - .008)] }); K.box(S.w - .11, .002, S.deep - .085, M.black, [0, .0208, zc - s * .008], q);
      for (let j = 0; j < 5; j++) K.box(S.w - .13, .0022, .005, M.metal, [0, .0222, s * (S.p - .072 - j * .033)], q); K.box(S.w - .06, .006, .003, lit.cabin, [0, .0105, s * (S.p + .0005)], q); for (const e of [1, -1]) K.cyl(.009, .018, M.ring, [e * bx, 0, 0], 'x', { ...q, seg: 16 }); };
    tread(PA, 0, S.a, 0); tread(PA, 0, S.a + S.s, 0); tread(PB, S.d, S.s - .075, 1); tread(PB, S.d, 2 * S.s - .075, 1); tread(PC, -S.d, S.s - .075, 2);
    for (const e of [1, -1]) { K.cyl(.024, .03, RUB, [e * bx, -S.d, s * (S.LC - .006)], 'x', { parent: PC, seg: 24, kind }); K.cyl(.009, .034, M.steel, [e * bx, -S.d, s * (S.LC - .006)], 'x', { parent: PC, seg: 14, kind }); }
    // the handrail: a tube in two lengths on the front frame. Folded, it is a grab handle beside the window
    const hx = 3.612, hz = .765, hy = 2.2, L = .74, H = K.group(G, [hx, hy, s * hz]), H2 = K.group(H), leg = K.group(H2, [0, -L + .002, 0]), leg2 = K.group(leg), t0 = .1, t1 = Math.atan2(2.0 - hz, hy - 1.37), Lo = Math.hypot(2.0 - hz, hy - 1.37); const v = { parent: H, kind };
    K.cyl(.0155, L, M.black, [0, -L / 2, 0], 'y', { ...v, seg: 20 }); K.cyl(.0185, .026, M.ring, [0, -L, 0], 'y', { ...v, seg: 20 }); K.cyl(.02, .042, M.ring, [0, 0, 0], 'x', { ...v, seg: 20 }); K.cyl(.009, .085, M.steel, [hx + .045, hy, s * hz], 'x', { parent: G, seg: 14, kind });
    K.cyl(.0125, L, M.steel, [0, -L / 2 + .012, 0], 'y', { parent: H2, seg: 18, kind }); K.cyl(.017, .034, M.ring, [0, -L + .002, 0], 'x', { parent: H2, seg: 18, kind });
    const LG = .47; K.cyl(.0095, LG, M.steel, [-.027, LG / 2, 0], 'y', { parent: leg, seg: 14, kind }); K.cyl(.0072, LG, M.metal, [-.027, LG / 2, 0], 'y', { parent: leg2, seg: 14, kind }); K.cyl(.01, .05, M.ring, [-.04, LG, 0], 'x', { parent: leg2, seg: 14, kind });
    // the foot of the leg stands on the side beam below it
    const beamY = z => { const z1 = S.edge + S.run - S.p, y1 = DECK - S.rise - .022; return y1 - (z - z1) * S.rise / S.run; }, legL = 1.37 - beamY(2.0) + .004; K.box(.036, .03, .05, M.ring, [S.w / 2 + .031, -S.d, s * ((2.0 - (S.edge + 4 * S.run - S.p + .075 * Math.cos(S.th))) / Math.cos(S.th))], { parent: PC, kind });
    let was = -1; K.anim(q => { const k = clamp(q[key] || 0); if (k === was) return; was = k; const k1 = sstep(0, .16, k), k2 = sstep(.12, .42, k) * S.slide, u = clamp((k - .4) / .42), [a, b, c] = swing(u), k4 = sstep(.76, .94, k), k5 = sstep(.88, 1, k);
      P.quaternion.setFromAxisAngle(ax, s * 2.52 * k1); C.visible = R1.visible = R2.visible = k > .002; C.position.z = s * (S.z0 + k2); R1.position.z = s * k2 / 2; R2.position.z = s * k2; PA.rotation.x = s * a; PB.rotation.x = s * (b - a); PC.rotation.x = s * (c - b);
      const rel = [-a, -S.th * sstep(0, 1, u), -c]; for (const [Q, i] of T) Q.rotation.x = s * rel[i];
      H.rotation.x = -s * (t0 + (t1 - t0) * k4); H2.position.y = -(Lo - L) * k4; leg.rotation.x = s * (t0 + (t1 - t0) * k4 - Math.PI) * k5; leg2.position.y = (legL - LG) * k5; const lk = sstep(.83, .87, k); for (const B of bolts) B.position.z = s * (S.LB - .03 + .034 * lk); if (s > 0) okM.emissiveIntensity = 1.6 * lk; });
    X.stairs[key] = { G, C, PC, H };
  }
}
