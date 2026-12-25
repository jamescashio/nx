// The hangar in the Build area: a wide room behind a standard T hangar door, with roof trusses, lights, a painted floor and a tool bench.
// Every wall faces inward only, so whichever side you look from, the near wall drops away and you see in.
import { THREE, ctex, lerp, rng, TAU } from './kit.js';
import { M0, glow } from './stage.js';
import { LE, TE, SP, ZK, Z0 } from './shape.js';
import { word } from '../brand.js';

const XB = -8.6, XF = 5.2, HW = 10.6, EAVE = 4.9, RIDGE = 6.5, XM = (XB + XF) / 2, DW = 12.19 / 2, DH = 3.66;
const FOLD = 4.4;
const roofY = x => lerp(EAVE, RIDGE, 1 - Math.abs(x - XM) / (XF - XM));

// four corners, seen from the side they face, anticlockwise: a wall with texture numbers in metres
function quads(list) {
  const P = [], U = [], N = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [pts, uv] of list) {
    const o = P.length / 3; a.set(...pts[1]).sub(b.set(...pts[0])); n.set(...pts[2]).sub(b); n.copy(a.cross(n)).normalize();
    pts.forEach((p, i) => { P.push(...p); U.push(...uv[i]); N.push(n.x, n.y, n.z); });
    for (let i = 1; i < pts.length - 1; i++) I.push(o, o + i, o + i + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// many small shapes, each with its own colour, joined into one
function Heap() {
  const P = [], N = [], C = [], I = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3();
  const put = (g, col, pos, rot = [0, 0, 0], scl = [1, 1, 1]) => {
    const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal; m.compose(new THREE.Vector3(...pos), q.setFromEuler(e.set(...rot)), new THREE.Vector3(...scl)); nm.getNormalMatrix(m); c.set(col);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(o + i);
  };
  const cube = new THREE.BoxGeometry(1, 1, 1), rod = new THREE.CylinderGeometry(1, 1, 1, 14), cone = new THREE.CylinderGeometry(.18, 1, 1, 16);
  return {
    put, box: (col, x, y, z, w, h, d, rot) => put(cube, col, [x, y, z], rot, [w, h, d]), rod: (col, x, y, z, r, h, rot) => put(rod, col, [x, y, z], rot, [r, h, r]), cone: (col, x, y, z, r, h) => put(cone, col, [x, y, z], undefined, [r, h, r]),
    mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return new THREE.Mesh(g, mat); }
  };
}

const wallTex = bump => ctex(512, 1024, (c, w, h) => {
  // four metres wide, floor at the bottom, roof line at the top
  const y = m => h - m / RIDGE * h; c.fillStyle = bump ? '#808080' : '#d9dce0'; c.fillRect(0, 0, w, h);
  if (!bump) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,48,60,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  for (let i = 0; i < 20; i++) { const x = i * w / 20, g = c.createLinearGradient(x, 0, x + w / 20, 0); for (const [s, a, d] of bump ? [[0, '#404040'], [.12, '#b8b8b8'], [.5, '#b8b8b8'], [.62, '#404040'], [1, '#404040']] : [[0, 'rgba(60,70,85,.26)'], [.12, 'rgba(255,255,255,.2)'], [.5, 'rgba(255,255,255,.08)'], [.62, 'rgba(60,70,85,.24)'], [.7, 'rgba(60,70,85,.1)'], [1, 'rgba(60,70,85,.1)']]) g.addColorStop(s, a, d); c.fillStyle = g; c.fillRect(x, 0, w / 20 + 1, h); }
  // a smooth painted board up to waist height, with a trim line on top
  c.fillStyle = bump ? '#a0a0a0' : '#49535f'; c.fillRect(0, y(1.15), w, h); if (!bump) { c.fillStyle = '#c79a4a'; c.fillRect(0, y(1.2), w, 6); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y(.12), w, h); }
  c.fillStyle = bump ? '#303030' : 'rgba(10,14,20,.5)'; for (let i = 0; i < 4; i++) c.fillRect(i * w / 4, y(1.15), 2, h); for (const m of [2.6, 4.2]) c.fillRect(0, y(m), w, 2);
}, { linear: bump, flipY: true, repeat: [1, 1] });

