// Aero-X3 lab, built on the NX Cashio Flight Studio modeling kit (lofted hulls, airfoil wings, ducts, scimitar props, gear, liveries)
import * as THREE from '../talos/three.module.min.js';
export { THREE };
export const TAU = Math.PI * 2, D2R = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function ctex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8; t.flipY = !!o.flipY;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  return t;
}

export const LIVERY = {
  fleet: { n: 'Fleet', base: '#f3f6fb', a: '#1b5fd9', b: '#e0263f', dark: '#0c2348', trim: '#8fa6c4' },
  gold: { n: 'cAshIo', base: '#f5f2ea', a: '#0d1b3a', b: '#d9a441', dark: '#0a1226', trim: '#b89b62' },
  rescue: { n: 'Rescue', base: '#f6f5f1', a: '#d6282c', b: '#f2b21b', dark: '#3b1012', trim: '#c7a3a3' },
  graphite: { n: 'Graphite', base: '#444d5c', a: '#58c8ff', b: '#ff5a6e', dark: '#161b23', trim: '#7b8899' }
};

// Fuselage skin. u runs nose to tail, v runs around: 0 top, .25 starboard, .5 keel, .75 port. bump = seam height map.
function paintBody(c, W, H, p, reg, bump) {
  const h = H / 2, r = rng(7), US = [.07, .13, .2, .29, .38, .47, .56, .65, .74, .82, .9, .95], VS = [.2, .46, .78];
  c.fillStyle = bump ? '#808080' : p.base; c.fillRect(0, 0, W, H);
  if (!bump) { const us = [.018, ...US, 1], vs = [0, ...VS, 1]; for (const side of [0, 1]) for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const q = r(); c.fillStyle = q < .5 ? `rgba(0,14,40,${(.5 - q) * .1})` : `rgba(255,255,255,${(q - .5) * .14})`; c.fillRect(us[i] * W, side ? H - vs[j + 1] * h : vs[j] * h, (us[i + 1] - us[i]) * W, (vs[j + 1] - vs[j]) * h); } }
  for (const side of [0, 1]) {
    c.save(); if (side) { c.translate(0, H); c.scale(1, -1); }
    const rp = rng(23);
    if (!bump) {
      c.fillStyle = p.dark; c.beginPath(); c.moveTo(0, h * .86); c.bezierCurveTo(W * .3, h * .8, W * .7, h * .83, W, h * .66); c.lineTo(W, h + 2); c.lineTo(0, h + 2); c.fill();
      const band = (y0, th, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(W * .03, h * y0); c.bezierCurveTo(W * .3, h * (y0 - .06), W * .62, h * (y0 - .03), W, h * (y0 - .34)); c.lineTo(W, h * (y0 - .34) + th * 3.2); c.bezierCurveTo(W * .62, h * (y0 - .03) + th, W * .3, h * (y0 - .06) + th, W * .03, h * y0 + th); c.fill(); };
      band(.62, 30, p.a); band(.70, 10, p.b); band(.735, 3, p.trim);
      for (let i = 0; i < 30; i++) { const x = W * (.04 + r() * .93), y = h * (.08 + r() * .6), L = 50 + r() * 90, g = c.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, 'rgba(30,40,60,.09)'); g.addColorStop(1, 'rgba(30,40,60,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + r() * 6, L); }
    }
    c.fillStyle = bump ? '#303030' : 'rgba(22,42,74,.46)';
    for (const u of US) c.fillRect(W * u, 0, bump ? 3 : 1.8, h); for (const v of VS) c.fillRect(0, h * v, W, bump ? 3 : 1.6);
    c.fillStyle = bump ? '#b4b4b4' : 'rgba(22,42,74,.4)';
    for (const u of US) for (let y = 6; y < h; y += 14) c.fillRect(W * u + 5, y, 1.8, 1.8); for (const v of VS) for (let x = 8; x < W; x += 18) c.fillRect(x, h * v + 4, 1.8, 1.8);
    c.strokeStyle = bump ? '#383838' : 'rgba(30,52,88,.6)'; c.lineWidth = bump ? 3 : 1.7;
    for (let i = 0; i < 12; i++) { const x = W * (.09 + rp() * .82), y = h * (.08 + rp() * .44), w = 34 + rp() * 54, hh = 22 + rp() * 28; c.beginPath(); c.roundRect(x, y, w, hh, 6); c.stroke(); if (!bump) { c.fillStyle = 'rgba(30,52,88,.5)'; c.fillRect(x + 5, y + 5, 2.5, 2.5); c.fillRect(x + w - 8, y + hh - 8, 2.5, 2.5); c.fillRect(x + w - 8, y + 5, 2.5, 2.5); c.fillRect(x + 5, y + hh - 8, 2.5, 2.5); } }
    c.lineWidth = bump ? 4 : 2.6; c.strokeStyle = bump ? '#262626' : 'rgba(16,34,66,.8)'; c.beginPath(); c.roundRect(W * .222, h * .2, W * .032, h * .5, 12); c.stroke();
    if (!bump) {
      c.fillStyle = p.b; c.fillRect(W * .225, h * .44, 16, 5);
      const txt = (s, u, f, font, col) => { c.save(); c.translate(W * u, h * f); c.scale(side ? 1 : -1, 1); c.fillStyle = col; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); };
      txt(reg, .8, .3, '700 56px Inter,Arial,sans-serif', p.dark); txt('NX CASHIO', .34, .3, '800 42px Inter,Arial,sans-serif', p.a); txt('cAshIo AI AERONAUTICS LABORATORY', .34, .385, '600 13px Inter,Arial,sans-serif', p.dark);
      txt('RESCUE', .245, .15, '700 12px Inter,Arial,sans-serif', p.b); txt('LIFT HERE', .52, .56, '600 10px Inter,Arial,sans-serif', 'rgba(20,40,70,.75)'); txt('NO STEP', .68, .14, '600 10px Inter,Arial,sans-serif', 'rgba(20,40,70,.75)'); txt('EXPERIMENTAL', .245, .75, '700 13px Inter,Arial,sans-serif', p.dark);
      c.save(); c.translate(W * .6, h * .3); c.fillStyle = p.a; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.fillStyle = p.base; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill(); c.fillStyle = p.b; c.beginPath(); c.moveTo(-9, 8); c.lineTo(0, -11); c.lineTo(9, 8); c.lineTo(0, 3); c.closePath(); c.fill(); c.restore();
    }
    c.restore();
  }
  if (!bump) { c.fillStyle = p.dark; c.fillRect(0, 0, W * .018, H); c.fillStyle = p.b; c.fillRect(W * .018, 0, 5, H); }
}
export const bodyTex = (p, reg) => ctex(2048, 1024, (c, W, H) => paintBody(c, W, H, p, reg, false));
export const bodyBump = () => ctex(1024, 512, (c, W, H) => { c.scale(.5, .5); paintBody(c, W * 2, H * 2, LIVERY.fleet, '', true); }, { linear: true });
// Wing skin. u runs leading edge to trailing edge, v runs root to tip.
function paintWing(c, W, H, p, bump) {
  const r = rng(31);
  c.fillStyle = bump ? '#808080' : p.base; c.fillRect(0, 0, W, H);
  if (!bump) {
    const us = [0, .16, .6, .74, 1]; for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { const q = r(); c.fillStyle = q < .5 ? `rgba(0,14,40,${(.5 - q) * .1})` : `rgba(255,255,255,${(q - .5) * .14})`; c.fillRect(us[j] * W, H * i / 16, (us[j + 1] - us[j]) * W, H / 16); }
    c.fillStyle = p.trim; c.globalAlpha = .65; c.fillRect(0, 0, W * .03, H); c.globalAlpha = 1;
    c.fillStyle = p.a; c.fillRect(0, H * .895, W, H * .05); c.fillStyle = p.b; c.fillRect(0, H * .95, W, H * .022); c.fillStyle = p.dark; c.fillRect(0, H * .985, W, H * .015);
    c.fillStyle = p.a; c.beginPath(); c.moveTo(W * .06, 0); c.lineTo(W * .5, 0); c.lineTo(W * .16, H * .06); c.lineTo(W * .06, H * .06); c.fill();
    c.fillStyle = 'rgba(14,18,26,.55)'; c.fillRect(W * .2, H * .01, W * .1, H * .2);
    for (let i = 0; i < 22; i++) { const y = H * r(), x = W * (.6 + r() * .3), L = 40 + r() * 80, g = c.createLinearGradient(x, 0, x + L, 0); g.addColorStop(0, 'rgba(30,40,60,.1)'); g.addColorStop(1, 'rgba(30,40,60,0)'); c.fillStyle = g; c.fillRect(x, y, L, 2 + r() * 5); }
    c.save(); c.translate(W * .42, H * .62); c.rotate(Math.PI / 2); c.fillStyle = p.dark; c.font = '700 44px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NX', 0, 0); c.restore();
    c.fillStyle = 'rgba(20,40,70,.75)'; c.font = '600 11px Inter,Arial,sans-serif'; for (const y of [.2, .47, .7]) { c.save(); c.translate(W * .68, H * y); c.rotate(Math.PI / 2); c.fillText('NO STEP', 0, 0); c.restore(); }
  }
  c.fillStyle = bump ? '#303030' : 'rgba(22,42,74,.42)';
  for (let i = 1; i < 16; i++) c.fillRect(0, H * i / 16, W, bump ? 3 : 1.5); for (const u of [.16, .6]) c.fillRect(W * u, 0, bump ? 3 : 1.6, H);
  c.fillStyle = bump ? '#b4b4b4' : 'rgba(22,42,74,.36)'; for (let i = 1; i < 16; i++) for (let x = 8; x < W; x += 16) c.fillRect(x, H * i / 16 + 5, 1.8, 1.8);
  c.strokeStyle = bump ? '#202020' : 'rgba(22,42,74,.7)'; c.lineWidth = bump ? 5 : 2.4; c.strokeRect(W * .74, H * .05, W * .255, H * .4); c.strokeRect(W * .76, H * .5, W * .235, H * .36);
  c.lineWidth = bump ? 3 : 1.5; for (const y of [.12, .3, .55, .72]) { c.beginPath(); c.roundRect(W * .3, H * y, 70, 34, 6); c.stroke(); }
}
export const wingTex = p => ctex(1024, 1024, (c, W, H) => paintWing(c, W, H, p, false));
export const wingBump = () => ctex(512, 512, (c, W, H) => { c.scale(.5, .5); paintWing(c, W * 2, H * 2, LIVERY.fleet, true); }, { linear: true });

