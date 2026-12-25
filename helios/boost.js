// Three things that joined together: lights that warn birds, power given back to homes, and a close look at the shark skin film.
import { THREE } from './kit.js';
import { span, wingAt } from './geom.js';
import { SHARK } from './aero5.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
const merge = L => { const g = new THREE.BufferGeometry(), A = L.map(q => q.index ? q.toNonIndexed() : q); for (const n of ['position', 'normal']) { const P = new Float32Array(A.reduce((a, q) => a + q.attributes[n].array.length, 0)); let o = 0; for (const q of A) { P.set(q.attributes[n].array, o); o += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(P, 3)); } return g; };
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
void span;

export function makeBoost(scene, craft) {
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = V3(0, 0, 0), S = V3(1, 1, 1), C = new THREE.Color(), inst = (g, m, n, p, sh) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = !!sh; q.userData.live = 1; p.add(q); return q; };

  // ---------- a flock of nine geese ahead, the pulsing lights, and a box round each bird the cameras have found ----------
  const F = new THREE.Group(); F.visible = false; craft.root.add(F); const N = 9;
  const bodyG = merge([new THREE.SphereGeometry(1, 18, 12).scale(.36, .12, .13), new THREE.CylinderGeometry(.03, .055, .34, 10).rotateZ(-1.35).translate(.44, .045, 0), new THREE.SphereGeometry(.05, 12, 8).scale(1.35, 1, .9).translate(.62, .085, 0), new THREE.ConeGeometry(.02, .08, 8).rotateZ(-Math.PI / 2).translate(.71, .08, 0), new THREE.ConeGeometry(.09, .22, 8).scale(1, 1, .4).rotateX(Math.PI / 2).rotateZ(1.4).translate(-.4, .02, 0)]);
  const wing = new THREE.Shape(); wing.moveTo(.13, 0); wing.quadraticCurveTo(.17, .42, .02, .84); wing.quadraticCurveTo(-.1, .72, -.14, .4); wing.lineTo(-.15, 0); const wingG = new THREE.ExtrudeGeometry(wing, { depth: .014, bevelEnabled: false }).rotateX(Math.PI / 2);   // span runs along +z
  const gooseM = new THREE.MeshStandardMaterial({ color: 0x5a4d40, roughness: .85 }), wingM = new THREE.MeshStandardMaterial({ color: 0x3c342c, roughness: .9, side: THREE.DoubleSide }), geese = inst(bodyG, gooseM, N, F, 1), wings = inst(wingG, wingM, N * 2, F, 1);
  const boxM = new THREE.LineBasicMaterial({ color: 0xffb020, transparent: true, depthTest: false, toneMapped: false, fog: false }), boxG = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, .8, 1.9)), marks = Array.from({ length: N }, () => { const l = new THREE.LineSegments(boxG, boxM); l.renderOrder = 9; l.frustumCulled = false; F.add(l); return l; });
  const home = Array.from({ length: N }, (_, i) => { const s = i % 2 ? -1 : 1, k = Math.ceil(i / 2); return { x: k * 1.25, y: 3.1 + .28 * k + .2 * Math.sin(i * 2.3), z: s * k * 1.35 + .6, s: i ? s : 1, ph: i * 1.7, up: i % 3 ? .35 : -.12 }; });
  const coneG = (() => { const n = 40, L = 15, g = new THREE.CylinderGeometry(1.9, .05, L, n, 12, true).rotateZ(-Math.PI / 2).translate(L / 2, 0, 0), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = (1 - clamp(p.getX(i) / L)) ** 1.8; c.set([k, k, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  const lamps = [1, -1].map(s => { const w = wingAt(2.1), m = glow(0xcfe2ff, 0); m.vertexColors = true; m.side = THREE.DoubleSide; const q = new THREE.Mesh(coneG, m); q.position.set(w.le + .03, w.y + .01, s * 2.1); q.rotation.set(0, -s * .03, .05); q.renderOrder = 6; q.frustumCulled = false; const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10).scale(.5, .4, 4.2), glow(0xffffff, 0)); b.position.copy(q.position); F.add(q, b); return [q, b]; });

  // ---------- homes that light up, one for each day of power in the pack or the tanks ----------
  const H = new THREE.Group(); H.visible = false; scene.add(H); const NH = 60;
  const gab = new THREE.Shape(); gab.moveTo(-.24, 0); gab.lineTo(.24, 0); gab.lineTo(.24, .27); gab.lineTo(0, .46); gab.lineTo(-.24, .27); gab.closePath();
  const wallG = new THREE.ExtrudeGeometry(gab, { depth: .56, bevelEnabled: false }).translate(0, 0, -.28).rotateY(Math.PI / 2), th = Math.atan2(.19, .24), roofG = merge([box(.66, .025, .36, 0, .376, .135, th), box(.66, .025, .36, 0, .376, -.135, -th), box(.07, .16, .07, .16, .45, .1)]);
  const winG = merge([box(.1, .1, .012, -.16, .15, -.243), box(.1, .1, .012, .16, .15, -.243), box(.012, .1, .1, .283, .15, -.09), box(.012, .1, .1, .283, .15, .09), box(.1, .1, .012, -.16, .15, .243), box(.1, .1, .012, .16, .15, .243)]), doorG = box(.085, .17, .014, 0, .085, -.243);
  const wallM = new THREE.MeshStandardMaterial({ color: 0xe9edf2, roughness: .7 }), roofM = new THREE.MeshStandardMaterial({ color: 0x3a424d, roughness: .8 }), doorM = new THREE.MeshStandardMaterial({ color: 0x24508f, roughness: .6 }), winM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const parts = [inst(wallG, wallM, NH, H, 1), inst(roofG, roofM, NH, H, 1), inst(doorG, doorM, NH, H), inst(winG, winM, NH, H)], pools = inst(new THREE.CircleGeometry(.62, 28).rotateX(-Math.PI / 2), glow(0xffffff, .3), NH, H); pools.renderOrder = 3;
  parts[3].setColorAt(0, C); pools.setColorAt(0, C);
  const cols = 10, spot = (i, n) => { const rows = Math.ceil(n / cols), r = Math.floor(i / cols), c = i % cols; return [7.4 - c * .98 - (r % 2) * .3, -5.9 - r * 1.05]; };
  const dots = inst(new THREE.SphereGeometry(.045, 10, 8), glow(0x7dd4ff, 1), 26, H); let path = null, laid = 0;
  const lay = n => { laid = n; for (const q of [...parts, pools]) q.count = n; for (let i = 0; i < n; i++) { const [x, z] = spot(i, n); E.set(0, .12 * Math.sin(i * 5.1), 0); M4.compose(P.set(x, 0, z), Q.setFromEuler(E), S.set(1, 1, 1)); for (const q of parts) q.setMatrixAt(i, M4); M4.compose(P.set(x, .008, z), Q.identity(), S); pools.setMatrixAt(i, M4); } for (const q of [...parts, pools]) q.instanceMatrix.needsUpdate = true; path = new THREE.CatmullRomCurve3([V3(2.35, .5, -3.6), V3(2.5, .06, -4.1), V3(2.9, .05, -4.8), V3(3.0, .05, -5.35), V3(3.0, .05, -5.35 - .9 * (Math.ceil(n / cols) - .2))]); };

  // ---------- the film up close: a flat patch on the left, a grooved one on the right, and the small whirls that live next to the skin ----------
  const T = new THREE.Group(); T.visible = false; T.position.set(-3, 2.1, 17); scene.add(T); const pitch = .2, hgt = .11, half = 6;
  const slabM = new THREE.MeshStandardMaterial({ color: 0x8fa3b5, roughness: .45, metalness: .25 }), filmM = new THREE.MeshStandardMaterial({ color: 0x2fb79a, roughness: .35, metalness: .15 }), rubM = glow(0xff4a2a, .8), eddyM = new THREE.MeshStandardMaterial({ color: 0xffa23a, emissive: 0xff7a1a, emissiveIntensity: .7, roughness: .4, transparent: true, opacity: .92 });
  const add = (g, m) => { const q = new THREE.Mesh(g, m); q.userData.live = 1; q.castShadow = m !== rubM; T.add(q); return q; }; add(new THREE.BoxGeometry(3, .1, pitch * half).translate(0, -.05, -pitch * half / 2 - .12), slabM); add(new THREE.BoxGeometry(3, .1, pitch * half).translate(0, -.05, pitch * half / 2 + .12), filmM);
  const rib = new THREE.Shape(); rib.moveTo(-.034, 0); rib.lineTo(.034, 0); rib.lineTo(.004, hgt); rib.lineTo(-.004, hgt); rib.closePath(); const ribG = new THREE.ExtrudeGeometry(rib, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5).rotateY(Math.PI / 2);
  add(merge(Array.from({ length: half + 1 }, (_, i) => ribG.clone().translate(0, 0, .12 + i * pitch))), filmM);
  const helix = r => { class K extends THREE.Curve { getPoint(u, o = V3(0, 0, 0)) { const a = u * Math.PI * 2 * 7; return o.set(-1.5 + 3 * u, Math.cos(a) * r, Math.sin(a) * r); } } return new THREE.TubeGeometry(new K(), 260, .02, 6); }, eG = helix(.155);
  const eddies = [0, 1, 2].flatMap(i => [-1, 1].map(s => { const q = add(eG, eddyM), z = s * (.12 + pitch * half * (i + .5) / 3); q.position.set(0, (s > 0 ? hgt : 0) + .175, z); q.userData.d = i % 2 ? -1 : 1; return q; }));
  // where the whirls rub: the whole strip under them on the flat patch, only the tips on the film
  for (let i = 0; i < 3; i++) add(new THREE.PlaneGeometry(3, .27).rotateX(-Math.PI / 2).translate(0, .003, -(.12 + pitch * half * (i + .5) / 3)), rubM); for (let i = 0; i <= half; i++) add(new THREE.PlaneGeometry(3, .012).rotateX(-Math.PI / 2).translate(0, hgt + .003, .12 + i * pitch), rubM);

  return {
    SHARK, on: () => F.visible || H.visible || T.visible,
    // a: the running scene's settings, or null. flock: { t seconds, lamp 0 to 1, mark 0 to 1 }, homes: { n, lit, k }, tile: 0 to 1
    step(a, t) {
      const f = a?.flock; F.visible = !!f; if (f) { const go = 5.4;
        home.forEach((h, i) => { const u = f.t, w = Math.max(0, u - go - .12 * i), x = 27 + h.x - 2.9 * u - 1.5 * w, z = h.z + h.s * .95 * w * w, y = h.y + h.up * w * w * .5 + .12 * Math.sin(t * 2 + h.ph), yaw = Math.PI - h.s * Math.min(1.15, w * .7), bank = h.s * Math.min(.8, w * .6), fl = Math.sin(t * 7.5 + h.ph) * .5 + .12; E.set(bank, yaw, 0); Q.setFromEuler(E); M4.compose(P.set(x, y, z), Q, S.set(1, 1, 1)); geese.setMatrixAt(i, M4); const B = M4.clone(); for (const s of [0, 1]) { const W = new THREE.Matrix4().makeRotationX(s ? fl : -fl).setPosition(0, .05, s ? -.07 : .07); if (s) W.multiply(new THREE.Matrix4().makeScale(1, 1, -1)); wings.setMatrixAt(i * 2 + s, W.premultiply(B)); } marks[i].position.set(x, y, z); marks[i].visible = f.mark > .01; });
        geese.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true; const w = clamp((f.t - go - .8) / 1.4); boxM.color.setRGB(1 - .75 * w, .69 + .25 * w, .13 + .4 * w); boxM.opacity = f.mark * (1 - sst(9.4, 11, f.t));
        lamps.forEach(([c, b], i) => { const k = f.lamp * (.5 + .5 * Math.sin(t * Math.PI * 4 + i * Math.PI)) ** 2; c.material.opacity = .3 * k; b.material.opacity = k; b.scale.setScalar(.7 + .5 * k); }); }
      const h = a?.homes; H.visible = !!h && h.k > .01; if (H.visible) { if (h.n !== laid) lay(h.n); for (let i = 0; i < h.n; i++) { const k = clamp(h.lit - i), fk = k > 0 && k < .5 ? .5 + .5 * Math.sin(t * 40) : 1; C.setRGB(.05 + 2.1 * k * fk, .06 + 1.35 * k * fk, .09 + .5 * k * fk); parts[3].setColorAt(i, C); C.setRGB(.9 * k * fk, .55 * k * fk, .2 * k * fk); pools.setColorAt(i, C); } parts[3].instanceColor.needsUpdate = pools.instanceColor.needsUpdate = true; H.position.y = -.6 * (1 - sst(0, 1, h.k)); const on = h.flow > .01; dots.visible = on; if (on) { for (let i = 0; i < 26; i++) { path.getPointAt((i / 26 + t * .16) % 1, P); M4.compose(P, Q.identity(), S.setScalar(h.flow)); dots.setMatrixAt(i, M4); } dots.instanceMatrix.needsUpdate = true; } }
      T.visible = (a?.tile || 0) > .01; if (T.visible) { T.scale.setScalar(.6 + .4 * sst(0, 1, a.tile)); for (const q of eddies) q.rotation.x = q.userData.d * t * 5; rubM.opacity = .55 + .25 * Math.sin(t * 3); }
    }
  };
}