const floorTex = () => ctex(2048, 1344, (c, w, h) => {
  // read from the door: left on the canvas is the right wing, the bottom is the door
  const K = w / (2 * HW), X = z => (HW - z) * K, Y = x => (x - XB) * K, r = rng(7); c.fillStyle = '#aeb3b9'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, s = 40 + r() * 170, g = c.createRadialGradient(x, y, 0, x, y, s), a = r() > .5 ? '255,255,255' : '70,78,90'; g.addColorStop(0, `rgba(${a},.055)`); g.addColorStop(1, `rgba(${a},0)`); c.fillStyle = g; c.fillRect(x - s, y - s, 2 * s, 2 * s); }
  c.strokeStyle = 'rgba(52,60,70,.55)'; c.lineWidth = 2.5; for (let z = -7.05; z < HW; z += 3.525) { c.beginPath(); c.moveTo(X(z), 0); c.lineTo(X(z), h); c.stroke(); } for (let x = XB + 3.45; x < XF - .5; x += 3.45) { c.beginPath(); c.moveTo(0, Y(x)); c.lineTo(w, Y(x)); c.stroke(); }
  const line = (p, col, lw, dash = []) => { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash); c.beginPath(); p.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](X(z), Y(x))); c.stroke(); c.setLineDash([]); };
  const Yl = '#e2a81f', Wh = '#f4f6f8', Bl = '#2f6fd8', T = (s, x, z, px, col, al = 'center') => { c.font = `700 ${px}px Figtree,Arial,sans-serif`; c.textAlign = al; c.fillStyle = col; c.fillText(s, X(z), Y(x)); };
  // where the aircraft stands: wings open in blue dashes, wings folded in a yellow box
  const Q = [0, ZK, Z0, SP], open = [...Q.map(z => [LE(z) + .18, z]), ...[...Q].reverse().map(z => [TE(z) - .18, z])], o2 = [...open, ...[...Q].map(z => [TE(z) - .18, -z]), ...[...Q].reverse().map(z => [LE(z) + .18, -z])]; line([...o2, o2[0]], Bl, 7, [34, 20]);
  const f0 = -4.65, f1 = 3.75; line([[f0, -FOLD], [f0, FOLD], [f1, FOLD], [f1, -FOLD], [f0, -FOLD], [f0, 0]], Yl, 10);
  line([[XF, 0], [2.3, 0]], Yl, 12); line([[2.3, -.45], [2.3, .45]], Yl, 12);
  T('WINGS FOLDED 29 FT (8.8 M)', f1 + .42, 2.35, 34, '#8a5f00'); T('WINGS OPEN 58 FT (17.8 M)', -4.85, 0, 34, '#1f53ad');
  // walkways down both sides and a striped line at the door
  for (const s of [-1, 1]) { line([[XB + 1.55, s * 9.35], [XF - .55, s * 9.35]], Wh, 9); }
  line([[XB + 1.55, -9.35], [XB + 1.55, 9.35]], Wh, 9);
  c.save(); c.beginPath(); c.rect(X(DW), Y(XF - .34), 2 * DW * K, .3 * K); c.clip(); c.fillStyle = Yl; c.fillRect(0, 0, w, h); c.fillStyle = '#20242a'; for (let x = -100; x < w + 100; x += 52) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 26, h); c.lineTo(x + 66, h - 40); c.lineTo(x + 40, h - 40); c.fill(); } c.restore();
}, { aniso: 16 });

const apronTex = () => ctex(1024, 512, (c, w, h) => {
  c.clearRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(226,168,31,1)'); g.addColorStop(1, 'rgba(226,168,31,0)'); c.fillStyle = g; c.fillRect(w / 2 - 6, 0, 12, h);
  c.font = '700 26px Figtree,Arial,sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(96,106,120,.95)'; c.fillText('STANDARD DOOR 40 FT (12.2 M)', w * .26, 44);
});

