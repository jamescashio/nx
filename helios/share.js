// Share this view: one short code of letters, digits and hyphens, because that is all an artifact link carries after the #.
// view - version and pack - page - paint - seat color - stitch color and pattern - surface and open doors - camera - scene (only while one plays)
const b36 = (n, w) => Math.max(0, Math.min(36 ** w - 1, Math.round(n))).toString(36).padStart(w, '0'), TAU = Math.PI * 2;
export const sceneKey = n => { let h = 5381; for (const c of n) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return b36(h % 36 ** 5, 5); };
const RNG = [[0, 1000], [2, 1000], [0, 50], [40, 400], [20, 400], [40, 400]];   // offset and steps for yaw, pitch, distance, x, y, z
export const packCam = c => c.map((v, i) => b36(((i ? v : ((v % TAU) + TAU) % TAU) + RNG[i][0]) * RNG[i][1], 3)).join('');
export const readCam = s => RNG.map(([o, k], i) => parseInt(s.slice(i * 3, i * 3 + 3), 36) / k - o);
export const code = v => ['view', v.ver + v.pack, v.mode, v.paint, v.trim, v.stitch + '0' + v.sew, 's' + v.skin + 'd' + v.doors.toString(36), v.view.toString(36) + v.seat + packCam(v.cam), ...(v.scene ? [sceneKey(v.scene)] : [])].join('-');
export function read(h) {
  const m = /^view-(bat|gen)(\d+)-([a-z]+)-([a-z]+)-([a-z]+)-([a-z]+)0([a-z]+)-s(\d)d([a-z0-9]+)-([a-z0-9])(\d)([a-z0-9]{18})(?:-([a-z0-9]{5}))?$/.exec(h || ''); if (!m) return null;
  return { ver: m[1], pack: +m[2], mode: m[3], paint: m[4], trim: m[5], stitch: m[6], sew: m[7], skin: +m[8], doors: parseInt(m[9], 36), view: parseInt(m[10], 36), seat: +m[11], cam: readCam(m[12]), key: m[13] };
}
