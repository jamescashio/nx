// cAshIo AI brand artwork: the wordmark and the C icon from cashio.us, as paths that the page, the paint and the metal badges all share.
// Platinum letters, laser red A, electric blue I. The icon has red on top and blue below.
import { THREE } from './kit.js';
export const CB = { plat: '#E2E6EE', pearl: '#F5F5F7', lo: '#A9B2BF', red: '#FF3D55', blue: '#3578FF', deep: '#0D1017', graphite: '#111217' };
const L = { c: 'M59 28H30C16 28 8 36 8 47S16 66 30 66H59V57H31C22 57 18 54 18 47S22 37 31 37H59Z', A: 'M88 12H100L126 66H115L109 53H79L73 66H62ZM94 23L83 44H105Z', s: 'M177 28H143C131 28 126 33 126 40S131 51 142 51H161C166 51 168 52 168 55S166 58 161 58H128V66H162C173 66 178 61 178 54S173 43 162 43H143C138 43 136 42 136 39S138 36 143 36H177Z', h: 'M189 12H199V32C203 29 208 28 215 28C229 28 235 35 235 47V66H225V47C225 40 221 37 214 37C204 37 199 41 199 48V66H189Z', I: 'M245 12H276V21H266V57H276V66H245V57H256V21H245Z', o: 'M313 28C296 28 286 34 286 47S296 66 313 66S340 60 340 47S330 28 313 28ZM313 37C325 37 330 40 330 47S325 57 313 57S296 54 296 47S301 37 313 37Z' };
const ICON = { c: 'M54 11H31C16 11 7 20 7 32S16 53 31 53H54L47 42H31C23 42 18 38 18 32S23 22 31 22H47Z', r: 'M41 11H54L47 22H34Z', b: 'M34 42H47L54 53H41Z' };
// the word runs 8..340 across and 12..66 down; with "AI" after it, to 475
const X0 = 8, Y0 = 12, WW = 332, HH = 54, WA = 467;
export const ASPECT = WW / HH, ASPECT_AI = WA / HH;
const P2 = {}, path = d => P2[d] ??= new Path2D(d);
const plat = (c, a, y0, y1) => { if (a) return a; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, CB.pearl); g.addColorStop(.48, CB.plat); g.addColorStop(1, CB.lo); return g; };
// draws the wordmark with its top left corner at x, y and width w. part: 'ink' only the platinum letters, 'col' only the colored two
export function word(c, x, y, w, { ink, ai = false, part, red = CB.red, blue = CB.blue } = {}) {
  const k = w / (ai ? WA : WW); c.save(); c.translate(x, y); c.scale(k, k); c.translate(-X0, -Y0); const f = plat(c, ink, Y0, 66);
  if (part !== 'col') { c.fillStyle = f; for (const q of ['c', 's', 'h', 'o']) c.fill(path(L[q]), 'evenodd'); if (ai) { c.save(); c.translate(310, 0); c.fill(path(L.A), 'evenodd'); c.translate(-111, 0); c.fill(path(L.I)); c.restore(); } }
  if (part !== 'ink') { c.fillStyle = red; c.fill(path(L.A), 'evenodd'); c.fillStyle = blue; c.fill(path(L.I)); }
  c.restore(); return w / (ai ? ASPECT_AI : ASPECT);
}
export function icon(c, x, y, s, { ink, tile } = {}) { const k = s / 64; c.save(); c.translate(x, y); c.scale(k, k); if (tile) { c.fillStyle = tile; c.beginPath(); c.roundRect(0, 0, 64, 64, 14); c.fill(); } c.fillStyle = plat(c, ink, 11, 53); c.fill(path(ICON.c)); c.fillStyle = CB.red; c.fill(path(ICON.r)); c.fillStyle = CB.blue; c.fill(path(ICON.b)); c.restore(); }
// the same letters as solid shapes, for badges you could run a finger over
function shapes(d, k, ox, oy) { const T = d.match(/[MLHVCSZ]|-?\d+(?:\.\d+)?/g), out = []; let i = 0, cmd = '', x = 0, y = 0, cx = 0, cy = 0, s = null; const n = () => +T[i++];
  while (i < T.length) { if (/[A-Z]/.test(T[i])) cmd = T[i++]; if (cmd === 'Z') continue; if (cmd === 'M') { out.push(s = new THREE.Path()); s.moveTo(x = n(), y = n()); cmd = 'L'; } else if (cmd === 'L') { x = n(); y = n(); s.lineTo(x, y); } else if (cmd === 'H') s.lineTo(x = n(), y); else if (cmd === 'V') s.lineTo(x, y = n()); else { let a = 2 * x - cx, b = 2 * y - cy; if (cmd === 'C') { a = n(); b = n(); } cx = n(); cy = n(); x = n(); y = n(); s.bezierCurveTo(a, b, cx, cy, x, y); continue; } cx = x; cy = y; }
  const pts = out.map(p => p.getPoints(6).map(v => new THREE.Vector2((v.x - ox) * k, (oy - v.y) * k))), sh = new THREE.Shape(pts[0]); for (const h of pts.slice(1)) sh.holes.push(new THREE.Path(h)); return sh; }
// returns [[geometry, 'plat' | 'red' | 'blue'], ...] centered, width w, standing h proud, reading along +x with +y up
export function wordGeo(w, h, isIcon) { const D = isIcon ? [[ICON.c, 'plat', 1], [ICON.r, 'red', 1.15], [ICON.b, 'blue', 1.15]] : ['c', 'A', 's', 'h', 'I', 'o'].map(q => [L[q], q === 'A' ? 'red' : q === 'I' ? 'blue' : 'plat', 1]), k = w / (isIcon ? 47 : WW), b = Math.min(h * .35, k * .8), [ox, oy] = isIcon ? [30.5, 32] : [X0 + WW / 2, Y0 + HH / 2];
  return D.map(([d, n, t]) => [new THREE.ExtrudeGeometry(shapes(d, k, ox, oy), { depth: h * t - b, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, curveSegments: 1 }), n]); }
// his sculpted signature, loaded once and handed to whoever asks
let sig = null; const wait = []; export function signature(fn) { if (sig?.complete && sig.naturalWidth) return fn(sig); wait.push(fn); if (sig) return; sig = new Image(); sig.onload = () => { for (const f of wait.splice(0)) f(sig); }; sig.src = 'cashio.webp'; }