const pegTex = () => ctex(1024, 288, (c, w, h) => {
  c.fillStyle = '#2b323c'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2027'; for (let y = 10; y < h; y += 16) for (let x = 10; x < w; x += 16) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
  const St = '#c6ced8', D = '#8d98a6', cols = ['#e0483c', '#e2a81f', '#2f6fd8', '#2a2f36'];
  // spanners, small to large
  for (let i = 0; i < 9; i++) { const x = 46 + i * 34, l = 80 + i * 14; c.save(); c.translate(x, 24); c.fillStyle = St; c.fillRect(-4, 14, 8, l); for (const y of [12, l + 14]) { c.beginPath(); c.arc(0, y, 11 + i * .5, 0, TAU); c.fill(); } c.fillStyle = '#2b323c'; c.beginPath(); c.arc(0, l + 14, 5 + i * .3, 0, TAU); c.fill(); c.fillRect(-4, 0, 8, 12); c.restore(); }
  // screwdrivers
  for (let i = 0; i < 8; i++) { const x = 380 + i * 28, l = 60 + (i % 4) * 16; c.fillStyle = cols[i % 3]; c.beginPath(); c.roundRect(x - 7, 26, 14, 52, 6); c.fill(); c.fillStyle = St; c.fillRect(x - 2.5, 78, 5, l); }
  // two hammers, a saw, a square and a level
  for (const x of [650, 716]) { c.fillStyle = '#9b6a3a'; c.fillRect(x - 5, 60, 10, 160); c.fillStyle = D; c.beginPath(); c.roundRect(x - 26, 34, 52, 26, 5); c.fill(); }
  c.fillStyle = St; c.beginPath(); c.moveTo(770, 60); c.lineTo(960, 40); c.lineTo(960, 96); c.lineTo(770, 78); c.fill(); c.fillStyle = '#9b6a3a'; c.beginPath(); c.roundRect(950, 30, 44, 76, 12); c.fill();
  c.fillStyle = St; c.fillRect(780, 130, 14, 120); c.fillRect(780, 236, 90, 14); c.fillStyle = cols[1]; c.beginPath(); c.roundRect(896, 150, 100, 26, 4); c.fill(); c.fillStyle = '#b6f07a'; c.fillRect(934, 156, 24, 13);
  for (let i = 0; i < 3; i++) { c.fillStyle = cols[i]; c.beginPath(); c.arc(916 + i * 34, 226, 14, 0, TAU); c.fill(); c.fillStyle = '#2b323c'; c.beginPath(); c.arc(916 + i * 34, 226, 6, 0, TAU); c.fill(); }
}, { flipY: true });