const BUMP = {};
export function makeMats(p, reg) {
  const ph = o => new THREE.MeshPhysicalMaterial({ metalness: .28, roughness: .3, clearcoat: .9, clearcoatRoughness: .14, ...o });
  const st = o => new THREE.MeshStandardMaterial(o);
  return {
    body: ph({ map: bodyTex(p, reg), bumpMap: (BUMP.b ??= bodyBump()), bumpScale: 1.6 }), wing: ph({ map: wingTex(p), bumpMap: (BUMP.w ??= wingBump()), bumpScale: 1.6 }),
    paint: ph({ color: p.base }), paintD: ph({ color: p.base, side: THREE.DoubleSide }),
    accent: ph({ color: p.a }), accent2: ph({ color: p.b }), dark: ph({ color: p.dark, metalness: .45 }),
    darkD: ph({ color: p.dark, metalness: .45, side: THREE.DoubleSide }),
    glass: ph({ color: 0x4f86ad, metalness: 0, roughness: .03, transparent: true, opacity: .24, clearcoat: 1, clearcoatRoughness: .02, side: THREE.DoubleSide, envMapIntensity: 2.8, depthWrite: false }),
    liner: st({ color: 0x39414f, roughness: .9, side: THREE.BackSide }), glassD: ph({ color: 0x0b2238, metalness: .35, roughness: .05, transparent: true, opacity: .82, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide, envMapIntensity: 2, depthWrite: false }), copper: st({ color: 0xc67a3c, metalness: .9, roughness: .34 }),
    metal: st({ color: 0xaab6c6, metalness: .95, roughness: .28 }), steel: st({ color: 0x4b5564, metalness: .8, roughness: .4 }),
    black: st({ color: 0x0c0e13, metalness: .35, roughness: .55 }), tire: st({ color: 0x0b0b0d, roughness: .92 }),
    blade: st({ color: 0x161a22, metalness: .55, roughness: .38, side: THREE.DoubleSide }),
    seat: st({ color: 0xb78456, roughness: .62 }), seatD: st({ color: 0x2b2f38, roughness: .7 }), trim: st({ color: 0xe8e2d6, roughness: .55 }), crew: st({ color: 0x27406b, roughness: .8 }), skin: st({ color: 0xd9a986, roughness: .8 }),
    cell: st({ color: 0x39c7ff, emissive: 0x1479c7, emissiveIntensity: .7, roughness: .5 }),
    hot: st({ color: 0xff9a4a, emissive: 0xff5a1a, emissiveIntensity: .9, roughness: .5 }),
    tank: st({ color: 0xf2c14e, emissive: 0x6b4a00, emissiveIntensity: .35, roughness: .5, metalness: .3 }),
    cargoA: st({ color: 0xc0462f, roughness: .7, metalness: .2 }), cargoB: st({ color: 0x2f6fc0, roughness: .7, metalness: .2 }),
    water: st({ color: 0x4fb7ee, transparent: true, opacity: .75, roughness: .2 })
  };
}

