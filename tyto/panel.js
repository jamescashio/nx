// The curved cabin screen: the same flight display on both halves, with the map and the aircraft's own state between them.
import { TAU, clamp, lerp } from './kit.js';
export const PW = 1680, PH = 378;
const INK = '#eef3fa', MUT = '#aebccd', GOLD = '#e9bd62', GRN = '#5fdc9b', AMB = '#ffb54a', CY = '#7fd0ff', RED = '#ff6a5a', LN = 'rgba(147,163,184,.35)', FN = ' Figtree,Arial,sans-serif', D = Math.PI / 180;
const nf = v => Math.round(v).toLocaleString('en-US'), txt = (c, s, x, y, f, k = INK, a = 'left') => { c.font = f + FN; c.fillStyle = k; c.textAlign = a; c.fillText(s, x, y); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, line = (c, L) => { c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
// ---- the map, drawn once and slid under the aircraft ----
const KM = .115, MS = 980; let base = null;
function mapBase(land, hills) {
  const v = document.createElement('canvas'); v.width = v.height = MS; const c = v.getContext('2d'), P = ([x, z]) => [MS / 2 + x * KM, MS / 2 + z * KM]; c.fillStyle = '#0a2036'; c.fillRect(0, 0, MS, MS);
  const blob = (L, f) => { const q = L.map(P), n = q.length; c.beginPath(); for (let i = 0; i <= n; i++) { const a = q[i % n], b = q[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? c.quadraticCurveTo(...a, ...m) : c.moveTo(...m); } c.fillStyle = f; c.fill(); c.strokeStyle = 'rgba(150,205,190,.55)'; c.lineWidth = 1.6; c.stroke(); };
  blob(land.main, '#1d3a30'); blob(land.far, '#1d3a30'); for (const [x, z, r] of land.isles) { const [X, Y] = P([x, z]); c.beginPath(); c.ellipse(X, Y, r * KM, r * .85 * KM, 0, 0, TAU); c.fillStyle = '#1d3a30'; c.fill(); c.stroke(); }
  for (const [x, z, r] of hills) { const [X, Y] = P([x, z]); for (const k of [1, .62, .3]) { c.beginPath(); c.ellipse(X, Y, r * k * KM, r * .85 * k * KM, 0, 0, TAU); c.fillStyle = 'rgba(166,136,84,.2)'; c.fill(); } }
  { const [a, b] = P([-690, 0]), [e] = P([690, 0]); c.strokeStyle = '#dfe6ef'; c.lineWidth = 7; line(c, [[a, b], [e, b]]); c.strokeStyle = '#20262e'; c.lineWidth = 3; line(c, [[a + 2, b], [e - 2, b]]); }
  for (const [n, x, z] of [['Runway 9', 0, -330], ['Bird colony', -900, 1660], ['City', 350, 2800], ['Bridge', 1700, 1620], ['East island', 2400, 1300]]) { const [X, Y] = P([x, z]); txt(c, n, X, Y, '600 24px', '#dbe5f0', 'center'); }
  return v;
}
// ---- one flight display ----
function pfd(c, x0, d) {
  const T = 14, H = 292, m = T + H / 2; c.lineJoin = 'round';
  { const x = x0 + 102, w = 236; c.save(); rr(c, x, T, w, H, 14); c.clip(); c.translate(x + w / 2, m); c.save(); c.rotate(-d.bank); const y = d.pitch / D * 7, g = c.createLinearGradient(0, y - 260, 0, y + 260); g.addColorStop(0, '#0d3f86'); g.addColorStop(.499, '#4f9be0'); g.addColorStop(.501, '#6b5231'); g.addColorStop(1, '#33260f'); c.fillStyle = g; c.fillRect(-320, y - 520, 640, 1040); c.strokeStyle = '#fff'; c.lineWidth = 3; line(c, [[-320, y], [320, y]]);
    c.lineWidth = 2.4; for (let k = -30; k <= 30; k += 5) { if (!k) continue; const w2 = k % 10 ? 22 : 44, Y = y - k * 7; if (Math.abs(Y) > 118) continue; line(c, [[-w2, Y], [w2, Y]]); if (!(k % 10)) for (const s of [-1, 1]) txt(c, Math.abs(k), s * 62, Y + 7, '600 20px', '#fff', 'center'); }
    c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; for (const a of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) { const q = (a - 90) * D, l = a % 30 ? 8 : 15; line(c, [[126 * Math.cos(q), 126 * Math.sin(q) - 0], [(126 + l) * Math.cos(q), (126 + l) * Math.sin(q)]]); } { c.save(); c.rotate(-d.bank); c.fillStyle = GOLD; c.beginPath(); c.moveTo(0, -124); c.lineTo(-10, -106); c.lineTo(10, -106); c.fill(); c.restore(); }
    if (d.kt > 15) { const Y = clamp((d.pitch - d.climb) / D * 7, -105, 105); c.strokeStyle = GRN; c.lineWidth = 3.4; c.beginPath(); c.arc(0, Y, 9, 0, TAU); c.stroke(); line(c, [[-26, Y], [-9, Y]]); line(c, [[9, Y], [26, Y]]); line(c, [[0, Y - 9], [0, Y - 18]]); }
    for (const [k, w3] of [['#0a0d12', 11], [GOLD, 6]]) { c.strokeStyle = k; c.lineWidth = w3; line(c, [[-86, 0], [-46, 0], [-46, 13]]); line(c, [[86, 0], [46, 0], [46, 13]]); line(c, [[-3, 0], [3, 0]]); } c.restore(); }
  const tape = (x, w, v, k, step, lab, big, side, bands) => { c.save(); rr(c, x, T, w, H, 10); c.clip(); c.fillStyle = '#121a26'; c.fillRect(x, T, w, H); for (const [a, b, q] of bands) { const y0 = clamp(m - (b - v) * k, T, T + H), y1 = clamp(m - (a - v) * k, T, T + H); c.fillStyle = q; c.fillRect(side > 0 ? x + w - 7 : x, y0, 7, y1 - y0); }
    c.strokeStyle = '#aab7c8'; c.lineWidth = 2; for (let q = Math.ceil((v - H / 2 / k) / step) * step; q < v + H / 2 / k; q += step) { if (q < 0) continue; const Y = m - (q - v) * k, L = q % lab === 0, a = side > 0 ? x + w - 8 : x + 8; line(c, [[a, Y], [a - side * (L ? 14 : 8), Y]]); if (L && Math.abs(Y - m) > 33) txt(c, nf(q), side > 0 ? x + w - 27 : x + 26, Y + 8, '500 23px', '#c9d4e2', side > 0 ? 'right' : 'left'); }
    c.restore(); rr(c, x + 1, m - 25, w - 2, 50, 7); c.fillStyle = '#04070b'; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2.6; c.stroke(); txt(c, nf(v), x + w / 2, m + 13, `600 ${big}px`, '#fff', 'center'); };
  tape(x0 + 10, 84, d.kt, 3.4, 5, 10, 40, 1, d.air ? [[0, d.stall, RED], [d.stall, d.stall * 1.15, AMB], [d.stall * 1.15, 145, GRN]] : []); tape(x0 + 346, 98, d.ft, .46, 20, 100, 33, -1, [[-500, 0, '#8a6a3c']]);
  { const x = x0 + 102, w = 236, y = 316, h = 48; c.save(); rr(c, x, y, w, h, 9); c.clip(); c.fillStyle = '#121a26'; c.fillRect(x, y, w, h); for (let k = Math.ceil((d.hdg - 28) / 5) * 5; k < d.hdg + 28; k += 5) { const X = x + w / 2 + (k - d.hdg) * 4.4, q = (k + 720) % 360; c.strokeStyle = '#aab7c8'; c.lineWidth = 2; line(c, [[X, y], [X, y + (k % 10 ? 6 : 11)]]); if (!(k % 30)) txt(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[q] || q / 10, X, y + 35, '600 22px', '#c9d4e2', 'center'); } c.fillStyle = '#04070b'; c.fillRect(x + w / 2 - 34, y + 9, 68, h); txt(c, String(Math.round(d.hdg) % 360).padStart(3, '0') + '°', x + w / 2 + 3, y + 38, '600 27px', GOLD, 'center'); c.restore(); }
  txt(c, 'knots', x0 + 52, 334, '500 21px', MUT, 'center'); txt(c, nf(d.kt * 1.852) + ' km/h', x0 + 52, 359, '500 20px', MUT, 'center'); txt(c, 'feet', x0 + 395, 334, '500 21px', MUT, 'center'); txt(c, nf(d.ft * .3048) + ' m', x0 + 395, 359, '500 20px', MUT, 'center');
}
function map(c, x, w, d) {
  if (!base && d.land) base = mapBase(d.land, d.hills); const T = 14, H = 350, X = x + w / 2, Y = T + H * .54; c.save(); rr(c, x, T, w, H, 14); c.clip(); c.fillStyle = '#0a2036'; c.fillRect(x, T, w, H);
  if (base) c.drawImage(base, X - MS / 2 - d.x * KM, Y - MS / 2 - d.z * KM); else { c.fillStyle = '#1d3a30'; c.fillRect(x, T, w, H); const a = X + (-690 - d.x) * KM, b = X + (690 - d.x) * KM, y = Y - d.z * KM; c.strokeStyle = '#dfe6ef'; c.lineWidth = 7; line(c, [[a, y], [b, y]]); c.strokeStyle = '#20262e'; c.lineWidth = 3; line(c, [[a + 2, y], [b - 2, y]]); txt(c, 'Runway 9', (a + b) / 2, y - 32, '600 24px', '#dbe5f0', 'center'); }
  c.strokeStyle = 'rgba(127,208,255,.5)'; c.lineWidth = 1.8; c.setLineDash([7, 8]); for (const n of [.5, 1]) { c.beginPath(); c.arc(X, Y, n * 1852 * KM, 0, TAU); c.stroke(); } c.setLineDash([]); txt(c, '0.5 nm', X + 4, Y - 926 * KM - 7, '600 23px', CY, 'left');
  if (d.path?.length > 1) { c.strokeStyle = '#e07be0'; c.lineWidth = 4; line(c, d.path.map(q => [X + (q[0] - d.x) * KM, Y + (q[1] - d.z) * KM])); }
  c.save(); c.translate(X, Y); c.rotate(d.hdg * D); c.beginPath(); for (const [a, b] of [[0, -20], [27, 9], [16, 9], [7, 3], [0, 10], [-7, 3], [-16, 9], [-27, 9]]) c.lineTo(a, b); c.closePath(); c.fillStyle = GOLD; c.strokeStyle = '#04070b'; c.lineWidth = 3; c.stroke(); c.fill(); c.restore();
  { c.save(); c.translate(x + w - 30, T + 36); c.fillStyle = 'rgba(4,7,11,.65)'; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(0, -17); c.lineTo(7, -5); c.lineTo(-7, -5); c.fill(); txt(c, 'N', 0, 13, '600 19px', INK, 'center'); c.restore(); }
  c.restore(); c.strokeStyle = LN; c.lineWidth = 1.5; rr(c, x, T, w, H, 14); c.stroke();
}
function state(c, x, w, d) {
  const box = (X, y, W, h) => { rr(c, X, y, W, h, 11); c.fillStyle = '#101824'; c.fill(); };
  box(x, 14, w, 126); txt(c, 'Fan pull, %', x + 14, 43, '500 25px', MUT); txt(c, nf(d.kw) + ' kW', x + w - 14, 43, '600 28px', INK, 'right');
  for (let i = 0; i < 6; i++) { const X = x + 36 + i * (w - 72) / 5, Y = 97, r = 24; c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#26344a'; c.beginPath(); c.arc(X, Y, r, .75 * Math.PI, 2.25 * Math.PI); c.stroke(); const p = clamp(d.fan); if (p > .004) { c.strokeStyle = p > .85 ? AMB : GRN; c.beginPath(); c.arc(X, Y, r, .75 * Math.PI, lerp(.75, 2.25, p) * Math.PI); c.stroke(); } c.lineCap = 'butt'; txt(c, nf(p * 100), X, Y + 9, '600 25px', INK, 'center'); }
  box(x, 150, w, 92); txt(c, 'Battery', x + 14, 179, '500 25px', MUT); txt(c, nf(d.nm) + ' nm left', x + w - 14, 179, '600 28px', INK, 'right'); { const b = w - 118, k = d.soc / 100, y = 194; rr(c, x + 14, y, b, 34, 8); c.fillStyle = '#26344a'; c.fill(); rr(c, x + 14, y, Math.max(16, b * k), 34, 8); c.fillStyle = k < .2 ? RED : k < .35 ? AMB : '#3fb77e'; c.fill(); txt(c, nf(d.soc) + '%', x + w - 14, y + 28, '600 34px', GRN, 'right'); }
  const g = 8, tw = (w - g) / 2; d.tiles.forEach(([a, b, k], i) => { const X = x + (i % 2) * (tw + g), y = 252 + (i >> 1) * 58; box(X, y, tw, 54); txt(c, a, X + 12, y + 21, '500 20px', MUT); txt(c, b, X + 12, y + 46, '600 26px', k ? { g: GRN, c: CY, a: AMB }[k] : INK); });
}
let half = null;
export function drawPanel(c, d) {
  c.fillStyle = '#05080d'; c.fillRect(0, 0, PW, PH); pfd(c, 8, d); half ??= Object.assign(document.createElement('canvas'), { width: 460, height: PH }); { const h = half.getContext('2d'); h.clearRect(0, 0, 460, PH); h.drawImage(c.canvas, 0, 0, 460, PH, 0, 0, 460, PH); c.drawImage(half, PW - 464, 0); }
  map(c, 478, 356, d); state(c, 850, 356, d);
}
