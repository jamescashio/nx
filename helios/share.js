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
// Where each recorded sound sits in its file: [start, length] in seconds. Made with ElevenLabs sound effects and music.
export const HIT = {"doorO": [0.1, 2.245], "doorC": [2.495, 1.519], "hatchO": [4.164, 1.162], "hatchC": [5.477, 0.339], "gearD": [5.965, 3.257], "gearU": [9.372, 3.332], "kneel": [12.854, 2.365], "mask": [15.369, 1.13], "burst": [16.649, 3.018], "horn": [19.817, 2.102], "ratO": [22.069, 1.626], "ext": [23.845, 3.0], "ice": [26.995, 2.043], "plug": [29.188, 0.93], "bag": [30.267, 0.576], "cover": [30.994, 1.209], "steps": [32.352, 4.486], "chuteR": [36.988, 1.104], "chuteO": [38.242, 0.898], "dog": [39.29, 2.535], "tire": [41.976, 1.504], "reverse": [43.629, 4.713], "swoosh": [48.493, 1.32], "impact": [49.963, 2.146], "down": [52.259, 3.48], "raft": [55.889, 2.463], "zap": [58.502, 1.338]};
export const LOOP = {"servo": [0.1, 3.3], "screw": [3.9, 3.3], "breath": [7.7, 7.3], "dive": [15.5, 6.3], "ratL": [22.3, 5.3], "charge": [28.1, 5.3], "vent": [33.9, 5.3], "liquid": [39.7, 5.3], "shake": [45.5, 4.3]};
// Music: each file holds its loop with a quarter second of itself before and after, so the join is never heard. Value: length of the loop.
export const TRACK = {"theme": 73.84296, "cabin": 93.32202, "safety": 73.84483, "flying": 68.57744};
// Whole songs made with Suno. Each starts and ends softly by itself, so it simply plays again. Value: title, length.
export const SONG = {"theme": ["Rêve Analog", 240.02], "cabin": ["Stargazing at Night", 208.44], "safety": ["Contrôle Espéré", 205.03], "flying": ["Open Sky Arpeggio", 204.02]};