const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
function resample(st, R, e0) {
  const s = st.map(q => [q[0], q[1], q[2], q[3], q[4] ?? e0, q[5] ?? q[2]]), n = s.length, out = [];
  for (let i = 0; i <= R; i++) {
    const f = i / R * (n - 1), k = Math.min(n - 2, Math.floor(f)), t = f - k, A = s[Math.max(0, k - 1)], B = s[k], C = s[k + 1], D = s[Math.min(n - 1, k + 2)], r = [];
    r[0] = lerp(B[0], C[0], t);
    for (let j = 1; j < 6; j++) r[j] = cr(A[j], B[j], C[j], D[j], t);
    const lo = Math.min(B[2], C[2]), hi = Math.max(B[2], C[2]);
    r[2] = clamp(r[2], Math.min(lo, .001), hi * 1.06 + .001); r[3] = Math.max(.001, r[3]); r[5] = Math.max(.001, r[5]); r[2] = Math.max(.001, r[2]); r[4] = Math.max(1.5, r[4]);
    out.push(r);
  }
  return out;
}
// Loft a body through stations [x, yCentre, halfHeight, halfWidth, exponent?, lowerHalfHeight?], nose first.
export function loftGeo(st, o = {}) {
  const seg = o.seg || 40, S0 = resample(st, o.rings || Math.max(30, st.length * 6), o.e || 2.3);
  let S = S0;
  if (o.x0 !== undefined) {
    const at = x => { for (let i = 0; i < S0.length - 1; i++) { const a = S0[i], b = S0[i + 1]; if ((a[0] - x) * (b[0] - x) <= 0) { const t = (a[0] - x) / ((a[0] - b[0]) || 1e-9); return a.map((v, j) => lerp(v, b[j], t)); } } return S0[x > S0[0][0] ? 0 : S0.length - 1].slice(); };
    S = [at(o.x0), ...S0.filter(q => q[0] < o.x0 - 1e-4 && q[0] > o.x1 + 1e-4), at(o.x1)];
  }
  const a0 = (o.a0 ?? 0) * D2R, a1 = (o.a1 ?? 360) * D2R, full = Math.abs(a1 - a0 - TAU) < 1e-6, off = o.off || 0;
  const X0 = S0[0][0], XL = (S0[S0.length - 1][0] - X0) || -1, P = [], U = [], I = [], W = seg + 1;
  for (let i = 0; i < S.length; i++) {
    const q = S[i];
    for (let j = 0; j <= seg; j++) {
      const an = a0 + (a1 - a0) * j / seg, cy = Math.cos(an), sz = Math.sin(an), ee = 2 / q[4];
      P.push(q[0], q[1] + ((cy >= 0 ? q[2] : q[5]) + off) * Math.sign(cy) * Math.abs(cy) ** ee, (q[3] + off) * Math.sign(sz) * Math.abs(sz) ** ee);
      U.push((q[0] - X0) / XL, an / TAU);
    }
  }
  const cuts = o.cuts || [], hit = (x, deg) => { for (const c of cuts) if (x <= c[0] && x >= c[1] && ((deg >= c[2] && deg <= c[3]) || (deg - 360 >= c[2] && deg - 360 <= c[3]))) return true; return false; };
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < seg; j++) { if (cuts.length && hit((S[i][0] + S[i + 1][0]) / 2, (a0 + (a1 - a0) * (j + .5) / seg) / D2R)) continue; const a = i * W + j, b = a + W, c = a + 1, d = b + 1; I.push(a, b, c, c, b, d); }
  const nv = P.length / 3;
  const g = new THREE.BufferGeometry();
  if (full && o.cap !== false) {
    for (const [ri, flip] of [[0, 0], [S.length - 1, 1]]) {
      const q = S[ri]; if (Math.max(q[2], q[3]) < .03) continue;
      const base = P.length / 3; P.push(q[0], q[1], 0); U.push((q[0] - X0) / XL, 0);
      for (let j = 0; j <= seg; j++) { const k = (ri * W + j) * 3; P.push(P[k], P[k + 1], P[k + 2]); U.push((q[0] - X0) / XL, j / seg); }
      for (let j = 0; j < seg; j++) flip ? I.push(base, base + 2 + j, base + 1 + j) : I.push(base, base + 1 + j, base + 2 + j);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (full) { const N = g.attributes.normal; for (let i = 0; i < S.length; i++) { const a = i * W, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
  g.userData.nv = nv;
  return g;
}
// Laminar thickness form: thickest at 48 percent chord, so air keeps speeding up over the front half
export const nlf = x => Math.sqrt(x) * (1 - x) * (1 + 1.5 * x) * .806;
// Wing through rows [xLeadingEdge, y, z, chord, thicknessRatio?, twistDeg?]. Section normal follows the span direction, so fins and rings work.
export function wingGeo(rows, o = {}) {
  const N = o.N || 12, M = 2 * N, cam = o.camber ?? .02, P = [], U = [], I = [], n = rows.length;
  let len = 0; const L = [0]; for (let i = 1; i < n; i++) { len += Math.hypot(rows[i][1] - rows[i - 1][1], rows[i][2] - rows[i - 1][2]); L.push(len); }
  for (let i = 0; i < n; i++) {
    const A = rows[Math.max(0, i - 1)], B = rows[Math.min(n - 1, i + 1)], [x, y, z, ch, tc = .12, tw = 0] = rows[i];
    let sy = B[1] - A[1], sz = B[2] - A[2]; const sl = Math.hypot(sy, sz) || 1; sy /= sl; sz /= sl; const ny = sz, nz = -sy, ct = Math.cos(tw * D2R), sn = Math.sin(tw * D2R);
    for (let k = 0; k < M; k++) {
      const kk = k <= N ? k : M - k, sg = k <= N ? 1 : -1, xf = (1 - Math.cos(Math.PI * kk / N)) / 2;
      const yt = (o.sec ? o.sec.h(xf) : nlf(xf)) * tc, yc = o.sec ? o.sec.c(xf) : cam * 4 * xf * (1 - xf);
      const dx = -xf * ch, of = (yc + sg * yt) * ch, dx2 = dx * ct - of * sn, of2 = of * ct + dx * sn;
      P.push(x + dx2, y + ny * of2, z + nz * of2); U.push(xf, len ? L[i] / len : 0);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M, c = a + M, d = b + M; I.push(a, b, c, b, d, c); }
  if (o.cap !== false) for (const [ri, flip] of [[0, 1], [n - 1, 0]]) {
    const base = P.length / 3; for (let k = 0; k < M; k++) { const q = (ri * M + k) * 3; P.push(P[q], P[q + 1], P[q + 2]); U.push(U[(ri * M + k) * 2], U[(ri * M + k) * 2 + 1]); }
    for (let k = 1; k < M - 1; k++) flip ? I.push(base, base + k + 1, base + k) : I.push(base, base + k, base + k + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function mirrorZ(g) { const m = g.clone(), p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i)); const ix = m.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } m.computeVertexNormals(); return m; }
// Duct ring, axis along X, inlet at +X.
export function ductGeo(r, len, t) {
  const pts = [], N = 16, pf = s => 3.2 * (.2969 * Math.sqrt(s) - .126 * s - .3516 * s * s + .2843 * s ** 3 - .1036 * s ** 4);
  for (let i = 0; i <= N; i++) { const s = i / N; pts.push(new THREE.Vector2(r + t * pf(s) * 1.15 + t * .1, len * (.5 - s))); }
  for (let i = N; i >= 0; i--) { const s = i / N; pts.push(new THREE.Vector2(r - t * pf(s) * .3, len * (.5 - s))); }
  const g = new THREE.LatheGeometry(pts, 44); g.rotateZ(-Math.PI / 2); return g;
}
// Scimitar blades about the X axis. dir +1 turns from +Y toward +Z.
export function propGeo(n, R, o = {}) {
  const hub = o.hub ?? R * .14, ch = o.chord ?? R * .2, sw = o.sweep ?? .22, dir = o.dir ?? 1, b0 = (o.twist0 ?? 60) * D2R, b1 = (o.twist1 ?? 24) * D2R, m = 9, P = [], I = [];
  for (let b = 0; b < n; b++) {
    const ph = b / n * TAU, er = [0, Math.cos(ph), Math.sin(ph)], et = [0, -Math.sin(ph), Math.cos(ph)], base = P.length / 3;
    for (let i = 0; i <= m; i++) {
      const f = i / m, r = lerp(hub, R, f), c = ch * (.62 + 1.5 * f - 1.72 * f * f), be = lerp(b0, b1, f), so = -dir * sw * R * f * f, th = c * .085 * (1 - .45 * f) + .002;
      const cd = [Math.sin(be), dir * Math.cos(be) * et[1], dir * Math.cos(be) * et[2]], nr = [Math.cos(be), -dir * Math.sin(be) * et[1], -dir * Math.sin(be) * et[2]];
      const C = [0, r * er[1] + so * et[1], r * er[2] + so * et[2]];
      for (const [a, t] of [[.5, 0], [.12, 1], [-.5, 0], [.12, -1]]) P.push(C[0] + a * c * cd[0] + t * th * nr[0], C[1] + a * c * cd[1] + t * th * nr[1], C[2] + a * c * cd[2] + t * th * nr[2]);
    }
    for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) { const a = base + i * 4 + k, c2 = base + i * 4 + (k + 1) % 4; I.push(a, c2, a + 4, c2, c2 + 4, a + 4); }
    const t0 = base + m * 4; I.push(t0, t0 + 1, t0 + 2, t0, t0 + 2, t0 + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const blurTex = {};
export function blurMap(n) {
  return blurTex[n] ??= ctex(256, 256, (c, W) => {
    c.translate(W / 2, W / 2); const g = c.createRadialGradient(0, 0, W * .07, 0, 0, W * .5); g.addColorStop(0, 'rgba(20,26,36,.0)'); g.addColorStop(.2, 'rgba(20,26,36,.34)'); g.addColorStop(.85, 'rgba(30,38,52,.2)'); g.addColorStop(.97, 'rgba(210,225,245,.28)'); g.addColorStop(1, 'rgba(210,225,245,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, W / 2, 0, TAU); c.fill();
    for (let i = 0; i < n; i++) { c.rotate(TAU / n); const s = c.createLinearGradient(0, -14, 0, 14); s.addColorStop(0, 'rgba(10,14,20,0)'); s.addColorStop(.5, 'rgba(10,14,20,.3)'); s.addColorStop(1, 'rgba(10,14,20,0)'); c.fillStyle = s; c.fillRect(W * .08, -14, W * .4, 28); }
  });
}

// Fold blades back along the hub (angle in radians) for stowed lift props.
export function foldGeo(g, hub, an) { const m = g.clone(), p = m.attributes.position, c = Math.cos(an), s = Math.sin(an); for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), r = Math.hypot(y, z) || 1e-6, d = Math.max(0, r - hub), r2 = hub * .8 + d * c; p.setXYZ(i, p.getX(i) * .5 - d * s, y / r * r2, z / r * r2); } m.computeVertexNormals(); return m; }

export class Kit {
  constructor(pal, reg) { this.pal = pal; this.M = makeMats(pal, reg); this.root = new THREE.Group(); this.anims = []; this.labels = []; this.lifts = []; this.streams = []; this.bodies = {}; this.hulls = new Map(); }
  group(parent, pos, rot) { const g = new THREE.Group(); (parent || this.root).add(g); if (pos) g.position.set(...pos); if (rot) g.rotation.set(...rot); return g; }
  add(geo, mat, o = {}) {
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.userData.kind = o.kind || (mat === this.M.glass ? 'glass' : (mat === this.M.body || mat === this.M.wing || mat === this.M.paint || mat === this.M.paintD) ? 'skin' : 'mech');
    (o.parent || this.root).add(m); if (o.pos) m.position.set(...o.pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) m.scale.set(...o.scale); if (m.userData.kind === 'glass') m.renderOrder = 3; return m;
  }
  loft(st, o = {}) { const m = this.add(loftGeo(st, o), o.mat || this.M.body, o); if (o.x0 === undefined && o.a0 === undefined && !o.mat) { const h = this.hulls.get(st) || { ms: [], os: [], liners: [], cuts: [] }; h.ms.push(m); h.os.push(o); this.hulls.set(st, h); } return m; }
  // open a hole in a lofted hull (gear bay, hatch); the dark liner shows inside
  cut(st, x0, x1, a0, a1) {
    const h = this.hulls.get(st); if (!h) return; h.cuts.push([x0, x1, a0, a1]); const seg = Math.max(88, (h.os[0].seg || 40) * 2), rings = Math.max(110, st.length * 12);
    h.ms.forEach((m, i) => { m.geometry.dispose(); m.geometry = loftGeo(st, { ...h.os[i], seg, rings, cuts: h.cuts }); if (!h.liners[i]) { h.liners[i] = new THREE.Mesh(m.geometry, this.M.liner); h.liners[i].userData.kind = 'liner'; m.add(h.liners[i]); } else h.liners[i].geometry = m.geometry; });
  }
  glassPatch(st, x0, x1, a0, a1, o = {}) {
    const off = o.off ?? .012, sp = a1 - a0, fr = o.frames ?? (sp >= 100 ? [0, .25, .5, .75, 1] : [0, .5, 1]), w = Math.max(1.1, sp * .012); let dx = Math.abs(x0 - x1) * .02 + .012, we = w;
    // open the hull under the glass so the cabin shows through, and line the inside
    const h = this.hulls.get(st);
    if (h && !o.solid) { h.cuts.push([x0, x1, a0, a1]); const seg = Math.max(88, (h.os[0].seg || 40) * 2), rings = Math.max(110, st.length * 12);
      h.ms.forEach((m, i) => { m.geometry.dispose(); m.geometry = loftGeo(st, { ...h.os[i], seg, rings, cuts: h.cuts }); if (!h.liners[i]) { h.liners[i] = new THREE.Mesh(m.geometry, this.M.liner); h.liners[i].userData.kind = 'liner'; m.add(h.liners[i]); } else h.liners[i].geometry = m.geometry; });
      we = Math.max(w, 360 / seg * .62 + .5); dx = Math.max(dx, Math.abs(st[0][0] - st[st.length - 1][0]) / rings * .7 + .01); }
    for (const f of fr) { const a = a0 + sp * f, ww = f === 0 || f === 1 ? we : w; this.add(loftGeo(st, { ...o, x0, x1, a0: a - ww, a1: a + ww, off: off + .008, cap: false, seg: 4 }), this.M.dark, { ...o, kind: 'mech' }); }
    for (const [xa, xb] of [[x0 + dx, x0 - dx], [x1 + dx, x1 - dx]]) this.add(loftGeo(st, { ...o, x0: xa, x1: xb, a0, a1, off: off + .008, cap: false, seg: 24 }), this.M.dark, { ...o, kind: 'mech' });
    return this.add(loftGeo(st, { ...o, x0, x1, a0, a1, off, cap: false }), o.mat || (o.solid || !h ? this.M.glassD : this.M.glass), { ...o, kind: 'glass' });
  }
  wing(rows, o = {}) {
    const g = wingGeo(rows, o), mat = o.mat || this.M.wing, a = this.add(g, mat, o), r0 = rows[0], rn = rows[rows.length - 1], span = Math.hypot(rn[1] - r0[1], rn[2] - r0[2]);
    if (!o.mat && !o.plain && r0[3] >= .7 && span >= 2) { const oo = { parent: o.parent, pos: o.pos, rot: o.rot, scale: o.scale };
      for (const sd of o.mirror ? [1, -1] : [1]) { for (const f of [.22, .62]) this.tube(rows.map(r => [r[0] - r[3] * f, r[1], r[2] * sd]), Math.max(.018, r0[3] * .014), this.M.steel, { ...oo, kind: 'inner' });
        for (let i = 0; i < rows.length; i++) { const r = rows[i]; this.tube([[r[0] - r[3] * .06, r[1], r[2] * sd], [r[0] - r[3] * .9, r[1], r[2] * sd]], Math.max(.012, r0[3] * .008), this.M.steel, { ...oo, kind: 'inner' }); }
        const rp = rows[rows.length - 2]; for (const q of [1, .82]) { const x = lerp(rp[0] - rp[3], rn[0] - rn[3], q), y = lerp(rp[1], rn[1], q), z = lerp(rp[2], rn[2], q) * sd; this.cyl(.008, .26, this.M.black, [x - .1, y, z], 'x', { ...oo, kind: 'mech', seg: 5 }); } } }
    if (o.mirror) return [a, this.add(mirrorZ(g), mat, o)]; return a;
  }
  // a point on a lofted body's skin at station x and angle in degrees, 0 at the top
  surf(st, x, deg) { const g = loftGeo(st, { x0: x + .01, x1: x - .01, a0: deg - .5, a1: deg + .5, cap: false, seg: 1 }); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.dispose(); return c; }
  // called once the aircraft is built: frames and stringers for the X ray view, probes, antennas and a beacon on every main body
  finish() {
    for (const [st, h] of this.hulls) {
      const X0 = st[0][0], X1 = st[st.length - 1][0], L = Math.abs(X0 - X1), wmax = Math.max(...st.map(q => q[3])); if (L < 5 || wmax < .45 || X1 > X0) continue;
      const k = clamp(Math.sqrt(wmax), .7, 1.5), at = f => X0 + (X1 - X0) * f, clearTop = f => { let x = at(f); for (const c of h.cuts) if (c[2] < 0 && c[3] > 0 && x <= c[0] + .25 && x >= c[1] - .25) x = c[1] - .4 - L * .02; return x; };
      h.ms.forEach((P, i) => { if (h.os[i].kind) return;
        for (let j = 1; j < 12; j++) { const x = at(j / 12); if (this.surf(st, x, 0).y - this.surf(st, x, 180).y < .6) continue; this.add(loftGeo(st, { x0: x + .035 * k, x1: x - .035 * k, off: -.06, cap: false, seg: 36, cuts: h.cuts }), this.M.steel, { parent: P, kind: 'inner' }).userData.struct = true; }
        for (let a = 15; a < 360; a += 30) this.add(loftGeo(st, { a0: a - .45, a1: a + .45, off: -.06, cap: false, seg: 1, x0: at(.14), x1: at(.86) }), this.M.steel, { parent: P, kind: 'inner' }).userData.struct = true;
        const inCut = (x, d) => h.cuts.some(c => x <= Math.max(c[0], c[1]) + .15 && x >= Math.min(c[0], c[1]) - .15 && d >= c[2] - 8 && d <= c[3] + 8);
        for (const sd of [1, -1]) { if (inCut(at(.075), sd * 102)) continue; const p = this.surf(st, at(.075), sd * 102); this.cyl(.012 * k, .3 * k, this.M.metal, [p.x + .12 * k, p.y, p.z + sd * .055 * k], 'x', { parent: P, kind: 'mech', seg: 8 }); this.cyl(.011 * k, .08 * k, this.M.metal, [p.x - .02 * k, p.y, p.z + sd * .02 * k], 'z', { parent: P, kind: 'mech', seg: 8 }); }
        for (const [f, deg, s] of [[.47, 0, 1], [.64, 0, .8], [.52, 180, 1]]) { const up = deg === 0 ? 1 : -1; if (up < 0 && (inCut(at(f), 180) || h.os[i].clearBelly)) continue; if (up > 0 && h.os[i].clearTop) continue; const p = this.surf(st, up > 0 ? clearTop(f) : at(f), deg); this.add(new THREE.BoxGeometry(.26 * k * s, .3 * k * s, .024 * k), this.M.paint, { parent: P, kind: 'mech', pos: [p.x - .05, p.y + up * .13 * k * s, p.z], rot: [0, 0, up * .34] }); }
        if (h.os[i].clearTop) return; const p = this.surf(st, clearTop(.76), 0), b = this.sph(.055 * k, new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff2a2a, emissiveIntensity: 2 }), [p.x, p.y + .03 * k, p.z], null, { parent: P, kind: 'fx' }); b.castShadow = false; this.anim(s => { b.material.emissiveIntensity = ((s.t * 1.1 + .5) % 1) < .1 ? 14 : .5; }); });
    }
  }
  box(w, h, d, mat, pos, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), mat, { ...o, pos }); }
  cyl(r, len, mat, pos, axis = 'y', o = {}) { const g = new THREE.CylinderGeometry(r, o.r2 ?? r, len, o.seg || 20, 1, !!o.open); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return this.add(g, mat, { ...o, pos }); }
  sph(r, mat, pos, scale, o = {}) { return this.add(new THREE.SphereGeometry(r, 24, 16), mat, { ...o, pos, scale }); }
  tube(pts, r, mat, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), Math.max(8, pts.length * 6), r, 8, false), mat, o); }
  anim(fn) { this.anims.push(fn); }
  label(n, p, d, obj) { this.labels.push({ n, p: new THREE.Vector3(...p), d: d || '', obj: obj || this.root }); }
  // Propeller or fan disc. axis 'x' pulls forward, 'y' lifts. rpm(s) returns 0 to 1.
  prop(o) {
    const G = this.group(o.parent, o.at), n = o.n || 5, R = o.r, dir = o.dir ?? 1;
    if (o.axis === 'y') G.rotation.z = Math.PI / 2; if (o.rot) G.rotation.set(...o.rot);
    const spin = new THREE.Group(); G.add(spin);
    const hb = (o.hub ?? R * .14) * 1.15, fh = [];
    const pb = []; let bl; if (o.pitch) { const g1 = o.geo || propGeo(1, R, { dir, ...o }); bl = new THREE.Group(); spin.add(bl); for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.rotation.x = i * TAU / n; bl.add(b); const h = new THREE.Group(); b.add(h); this.add(g1, o.mat || this.M.blade, { parent: h, kind: 'mech' }); for (const [g, m] of o.extra || []) this.add(g, m, { parent: h, kind: 'mech' }); { const [rr, rh, ry] = o.root || [hb * .2, hb * .34, hb * .95]; this.cyl(rr, rh, this.M.steel, [0, ry, 0], 'y', { parent: h, kind: 'mech', seg: o.root ? 28 : 14 }); } pb.push(h); } }
    else if (o.stow) { const g1 = propGeo(1, R, { dir, ...o }); bl = new THREE.Group(); spin.add(bl); for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.rotation.x = i * TAU / n; bl.add(b); const h = new THREE.Group(); h.position.y = hb; b.add(h); this.add(g1, o.mat || this.M.blade, { parent: h, kind: 'mech', pos: [0, -hb, 0] }); fh.push(h); } }
    else { bl = this.add(o.geo || propGeo(n, R, { dir, ...o }), o.mat || this.M.blade, { parent: spin, kind: 'mech' }); for (const [g, m] of o.extra || []) { const e = new THREE.Mesh(g, m); e.userData.kind = 'mech'; bl.add(e); } }
    // The pitch bearings on one rotor all turn by the same angle. In the
    // full picture draw each material once, with the original hub as parent.
    // Light mode retains individual blades for its distance and size tests.
    let rotor, pitch;
    if (pb.length) {
      rotor = new THREE.Group();
      spin.add(rotor);
      const parts = pb[0].children, rotation = new THREE.Matrix4(), local = new THREE.Matrix4();
      for (const part of parts) {
        part.updateMatrix();
        const batch = new THREE.InstancedMesh(part.geometry, part.material, n);
        batch.userData.kind = part.userData.kind;
        batch.castShadow = part.castShadow;
        rotor.add(batch);
      }
      for (const bearing of pb) bearing.parent.updateMatrix();
      let previous;
      pitch = a => {
        if (previous === a) return;
        previous = a;
        for (let i = 0; i < n; i++) {
          const h = pb[i];
          h.rotation.y = a;
          h.updateMatrix();
          rotation.multiplyMatrices(h.parent.matrix, h.matrix);
          for (let j = 0; j < parts.length; j++) {
            rotor.children[j].setMatrixAt(i, local.multiplyMatrices(rotation, parts[j].matrix));
          }
        }
        for (const batch of rotor.children) {
          batch.instanceMatrix.needsUpdate = true;
          batch.computeBoundingSphere();
        }
      };
    }
    const sl = o.spinner ?? R * .42, sr = o.hub ?? R * .14;
    if (sl > 0) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(sr * 1.25 * Math.sqrt(1 - t * t) + .001, sl * t - sl * .2)); } const sg = new THREE.LatheGeometry(pts, 20); sg.rotateZ(-Math.PI / 2); this.add(sg, o.spinMat || this.M.accent, { parent: spin, kind: 'mech' }); }
    if (o.motor !== false && R >= .4) { const ml = R * .2, mr = Math.max(sr * 1.55, R * .1); this.cyl(mr, ml, this.M.steel, [-ml * .45, 0, 0], 'x', { parent: G, kind: 'mech', seg: 24 }); this.cyl(mr * 1.05, ml * .2, this.M.copper, [-ml * .12, 0, 0], 'x', { parent: G, kind: 'mech', seg: 24 }); for (let i = 0; i < 3; i++) this.cyl(mr * 1.1, ml * .06, this.M.black, [-ml * (.38 + i * .22), 0, 0], 'x', { parent: G, kind: 'mech', seg: 24 }); }
    const dg = new THREE.CircleGeometry(R * 1.01, 40); dg.rotateY(Math.PI / 2);
    const disc = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ map: blurMap(n), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: .9 })); disc.renderOrder = 2; disc.userData.kind = 'fx'; G.add(disc);
    const rate = (o.rps || 14) * TAU * dir; let ang = Math.random() * 6;
    const fb = null;
    this.anim((s, dt) => { const k = clamp(o.rpm ? o.rpm(s) : s.pw), st = o.stow ? clamp(o.stow(s)) : 0, f = false; ang += rate * k * dt * (1 - st); spin.rotation.x = st > .02 ? Math.round(ang / (TAU / n)) * (TAU / n) * st + ang * (1 - st) : ang; for (const h of fh) h.rotation.z = 1.42 * sstep(0, 1, st); bl.visible = k < .5 || st > .02 || !!s.blades;
      if (rotor) {
        pitch(dir * o.pitch(s) * D2R);
        rotor.visible = bl.visible && !this.lightProps;
        bl.visible = bl.visible && !!this.lightProps;
      } disc.visible = k > .16; disc.material.opacity = sstep(.16, .6, k) * .85; disc.rotation.x = ang * .07; });
    G.userData.spin = spin; return G;
  }
  // Ducted fan: ring, blades, hub, three stators.
  fan(o) {
    const G = this.group(o.parent, o.at), r = o.r, len = o.len ?? r * 1.1;
    if (o.axis === 'y') G.rotation.z = Math.PI / 2; if (o.rot) G.rotation.set(...o.rot);
    this.add(ductGeo(r, len, o.t ?? r * .13), o.ductMat || this.M.paintD, { parent: G, kind: 'skin' });
    this.add(new THREE.TorusGeometry(r * 1.02, r * .035, 8, 40).rotateY(Math.PI / 2), o.lipMat || this.M.accent, { parent: G, pos: [len * .47, 0, 0], kind: 'mech' });
    this.prop({ parent: G, at: [len * .12, 0, 0], r: r * .95, n: o.n || 9, dir: o.dir, rpm: o.rpm, rps: o.rps || 22, chord: r * .26, sweep: .3, twist0: 66, twist1: 34, spinner: r * .5, hub: r * .2, motor: false });
    this.add(new THREE.CylinderGeometry(r * .995, r * .995, len * .34, 40, 1, true).rotateZ(Math.PI / 2), this.M.darkD, { parent: G, pos: [len * .27, 0, 0], kind: 'mech' });
    for (let i = 0; i < 7; i++) this.add(new THREE.BoxGeometry(len * .26, r * .97, r * .022).translate(0, r * .5, 0).rotateX(i * TAU / 7 + .3), this.M.steel, { parent: G, pos: [-len * .2, 0, 0], kind: 'mech' });
    this.cyl(r * .205, len * .1, this.M.copper, [-len * .02, 0, 0], 'x', { parent: G, kind: 'mech', seg: 24 }); for (let i = 0; i < 3; i++) this.cyl(r * .22, len * .025, this.M.black, [-len * (.12 + i * .08), 0, 0], 'x', { parent: G, kind: 'mech', seg: 24 });
    this.cyl(r * .2, len * .5, this.M.steel, [-len * .2, 0, 0], 'x', { parent: G, r2: r * .09, kind: 'mech' });
    return G;
  }
  // Landing gear leg. at is the hinge on the airframe; the tyre touches y = at.y - len.
  gear(o) {
    const G = this.group(o.parent, o.at), r = o.r ?? .3, len = o.len, w = o.w ?? r * .55, st = Math.max(.035, r * .16), sl = len - r, m = { parent: G, kind: 'mech' };
    this.cyl(st, sl, this.M.metal, [0, -sl / 2, 0], 'y', m);                                   // chrome piston
    this.cyl(st * 1.55, sl * .5, this.M.steel, [0, -sl * .25, 0], 'y', m);                     // oleo cylinder
    this.cyl(st * 1.75, sl * .04, this.M.black, [0, -sl * .5, 0], 'y', m); this.cyl(st * 1.9, sl * .05, this.M.steel, [0, -sl * .03, 0], 'y', m);
    this.box(st * .7, sl * .24, st * 2.3, this.M.steel, [-st * 2.1, -sl * .62, 0], { ...m, rot: [0, 0, .62] }); this.box(st * .7, sl * .24, st * 2.3, this.M.steel, [-st * 2.1, -sl * .82, 0], { ...m, rot: [0, 0, -.62] }); // torque links
    const as = (o.fold?.[0] || 'z') === 'z' && (o.fold?.[1] ?? 1.6) < 0 ? -1 : 1; this.tube([[as * sl * .3, 0, 0], [as * st, -sl * .46, 0]], st * .5, this.M.metal, m); this.tube([[as * sl * .3, 0, 0], [as * sl * .17, -sl * .2, 0]], st * .95, this.M.black, m);   // electric retraction actuator and its ram
    this.cyl(st * 1.1, st * 1.6, this.M.copper, [as * sl * .26, -sl * .06, 0], 'z', m);
    const ws = o.twin ? [-w * .75, w * .75] : [0];
    this.cyl(st * .8, o.twin ? w * 2.2 : w * 1.25, this.M.steel, [0, -sl, 0], 'z', m);
    const tp = [[.56, -.5], [.84, -.5], [.95, -.4], [1, -.22], [1, .22], [.95, .4], [.84, .5], [.56, .5]].map(q => new THREE.Vector2(q[0] * r, q[1] * w)), tg = new THREE.LatheGeometry(tp, 30).rotateX(Math.PI / 2);
    for (const z of ws) { this.add(tg, this.M.tire, { ...m, pos: [0, -sl, z] }); this.cyl(r * .57, w * .9, this.M.metal, [0, -sl, z], 'z', { ...m, seg: 24 }); this.cyl(r * .2, w * 1.04, this.M.black, [0, -sl, z], 'z', m); this.cyl(r * .46, w * .14, this.M.black, [0, -sl, z + (o.twin ? -Math.sign(z) : 1) * w * .52], 'z', { ...m, seg: 24 });
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; this.cyl(r * .07, w * .94, this.M.steel, [Math.cos(a) * r * .38, -sl + Math.sin(a) * r * .38, z], 'z', { ...m, seg: 8 }); } }
    G.userData.gearG = true;
    const ax = o.fold?.[0] || 'z', an = o.fold?.[1] ?? 1.6;
    this.anim(s => { const k = s.gear; G.rotation[ax] = an * k; G.visible = k < .97; });
    return G;
  }
  // Hinged surface on both sides. A to B is the starboard hinge line; fn(s) returns the deflection in radians.
  flap(A, B, c0, c1, fn, o = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), tc = o.tc || .13;
    for (const sd of o.single ? [1] : [1, -1]) {
      const a = sd > 0 ? A : [B[0], B[1], -B[2]], b = sd > 0 ? B : [A[0], A[1], -A[2]], G = this.group(o.parent, a), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = new THREE.Vector3(1, 0, 0); x.sub(d.clone().multiplyScalar(x.dot(d))); if (x.lengthSq() < 1e-6) x.set(0, 1, 0); x.normalize(); const yb = new THREE.Vector3().crossVectors(d, x); G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, yb, d)); const shear = new THREE.Matrix4().set(1, 0, 0, 0, yb.x / x.x, 1, 0, 0, d.x / x.x, 0, 1, 0, 0, 0, 0, 1);
      const I = this.group(G); this.add(wingGeo(sd > 0 ? [[0, 0, 0, c0, tc], [0, 0, L, c1, tc]] : [[0, 0, 0, c1, tc], [0, 0, L, c0, tc]], { camber: .03 }).applyMatrix4(Math.abs(x.x) > .3 ? shear : new THREE.Matrix4()), o.mat || this.M.wing, { parent: I, kind: 'skin' });
      for (const f of L > 3.5 ? [.2, .8] : [.5]) { const c = lerp(c0, c1, f), z = L * f, q = Math.max(c, .16), sy = o.up ? 1 : -1;
        this.sph(1, this.M.paint, [q * .86, sy * q * .2, z], [q * .46, q * .08, q * .07], { parent: G, kind: 'mech' }); const sv = this.cyl(q * .045, q * .3, this.M.copper, [q * .7, sy * q * .2, z], 'x', { parent: G, kind: 'mech', seg: 10 }); sv.userData.joint = true;
        const hn = this.box(q * .05, q * .1, q * .03, this.M.steel, [-q * .08, sy * q * .1, z], { parent: I, kind: 'mech' }), rod = this.cyl(q * .012, q * .6, this.M.metal, [q * .22, sy * q * .17, z], 'x', { parent: G, kind: 'mech', seg: 6 }); hn.userData.joint = rod.userData.joint = true; }
      this.anim(s => { I.rotation.z = fn(s); });
    }
  }
  seat(p, o = {}) {
    const G = this.group(o.parent, p); G.rotation.y = o.yaw || 0;
    this.box(.5, .08, .5, this.M.seatD, [0, -.06, 0], { parent: G, kind: 'cabin' }); this.box(.46, .09, .46, this.M.seat, [.01, .02, 0], { parent: G, kind: 'cabin' }); this.box(.1, .64, .46, this.M.seat, [-.22, .34, 0], { parent: G, kind: 'cabin', rot: [0, 0, -.16] });
    this.box(.08, .16, .3, this.M.seat, [-.29, .74, 0], { parent: G, kind: 'cabin', rot: [0, 0, -.16] }); for (const z of [.25, -.25]) this.box(.36, .05, .05, this.M.seatD, [-.02, .22, z], { parent: G, kind: 'cabin' });
    if (o.crew !== false) { this.box(.24, .5, .36, this.M.crew, [-.06, .34, 0], { parent: G, kind: 'cabin' }); this.sph(.12, this.M.skin, [-.04, .74, 0], null, { parent: G, kind: 'cabin' }); this.add(new THREE.SphereGeometry(.142, 16, 10, 0, TAU, 0, Math.PI * .56), this.M.paint, { parent: G, kind: 'cabin', pos: [-.055, .755, 0], rot: [0, 0, .22] }); this.box(.08, .05, .2, this.M.black, [.07, .76, 0], { parent: G, kind: 'cabin' }); for (const z of [.2, -.2]) this.box(.3, .09, .09, this.M.crew, [.1, .42, z], { parent: G, kind: 'cabin', rot: [0, 0, -.5] }); }
    return G;
  }
  // Tilting ducted fan on a spanwise spindle, turned by a geared electric actuator. tilt(s): 0 axis up (lift), 1 axis forward (cruise)
  tiltDuct(o) {
    const P = this.group(o.parent, o.at), T = this.group(P), r = o.r, len = o.len ?? r * .74, sd = o.side ?? (Math.sign(o.at[2]) || 1), M = this.M;
    this.fan({ parent: T, at: [0, 0, 0], r, len, n: o.n || 9, rpm: o.rpm, dir: o.dir ?? sd, lipMat: o.lipMat });
    const zi = -sd * r * 1.36;
    this.cyl(r * .075, r * .2, M.steel, [0, 0, -sd * r * 1.22], 'z', { parent: P }).userData.joint = true;
    this.cyl(r * .2, r * .16, M.steel, [0, 0, zi], 'z', { parent: P, seg: 28 });
    this.cyl(r * .11, r * .3, M.copper, [-r * .3, -r * .05, zi - sd * r * .1], 'z', { parent: P, seg: 18 });
    this.add(new THREE.TorusGeometry(r * .26, r * .04, 6, 24, Math.PI * .9), M.steel, { parent: T, pos: [0, 0, -sd * (r * 1.05)], rot: [0, 0, -.2], kind: 'mech' });
    const vanes = []; for (const z of [-.32, .32]) vanes.push(this.box(len * .22, r * 1.5, r * .03, M.steel, [-len * .68, 0, z * r], { parent: T, kind: 'mech' }));
    this.anim(s => { T.rotation.z = (Math.PI / 2) * (1 - clamp(o.tilt(s))); const v = clamp((s.bank || 0) * 1.2 * sd + (o.yaw ? o.yaw(s) : 0), -.35, .35); for (const m of vanes) m.rotation.y = v; });
    return { P, T };
  }
  // Fold down boarding stair. at: sill hinge; sd: +1 starboard, -1 port; fn(s) 0 stowed, 1 down
  stair(at, sd, n, fn, o = {}) {
    const G = this.group(o.parent, at), I = this.group(G), M = this.M, h = o.rise ?? .26, run = o.run ?? .27, w = o.w ?? .62;
    for (let i = 1; i <= n; i++) { this.box(w, .035, .24, M.metal, [0, -h * i, sd * run * i], { parent: I, kind: 'mech' }); this.box(w * .96, .012, .2, M.black, [0, -h * i + .022, sd * run * i], { parent: I, kind: 'mech' }); }
    for (const x of [w / 2, -w / 2]) this.tube([[x, 0, 0], [x, -h * n - .05, sd * run * n + sd * .1]], .02, M.steel, { parent: I });
    for (const x of [w / 2 + .02, -w / 2 - .02]) this.tube([[x, .02, 0], [x, -h * n + .78, sd * run * n + sd * .1]], .014, M.trim, { parent: I });
    this.anim(s => { I.rotation.x = sd * 1.52 * (1 - clamp(fn(s))); I.visible = fn(s) > .01; });
    return G;
  }
  // Turbine generator, axis along x, intake forward: bellmouth, compressor, combustor, turbine, exhaust, generator drum, mounts and fuel line. Visible in X ray.
  turbogen(at, r, len, o = {}) {
    const M = this.M, k = { kind: o.kind || 'inner', parent: o.parent }, x = at[0], y = at[1], z = at[2], L = len;
    const prof = [[0, .78], [.04, .98], [.1, .9], [.3, .95], [.42, 1.0], [.55, .82], [.7, .9], [.86, .76], [1, .6]].map(([u, rr]) => new THREE.Vector2(rr * r, -u * L));
    this.add(new THREE.LatheGeometry(prof, 28).rotateZ(Math.PI / 2), M.hot, { ...k, pos: [x, y, z] });
    for (const u of [.16, .24, .32]) this.cyl(r * .9, L * .015, M.steel, [x - u * L, y, z], 'x', { ...k, seg: 24 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.cyl(r * .07, L * .12, M.steel, [x - .48 * L, y + Math.cos(a) * r * .92, z + Math.sin(a) * r * .92], 'x', { ...k, seg: 8 }); }
    this.add(new THREE.ConeGeometry(r * .5, L * .22, 20).rotateZ(Math.PI / 2), M.black, { ...k, pos: [x - L * 1.02, y, z] });
    this.cyl(r * .88, L * .38, M.copper, [x + L * .26, y, z], 'x', { ...k, seg: 28 }); this.cyl(r * .95, L * .04, M.steel, [x + L * .09, y, z], 'x', { ...k, seg: 28 }); this.cyl(r * .95, L * .04, M.steel, [x + L * .44, y, z], 'x', { ...k, seg: 28 });
    for (const sd of [1, -1]) this.box(L * .06, r * .9, r * .12, M.steel, [x - L * .3, y - r * .9, z + sd * r * .55], k);
    if (o.inlet) { const p = o.inlet; this.tube([p, [(p[0] + x) / 2 + L * .1, (p[1] + y) / 2, (p[2] + z) / 2], [x + .02, y + r * .9, z]], r * .32, M.steel, k); const s = this.cyl(r * .4, r * .25, M.black, p, 'y', { parent: o.parent, kind: 'mech', seg: 16 }); s.userData.joint = true; }
    if (o.outlet) { const p = o.outlet; this.tube([[x - L * 1.08, y, z], [(p[0] + x - L * 1.08) / 2, (p[1] + y) / 2, (p[2] + z) / 2], p], r * .38, M.hot, k); const s = this.cyl(r * .45, r * .2, M.hot, p, o.outAxis || 'x', { parent: o.parent, kind: 'mech', seg: 16 }); s.userData.joint = true; }
    if (o.fuelTo) this.tube([[x - L * .45, y + r, z], [(x + o.fuelTo[0]) / 2, Math.max(y, o.fuelTo[1]) + r * .5, (z + o.fuelTo[2]) / 2], o.fuelTo], r * .06, M.tank, k);
  }
  // Fuel tank: rounded cell with baffle rings, sump and level band. Visible in X ray.
  tank(at, size, o = {}) {
    const M = this.M, k = { kind: 'inner', parent: o.parent }, [lx, ly, lz] = size, rr = Math.min(ly, lz) / 2;
    const g = new THREE.CapsuleGeometry(rr, Math.max(.01, lx - 2 * rr), 6, 20).rotateZ(Math.PI / 2); g.scale(1, 1, lz / ly > 1 ? lz / ly : 1);
    this.add(g, M.tank, { ...k, pos: at });
    for (const f of [-.25, .25]) this.cyl(rr * 1.02, .02, M.steel, [at[0] + f * lx, at[1], at[2]], 'x', { ...k, seg: 20, scale: [1, 1, lz / ly > 1 ? lz / ly : 1] });
    this.cyl(rr * .18, rr * .3, M.steel, [at[0], at[1] - rr, at[2]], 'y', k);
  }
  // gear bay doors cut from the hull skin itself: two halves hinged on the outer edges, flush when shut. fn(s): 0 shut, 1 open
  bayDoors(st, x0, x1, a0, a1, fn, o = {}) {
    const am = (a0 + a1) / 2, xm = (x0 + x1) / 2, dz = o.dz || 0, M = this.M;
    for (const [b0, b1, ha] of [[a0, am, a0], [am, a1, a1]]) { const h = this.surf(st, xm, ha), c = this.surf(st, xm, (b0 + b1) / 2), G = this.group(o.parent, [xm, h.y, h.z + dz]);
      this.add(loftGeo(st, { x0, x1, a0: b0, a1: b1, off: .003, cap: false, seg: 10 }), o.mat || M.body, { parent: G, pos: [-xm, -h.y, -h.z], kind: 'mech' });
      const sg = Math.sign(c.z - h.z) || 1; this.anim(s => { G.rotation.x = sg * (o.swing ?? 1.35) * clamp(fn(s)); }); }
  }
  // augmented reality see through cockpit: a combiner glass in front of each pilot and camera apertures around the airframe
  ar(pilots, cams = []) {
    const cm = this.M.comb || (this.M.comb = new THREE.MeshStandardMaterial({ color: 0x8dffd0, emissive: 0x2bff9e, emissiveIntensity: .7, transparent: true, opacity: .26, roughness: .1, depthWrite: false }));
    for (const [x, y, z, yaw = 0] of pilots) { const G = this.group(null, [x, y, z], [0, yaw, 0]); this.add(new THREE.BoxGeometry(.012, .2, .3), cm, { parent: G, pos: [.46, .8, 0], rot: [0, 0, .28], kind: 'cabin' }); this.box(.02, .02, .3, this.M.dark, [.47, .69, 0], { parent: G, kind: 'cabin' }); }
    for (const c of cams) { this.sph(.045, this.M.dark, c, [1, .6, 1], { kind: 'mech' }).userData.joint = true; }
  }
  nav(tipS, tail) {
    const mk = (c, p) => { const m = this.sph(.07, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 3 }), p, null, { kind: 'fx' }); m.castShadow = false; return m; };
    mk(0x22ff88, tipS); mk(0xff2a3c, [tipS[0], tipS[1], -tipS[2]]); const b = mk(0xffffff, tail);
    this.anim(s => { b.material.emissiveIntensity = (s.t * 1.3 % 1) < .08 ? 9 : .6; });
  }
}