export function makeHangar(H) {
  const g = new THREE.Group(), roof = new THREE.Group(), add = (m, p = g) => { p.add(m); return m; }; g.add(roof);
  const wallM = M0(0xffffff, { map: wallTex(false), bumpMap: wallTex(true), bumpScale: 2.2, roughness: .72, metalness: .05 }), S = 4, V = y => y / RIDGE;
  const W = (p, q, y0, y1, f = null) => { // a wall from floor point p to q, seen with p on the left
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) / S; return [[[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], ...(f || []), [p[0], y1, p[1]]], [[0, V(y0)], [L, V(y0)], [L, V(y1)], ...(f ? [[L / 2, V(f[0][1])]] : []), [0, V(y1)]]];
  };
  add(new THREE.Mesh(quads([
    W([XB, HW], [XB, -HW], 0, EAVE), W([XF, HW], [XB, HW], 0, EAVE, [[XM, RIDGE, HW]]), W([XB, -HW], [XF, -HW], 0, EAVE, [[XM, RIDGE, -HW]]),
    W([XF, -HW], [XF, -DW], 0, EAVE), W([XF, DW], [XF, HW], 0, EAVE), W([XF, -DW], [XF, DW], DH, EAVE)
  ]), wallM)).receiveShadow = true;
  // roof, seen from below only
  const roofM = M0(0xe9ecef, { roughness: .85, bumpMap: ctex(256, 8, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#404040'); q.addColorStop(.2, '#c0c0c0'); q.addColorStop(.7, '#c0c0c0'); q.addColorStop(.9, '#404040'); c.fillStyle = q; c.fillRect(0, 0, w, h); }, { linear: true, repeat: [1, 1] }), bumpScale: 3 });
  const n = 2 * HW / .55; add(new THREE.Mesh(quads([[[[XB, EAVE, HW], [XB, EAVE, -HW], [XM, RIDGE, -HW], [XM, RIDGE, HW]], [[0, 0], [n, 0], [n, 1], [0, 1]]], [[[XF, EAVE, -HW], [XF, EAVE, HW], [XM, RIDGE, HW], [XM, RIDGE, -HW]], [[0, 0], [n, 0], [n, 1], [0, 1]]]]), roofM), roof);

  // steel: columns stay, everything above the eaves goes when you look from above
  const o3 = new THREE.Object3D(), steel = M0(0x59636f, { roughness: .5, metalness: .55 }), bars = (L, p) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), steel, L.length); L.forEach(([a, b, w, d], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B); o3.position.copy(A).add(B).multiplyScalar(.5); o3.up.set(0, 0, 1); if (Math.abs(b[2] - a[2]) > .9 * l) o3.up.set(0, 1, 0); o3.lookAt(B); o3.scale.set(w, d, l); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); im.frustumCulled = false; return add(im, p); };
  const col = [], front = [], top = [], ZT = [-10.4, -6.95, -3.5, 0, 3.5, 6.95, 10.4], ch = 4.72;
  for (const z of ZT) {
    // each column is an I: two flanges and a web
    for (const [x, on, L] of [[XB + .13, 1, col], [XF - .13, Math.abs(z) > DW, front]]) if (on) L.push([[x - .1, 0, z], [x - .1, EAVE, z], .2, .022], [[x + .1, 0, z], [x + .1, EAVE, z], .2, .022], [[x - .09, 0, z], [x + .09, EAVE, z], .014, .02]);
    top.push([[XB + .1, EAVE - .08, z], [XM, RIDGE - .1, z], .12, .12], [[XF - .1, EAVE - .08, z], [XM, RIDGE - .1, z], .12, .12], [[XB + .1, ch, z], [XF - .1, ch, z], .1, .1]);
    const N = 8; for (let i = 1; i < N; i++) { const a = lerp(XB, XF, i / N), b = lerp(XB, XF, (i + (i < N / 2 ? 1 : -1)) / N); top.push([[a, ch, z], [a, roofY(a) - .12, z], .05, .05]); if (i !== N / 2) top.push([[a, ch, z], [b, roofY(b) - .12, z], .045, .045]); }
  }
  for (const x of [-7.3, -5.4, -3.5, .1, 2, 3.9]) top.push([[x, roofY(x) - .05, -HW], [x, roofY(x) - .05, HW], .07, .1]);
  bars(col, g); bars(top, roof); const frontB = bars(front, g);

  // long lights in two rows, and the glow each one leaves
  const lampM = glow(3.2, 3.15, 3), lp = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lampM, 10), hs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M0(0xdfe3e8, { roughness: .5 }), 10);
  for (let i = 0; i < 10; i++) { const x = i < 5 ? -5 : 1.6, z = (i % 5 - 2) * 3.5 + 0; o3.rotation.set(0, 0, 0); o3.position.set(x, ch - .17, z); o3.scale.set(.2, .035, 2.3); o3.updateMatrix(); lp.setMatrixAt(i, o3.matrix); o3.position.y += .055; o3.scale.set(.3, .08, 2.45); o3.updateMatrix(); hs.setMatrixAt(i, o3.matrix); } lp.frustumCulled = hs.frustumCulled = false; add(lp, roof); add(hs, roof);

  // floor: the studio's mirror finish, turned down, over painted concrete
  const rk = { value: 0 }, floorM = M0(0xffffff, { map: floorTex(), roughness: .6, metalness: 0 }); floorM.onBeforeCompile = o => { H.floorM.onBeforeCompile(o); o.uniforms.uRg = { value: 0 }; o.uniforms.uRk = rk; }; floorM.customProgramCacheKey = () => 'hangarfloor';
  const flo = add(new THREE.Mesh(quads([[[[XF, .008, HW], [XF, .008, -HW], [XB, .008, -HW], [XB, .008, HW]], [[0, 1], [1, 1], [1, 0], [0, 0]]]]), floorM), H.show); flo.receiveShadow = true; flo.visible = false; // lives with the studio floor, so the mirror picture is taken without it
  const apM = new THREE.MeshBasicMaterial({ map: apronTex(), transparent: true, depthWrite: false }); add(new THREE.Mesh(quads([[[[XF + 6, .012, 6], [XF + 6, .012, -6], [XF + .05, .012, -6], [XF + .05, .012, 6]], [[0, 1], [1, 1], [1, 0], [0, 0]]]]), apM)).renderOrder = 2;

  // a band of windows high on the back wall, and the name on a plate under it
  const winM = new THREE.MeshBasicMaterial({ map: ctex(1024, 64, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#dfe9f4'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#3c4652'; for (let i = 0; i <= 24; i++) c.fillRect(i * (w - 3) / 24, 0, i % 4 ? 3 : 7, h); c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4); }, { flipY: true }) });
  add(new THREE.Mesh(quads([[[[XB + .03, 3.62, 10], [XB + .03, 3.62, -10], [XB + .03, 4.5, -10], [XB + .03, 4.5, 10]], [[0, 0], [1, 0], [1, 1], [0, 1]]]]), winM));
  const signM = M0(0xffffff, { roughness: .45, metalness: .1, map: ctex(1024, 224, (c, w, h) => { c.fillStyle = '#101720'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c79a4a'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24); word(c, 60, 62, 520); c.fillStyle = '#c79a4a'; c.fillRect(626, 50, 4, h - 100); c.fillStyle = '#e8ecf2'; c.font = '700 104px Figtree,Arial,sans-serif'; c.textAlign = 'center'; c.fillText('TYTO', 810, 148); }, { flipY: true }) }); signM.emissive = new THREE.Color(0xffffff); signM.emissiveMap = signM.map; signM.emissiveIntensity = .12;
  add(new THREE.Mesh(quads([[[[XB + .325, 2.52, 2.2], [XB + .325, 2.52, -2.2], [XB + .325, 3.48, -2.2], [XB + .325, 3.48, 2.2]], [[0, 0], [1, 0], [1, 1], [0, 1]]]]), signM));

  // things: a tool bench, a red tool chest, shelves, a charger, a small tug and the bits that lie about in any hangar
  const h = Heap(), bx = XB + .62, BZ = 5.22, ST = '#5d6773', DK = '#262c34', WD = '#b07c48';
  h.box(WD, bx, .93, BZ, .74, .06, 3.24); h.box('#8e6238', bx + .365, .93, BZ, .014, .062, 3.24); for (const z of [-1.55, -.5, .55, 1.55]) for (const x of [-.32, .32]) h.box(ST, bx + x, .45, BZ + z, .06, .9, .06); h.box(ST, bx, .22, BZ, .7, .03, 3.16); h.box(ST, bx, .86, BZ, .66, .07, 3.16);
  for (let i = 0; i < 4; i++) { h.box(i % 2 ? '#39434f' : '#414c59', bx + .3, .36 + i * .13, BZ - 1.03, .06, .118, .98); h.box('#aab4c0', bx + .345, .385 + i * .13, BZ - 1.03, .02, .016, .42); }
  h.box(DK, bx - .02, .36, BZ + .1, .5, .26, .4); h.box('#2f6fd8', bx, .38, BZ + .82, .46, .3, .46); h.box('#e2a81f', bx - .05, .31, BZ + 1.3, .4, .16, .34);
  // the vise, a box of parts, a drill, a mug and a laptop
  h.box('#2f5f9e', bx + .2, 1.0, BZ + 1.25, .3, .08, .16); h.box('#2f5f9e', bx + .13, 1.09, BZ + 1.25, .1, .13, .18); h.box('#2f5f9e', bx + .33, 1.09, BZ + 1.25, .07, .13, .18); h.rod('#c8d0da', bx + .43, 1.07, BZ + 1.25, .014, .2, [0, 0, Math.PI / 2]); h.rod('#c8d0da', bx + .5, 1.07, BZ + 1.25, .009, .22, [Math.PI / 2, 0, 0]);
  h.box('#c9ced5', bx - .05, .967, BZ - .55, .25, .014, .36); h.box('#1b2027', bx - .19, 1.08, BZ - .55, .012, .23, .36, [0, 0, .22]); h.rod('#e8ecf2', bx + .16, 1.01, BZ - .95, .042, .1); h.box('#e2a81f', bx + .12, 1.0, BZ + .55, .1, .07, .2); h.box(DK, bx + .12, 1.02, BZ + .7, .06, .16, .05); h.box('#e0483c', bx, 1.02, BZ - 1.25, .28, .12, .46);
  // shelf over the pegboard with a light under it and a row of bins
  h.box(ST, XB + .42, 2.36, BZ, .36, .03, 3.24); for (let i = 0; i < 8; i++) h.box(['#2f6fd8', '#e0483c', '#e2a81f', '#4b5663'][(i * 3) % 4], XB + .43, 2.47, BZ - 1.38 + i * .394, .28, .19, .34);
  // red tool chest on wheels
  h.box('#c3202c', XB + .5, .62, 7.95, .56, .92, .96); for (let i = 0; i < 6; i++) { h.box('#d8313d', XB + .785, .26 + i * .145, 7.95, .012, .125, .88); h.box('#dfe4ea', XB + .8, .3 + i * .145, 7.95, .018, .016, .7); } h.box(DK, XB + .5, 1.09, 7.95, .58, .03, .98); for (const z of [-.38, .38]) for (const x of [.28, .72]) h.rod(DK, XB + x, .08, 7.95 + z, .08, .05, [Math.PI / 2, 0, 0]);
  // stool
  h.box(DK, XB + .2, 1.66, BZ, .08, .95, 3.28); h.rod('#c3202c', XB + 1.45, .68, 5.5, .19, .07); h.rod('#aab4c0', XB + 1.45, .36, 5.5, .025, .6); for (let i = 0; i < 5; i++) h.box(DK, XB + 1.45 + .12 * Math.cos(i * TAU / 5), .05, 5.5 + .12 * Math.sin(i * TAU / 5), .26, .03, .04, [0, -i * TAU / 5, 0]);
  // shelves on the other side
  for (const z of [-3.72, -5.22, -6.72]) for (const x of [.3, .92]) h.box('#2f6fd8', XB + x, 1.1, z, .06, 2.2, .06); for (const y of [.18, .84, 1.5, 2.16]) h.box('#e07a2a', XB + .61, y, -5.22, .66, .06, 3.06);
  { const r = rng(4), cl = ['#b98f5e', '#a87f50', '#3b4551', '#c5a072', '#2f6fd8', '#8f99a5']; for (const y of [.21, .87, 1.53, 2.19]) for (let z = -6.62; z < -3.95;) { const w = .3 + r() * .42, t = .22 + r() * .26; if (z + w > -3.78) break; if (r() > .16 && Math.abs(z + w / 2 + 5.22) > .14 + w / 2 - .1) h.box(cl[r() * 6 | 0], XB + .6, y + t / 2, z + w / 2, .5, t, w * .9); z += w + .06; } }
  h.put(new THREE.TorusGeometry(.17, .075, 8, 24), '#1c2026', [XB + .6, 2.45, -4.3], [0, Math.PI / 2, 0]);
  // wall charger, with its cable hung up
  h.box('#e8ecf2', XB + .2, 1.35, -2.75, .24, .74, .46); h.box('#10161e', XB + .325, 1.52, -2.75, .01, .2, .34); h.box(DK, XB + .33, 1.12, -2.75, .06, .1, .1); h.put(new THREE.TorusGeometry(.2, .022, 8, 28), '#15191f', [XB + .37, .92, -2.75], [0, Math.PI / 2, 0]); h.put(new THREE.TorusGeometry(.17, .022, 8, 28), '#15191f', [XB + .4, .9, -2.72], [0, Math.PI / 2 + .1, 0]);
  // small door out of the back, fire extinguishers, cones, chocks at the main wheels
  h.box('#39434f', XB + .05, 1.07, -9.2, .06, 2.14, 1.06); h.box('#7f8a97', XB + .07, 1.04, -9.2, .06, 2.04, .92); h.box('#dfe4ea', XB + .13, 1.0, -8.85, .05, .03, .14);
  for (const [x, z, ry] of [[XB + .18, 9.3, 0], [XF - .32, -7.6, Math.PI]]) { h.rod('#d3202c', x, 1.0, z, .085, .46); h.rod(DK, x, 1.27, z, .03, .09); h.box(DK, x + .04 * Math.cos(ry), 1.32, z, .14, .02, .03); h.box('#ffffff', x + .08 * Math.cos(ry), 1.02, z, .012, .14, .1); }
  for (const z of [-DW - .55, DW + .55]) { h.box('#e8641e', XF - .6, .02, z, .36, .035, .36); h.cone('#f0701f', XF - .6, .32, z, .13, .58); h.cone('#f6f8fa', XF - .6, .34, z, .108, .13); }
  { const s = new THREE.Shape(); s.moveTo(-.09, 0); s.lineTo(.09, 0); s.lineTo(-.03, .13); s.lineTo(-.09, .13); const wg = new THREE.ExtrudeGeometry(s, { depth: .26, bevelEnabled: false }); wg.translate(0, 0, -.13); for (const z of [-1.3, 1.3]) { h.put(wg, '#e2a81f', [-.68 - .315, .01, z]); h.put(wg, '#e2a81f', [-.68 + .315, .01, z], [0, Math.PI, 0]); } }
  // a low electric tug by the wall, and steps
  { const x = -1.2, z = 9.95; h.box('#e2a81f', x, .33, z, 1.5, .26, .82); h.box(DK, x, .16, z, 1.56, .1, .86); h.box('#39434f', x - .35, .52, z, .5, .14, .7); h.box(DK, x - .56, .78, z, .08, .42, .66); h.rod(DK, x + .25, .66, z, .02, .5, [0, 0, .35]); h.put(new THREE.TorusGeometry(.14, .016, 6, 20), DK, [x + .17, .9, z], [Math.PI / 2 - .3, 0, .35]); for (const a of [-.52, .52]) for (const b of [-.4, .4]) h.rod('#15191f', x + a, .17, z + b, .17, .13, [Math.PI / 2, 0, 0]); }
  { const x = 2.4, z = -9.9; for (let i = 0; i < 4; i++) h.box('#c8d0da', x + i * .24, .24 + i * .24, z, .28, .03, .62); for (const s of [-.32, .32]) { h.box('#aab4c0', x + .32, .52, z + s, 1.3, .05, .03, [0, 0, .785]); h.box('#aab4c0', x + .82, .5, z + s, .04, 1.0, .04); } }
  h.box('#101720', XB + .285, 3, 0, .07, .96, 4.4); const things = add(h.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .12 }))); things.castShadow = things.receiveShadow = true;
  add(new THREE.Mesh(quads([[[[XB + .25, 1.2, BZ + 1.62], [XB + .25, 1.2, BZ - 1.62], [XB + .25, 2.11, BZ - 1.62], [XB + .25, 2.11, BZ + 1.62]], [[0, 0], [1, 0], [1, 1], [0, 1]]]]), M0(0xffffff, { map: pegTex(), roughness: .6 })));

  // small lights: under the shelf, on the charger, over the way out
  const l = Heap(); l.box('#fff2d8', XB + .5, 2.335, BZ, .05, .012, 3.0); l.box('#37e08a', XB + .333, 1.52, -2.75, .006, .03, .26); l.box('#37e08a', XB + .09, 2.32, -9.2, .05, .17, .46);
  const litM = new THREE.MeshBasicMaterial({ vertexColors: true }); add(l.mesh(litM));

  // the bifold door, folded up over the opening
  const leafM = M0(0xc9ced5, { roughness: .6, metalness: .25, side: 2, bumpMap: roofM.bumpMap, bumpScale: 3 }), up = (a, b) => [[[a[0], a[1], DW + .1], [a[0], a[1], -DW - .1], [b[0], b[1], -DW - .1], [b[0], b[1], DW + .1]], [[0, 0], [24, 0], [24, 1], [0, 1]]];
  const fold = add(new THREE.Group()), leaf = add(new THREE.Mesh(quads([up([5.36, 4.36], [6.98, 4.02]), up([5.36, 3.79], [6.98, 3.98])]), leafM), fold); leaf.castShadow = false; const rim = []; for (const [a, b] of [[[5.36, 4.36], [6.98, 4.02]], [[5.36, 3.79], [6.98, 3.98]]]) for (const z of [-DW - .1, -DW / 2, 0, DW / 2, DW + .1]) rim.push([[a[0], a[1], z], [b[0], b[1], z], .06, .05]); rim.push([[6.98, 4, -DW - .1], [6.98, 4, DW + .1], .09, .1], [[5.36, 4.36, -DW - .1], [5.36, 4.36, DW + .1], .06, .06]); bars(rim, fold);

  const c0 = new THREE.Color();
  // n: 0 in the light theme, 1 in the dark one. p: where the camera is
  return { g, flo, set(n, p) {
    const y = p.y; roof.visible = y < 5.6; frontB.visible = p.x < XF || p.x > 17; fold.visible = y < 9; rk.value = H.mir.u.uRk.value * .62;
    wallM.color.set(0xffffff).lerp(c0.set(0x77808c), n); roofM.color.set(0xf2f4f6).lerp(c0.set(0x59626d), n); floorM.color.set(0xffffff).lerp(c0.set(0x565e69), n); winM.color.setRGB(1.15, 1.17, 1.2).lerp(c0.setRGB(.03, .055, .11), n); lampM.color.setRGB(1.5, 1.5, 1.48).lerp(c0.setRGB(3.4, 3.3, 3.1), n); apM.opacity = lerp(.95, .7, n);
    litM.color.setScalar(lerp(1, 1.7, n));
  } };
}
