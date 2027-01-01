// Scroll the flight line: the camera walks past the aircraft while the sky runs from sunset to morning. Uses fleet.js for the drawing.
import { T, craft, TIMES, SKYU, U, skyMat, envMat, rampMat, names, lamp, clamp, mix, ss, V3, RAMP, lite } from './fleet.js';
const NX = window.NX || { on: true, watch() {} }, R = document.documentElement, run = document.querySelector('.run'), hero = document.querySelector('.hero'), PI = Math.PI;
const cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true');
const GL = { antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !window.nxForce, alpha: false };

// where each one stands on the ramp (metres, camera at the origin looking down the ramp), its heading, scale and painted name
const clamp2 = (v, a, b) => v < a ? a : v > b ? b : v;
const CAMY = 6.9, F = 3528, SPOT = {
  zephyr: { p: [-4.6, -39.5], yaw: -.42, s: 1, label: [-5.6, -33.4, 7.2, .0] },
  helios: { p: [2.2, -69], yaw: -.36, s: 1, label: [-0.2, -60.6, 8.6, .0] },
  tyto: { p: [-15.2, -63], yaw: -.62, s: 1, label: [-18.4, -54.5, 7.6, .0] },
  orion: { p: [-29, -150], yaw: -.30, s: .3048, label: [-31, -128, 21, .0] },
  talos: { p: [16.2, -97], yaw: -.5, s: 1, label: [15.0, -87, 7.8, .0] },
  chiron: { p: [11.8, -48.5], yaw: -2.62, s: 1, label: [12.4, -40.4, 7.6, .0] } };
const ORDER = ['zephyr', 'helios', 'tyto', 'orion', 'talos', 'chiron'], LIST = ['zephyr', 'helios', 'tyto', 'orion', 'talos', 'chiron'];
// each stop: camera angle from the nose (degrees), how far it swings, height, distance and aim, all in aircraft lengths; side = where the words go
const STOP = {
  zephyr: { a: [30, 74], h: [.12, .27], d: [1.58, 1.50], aim: [.0, .44], fov: 33 },
  helios: { a: [-8, -43], h: [.20, .15], d: [1.16, 1.10], aim: [.06, .46], fov: 33 },
  tyto: { a: [46, 4], h: [.22, .34], d: [1.44, 1.36], aim: [0, .5], fov: 33 },
  orion: { a: [-56, -20], h: [.05, .075], d: [1.10, .98], aim: [.02, .50], fov: 40 },
  talos: { a: [38, 92], h: [.20, .32], d: [1.85, 1.85], aim: [0, .56], fov: 33 },
  chiron: { a: [-34, -76], h: [.16, .20], d: [1.40, 1.34], aim: [.0, .50], fov: 33 } };
// one more aircraft can join from its own page. Everything below counts the aircraft in ORDER
const NEW = window.NX7?.k; if (NEW) { SPOT[NEW] = NX7.line.spot; STOP[NEW] = NX7.line.stop; ORDER.push(NEW); LIST.push(NEW); }
const K = ORDER.length, X = K - 6;
const TOD = [[0, 0], [.45, 0], [1, .3], [2, 1], [2.75, 1.7], [3, 2], [3.4, 2], [4, 3], [5, 3.5], [6, 4], ...(X ? [[6 + X, 4]] : []), [6.6 + X, 4], [7 + X, 3.25], [8 + X, 3.1]];

let ren, scene, cam, mir, refl, sky, ramp, rampM, env, envScene, pm, envRT, sunL, hemi, cabin, fill, fleet = {}, ready = false, P = 0, Pw = 0, time = 0, drag = { x: 0, y: 0, tx: 0, ty: 0 }, dpr = 1, W = 1, H = 1, live = true, lastTod = -9, vis = true, lights = [], glows = [], small = false, q = 1;
const curve = (K, p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const [a, va] = K[i], [b, vb] = K[i + 1]; return mix(va, vb, ss(a, b, clamp(p, a, b))); };
const C = {}; for (const k of ['hor', 'mid', 'zen', 'glow', 'lit', 'shd', 'sc', 'gnd']) C[k] = new T.Color(); const Cs = V3(0, 0, 0); let Cn = {};
function setTime(td) {
  const i = Math.min(3, Math.floor(td)), f = td - i, a = TIMES[i], b = TIMES[i + 1]; for (const k in C) { C[k].copy(a[k]).lerp(b[k], f); if (SKYU[k]) SKYU[k].value.copy(C[k]); }
  Cs.copy(a.sun).lerp(b.sun, f).normalize(); SKYU.sun.value.copy(Cs); for (const k of ['si', 'amb', 'star', 'ex', 'gk']) Cn[k] = mix(a[k], b[k], f); SKYU.star.value = Cn.star; SKYU.gk.value = Cn.gk;
  sunL.color.copy(C.sc); sunL.intensity = Cn.si; sunL.position.copy(Cs).multiplyScalar(50); sunL.position.y = Math.max(sunL.position.y, 9); hemi.color.copy(C.zen).lerp(C.mid, .5); hemi.groundColor.copy(C.gnd); hemi.intensity = Cn.amb * .35; ren.toneMappingExposure = Cn.ex; fill.intensity = mix(1.5, 1.35, Cn.star); fill.position.set(-14, 22, 30); rampM.uniforms.amb.value = Cn.amb; U.nite.value = Cn.star; U.glow.value = mix(.9, 1.5, Cn.star);
}
function bakeEnv(td) { if (Math.abs(td - lastTod) < .035 && envRT) return; lastTod = td; const old = envRT; envRT = pm.fromScene(envScene, 0, .1, 100); scene.environment = envRT.texture; if (old) old.dispose(); }

// ---------- where everything is at scroll position p ----------
const tmp = V3(0, 0, 0), Y = V3(0, 1, 0);
function pose(c, i, p) {  // i = 1..K stop number; the aircraft leaves once the camera moves on
  const s = SPOT[c.name], fwd = V3(Math.cos(s.yaw), 0, -Math.sin(s.yaw)), r = c.root; let k = clamp((p - i - .42) / .95); r.position.set(s.p[0], 0, s.p[1]); r.rotation.set(0, s.yaw, 0, 'YXZ'); c.body.rotation.set(0, 0, 0); let pitch = 0, roll = 0; const v = c.name === 'talos' || c.name === 'chiron';
  if (v) { const lift = ss(i - .42, i + .30, p); r.position.y += lift * (c.name === 'talos' ? 1.9 : 1.15) * (1 + .03 * Math.sin(time * 1.3)); roll = .012 * Math.sin(time * .9) * lift; pitch = .01 * Math.sin(time * .7) * lift; }
  if (k > 0) { const e = k * k, L = c.size.x; if (v) { r.position.addScaledVector(fwd, e * 190); r.position.y += ss(0, .7, k) * 26 + e * 40; pitch -= .20 * ss(0, .3, k) * (1 - .4 * k); roll += .16 * ss(.25, .7, k); r.rotation.y += .5 * ss(.2, 1, k); }
    else { const u = ss(.26, 1, k); r.position.addScaledVector(fwd, e * (230 + L * 3) * (c.name === NEW ? 2.3 : 1)); r.position.y += u * u * (62 + L); pitch += .24 * ss(.22, .45, k) * (1 - .25 * k); if (c.name === 'zephyr') roll += ss(.45, .95, k) * PI * 2; } }
  r.rotation.z = pitch; r.rotation.x = roll; c.power = k > 0 ? 1 : ss(i + .10, i + .36, p); c.gone = k >= 1; r.visible = !c.gone;
}
// the closing shot: all of them together above the clouds
const FORM = { helios: [11, 0, 0], zephyr: [9, 1.4, -14], tyto: [2, -.6, 18.5], chiron: [-8, .6, 27], talos: [-3, -1.2, -28], orion: [-25, -3.5, 1], ...(NEW ? { [NEW]: NX7.line.form } : {}) };
function haul(p) { const t = fleet.truck; if (!t) return; const s = SPOT.orion, k = p < 1.5 ? 1 : ss(3.62, 4.18, p), x = (k - 1) * 74; t.root.visible = p < 6.78 + X && (p < 1.5 || p > 3.5); t.root.position.set(s.p[0] + Math.cos(s.yaw) * x, 0, s.p[1] - Math.sin(s.yaw) * x); t.root.rotation.set(0, s.yaw, 0); }
function form(c, u) { const f = FORM[c.name], t = time; c.root.visible = true; c.root.position.set(f[0] + 1.2 * Math.sin(t * .31 + f[2]), 900 + f[1] + .5 * Math.sin(t * .5 + f[0]), f[2] + .6 * Math.cos(t * .37 + f[0])); c.root.rotation.set(.03 * Math.sin(t * .41 + f[2]) + (c.name === 'zephyr' ? PI * 2 * ss(.42, .74, u) : 0), 0, .02 * Math.sin(t * .33 + f[0]), 'YXZ'); c.power = 1; c.gone = false; }

const cA = { pos: V3(0, 0, 0), aim: V3(0, 0, 0), fov: 24, sx: 0, sy: 0 }, cB = { pos: V3(0, 0, 0), aim: V3(0, 0, 0), fov: 24, sx: 0, sy: 0 };
function heroCam(o) {
  if (small) { o.pos.set(1.5, 5.2, 6); o.aim.set(-1.5, 5.9, -60); o.fov = 44; o.sx = 0; o.sy = .40; return o; }
  const k = Math.max(W / 3400, H / 1500), f = F * k; o.fov = 2 * Math.atan(H / 2 / f) * 180 / PI; const ox = (3400 * k - W) * .49 + W / 2 - 1700 * k, oy = (1500 * k - H) + H / 2 - 750 * k; o.sx = 2 * ox / W; o.sy = -2 * oy / H; o.pos.set(0, CAMY, 0); o.aim.set(0, CAMY - Math.tan(Math.atan(67 / F)) * 100, -100); return o;
}
function stopCam(o, i, p) {
  const n = ORDER[i - 1], s = STOP[n], c = fleet[n], sp = SPOT[n], L = c ? Math.max(c.size.x, c.size.z * .8) : 10, u = clamp((p - i + .5) / 1), a = mix(s.a[0], s.a[1], u) * PI / 180, h = c ? c.size.y : 3; const far = small ? 1.75 : 1, d = mix(s.d[0], s.d[1], u) * L * far, yaw = sp.yaw + a;
  const x = sp.p[0], z = sp.p[1], up = c ? c.root.position.y * (c.name === 'talos' || c.name === 'chiron' ? clamp(1 - (p - i - .42) / .2) : 0) : 0; o.pos.set(x + Math.cos(yaw) * d, Math.max(.75, mix(s.h[0], s.h[1], u) * L + (n === 'talos' ? 1.2 : 0)), z - Math.sin(yaw) * d); o.aim.set(x + Math.cos(sp.yaw) * s.aim[0] * L, h * s.aim[1] + up * .8, z - Math.sin(sp.yaw) * s.aim[0] * L); o.fov = small ? s.fov * 1.05 : s.fov * Math.max(1, 1.5 / Math.max(.8, W / H)); o.sx = small ? 0 : -.07; o.sy = small ? -.20 : -.17; return o;
}
function lastCam(o, u) { const a = mix(-.72, .40, u * u * (3 - 2 * u) * .6 + u * .4), d = (small ? 122 : 65 * Math.max(1, 1.55 / (W / H))) * mix(1.04, .94, u); o.pos.set(-8 + Math.cos(a) * d, 900 + mix(20, 10, u), Math.sin(a) * d); o.aim.set(-9, 902.5, 0); o.fov = small ? 46 : 33; o.sx = 0; o.sy = small ? -.16 : -.22; return o; }
const dA = V3(0, 0, 0), dB = V3(0, 0, 0);
// turn the head rather than the target, so the horizon stays in the picture between stops
const lerpCam = (a, b, w, arc) => { dA.copy(a.aim).sub(a.pos); dB.copy(b.aim).sub(b.pos); const la = dA.length(), lb = dB.length(), pa = Math.asin(dA.y / la), pb = Math.asin(dB.y / lb), ya = Math.atan2(dA.z, dA.x); let dy = Math.atan2(dB.z, dB.x) - ya; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const y = ya + dy * w, pt = mix(pa, pb, w), L = mix(la, lb, w);
  a.pos.lerp(b.pos, w); a.pos.y += arc * Math.sin(PI * w); a.aim.set(a.pos.x + Math.cos(y) * Math.cos(pt) * L, a.pos.y + Math.sin(pt) * L, a.pos.z + Math.sin(y) * Math.cos(pt) * L); for (const k of ['fov', 'sx', 'sy']) a[k] = mix(a[k], b[k], w); return a; };
function place(p) {
  const high = p > 6.78 + X; SKYU.tree.value = high ? 0 : 1; ramp.visible = !high; for (const l of lights) l.visible = !high;
  LIST.forEach((n, i) => { const c = fleet[n]; if (c) high ? form(c, clamp((p - 6.78 - X) / 1.22)) : pose(c, i + 1, p); });
  const all = 1 - ss(.45, .8, p); LIST.forEach((n, i) => { rampM.uniforms.na.value[i] = Math.max(all, 1 - ss(.45, .7, Math.abs(p - ORDER.indexOf(n) - 1))); });
  haul(p); let o; if (high) o = lastCam(cA, clamp((p - 6.78 - X) / 1.22)); else { const i = clamp(Math.floor(p + .5), 0, K); if (i === 0 || p < .82) { heroCam(cA); const b = stopCam(cB, 1, Math.max(p, .5)); o = lerpCam(cA, b, ss(.16, .82, p), 1.2); } else { const j = Math.floor(p), f = p - j; if (j >= 1 && f > .40 && j < K) { stopCam(cA, j, p); stopCam(cB, j + 1, p); o = lerpCam(cA, cB, ss(.44, .88, f), j === 3 ? 9 : j === 4 ? 12 : 2.2); } else o = stopCam(cA, Math.max(1, f > .9 ? Math.min(K, j + 1) : j), p); } const e = fleet[ORDER[K - 1]]; if (p > 6.4 + X && e) { const c = e.root.position, w = ss(6.4 + X, 6.6 + X, p); o.pos.y += ss(6.42 + X, 6.8 + X, p) * 16; o.aim.lerp(tmp.set(c.x, c.y + 1.5, c.z), w); o.fov = mix(o.fov, o.fov * .62, ss(6.42 + X, 6.78 + X, p)); o.sx *= 1 - w; } }
  if (!high) for (const n of LIST) { const c = fleet[n]; if (c && c.root.visible && p > .3 && !(Math.abs(p - ORDER.indexOf(n) - 1) < .5) && c.root.position.distanceTo(o.pos) < Math.max(c.size.x, c.size.z) * .82) c.root.visible = false; if (small && c && c.root.visible && p > .6 && p < 6.6 + X) { const s = fleet[ORDER[clamp(Math.round(p), 1, K) - 1]]; if (s && s !== c && n !== 'orion' && c.root.position.distanceTo(o.pos) < s.root.position.distanceTo(o.pos) * 1.05) c.root.visible = false; } }
  // look around by dragging; a little drift with the mouse
  const dx = drag.x, dy = drag.y; if (dx || dy) { tmp.copy(o.pos).sub(o.aim); tmp.applyAxisAngle(Y, -dx * 1.9); const rr = tmp.length(), e = clamp(Math.asin(tmp.y / rr) + dy * .8, high ? -.4 : .02, 1.2), xz = Math.hypot(tmp.x, tmp.z) || 1; tmp.set(tmp.x / xz * Math.cos(e) * rr, Math.sin(e) * rr, tmp.z / xz * Math.cos(e) * rr); o.pos.copy(o.aim).add(tmp); if (!high) o.pos.y = Math.max(.6, o.pos.y); }
  // on a narrow screen the first view crops its sides: slide the painted names in, so TYTO and TALOS stay whole
  if (rampM) { const hv = !small && !high && p < .9, th = Math.tan(o.fov * PI / 360) * W / H, kn = 1 - ss(.30, .86, p); LIST.forEach((n, i) => { const l = SPOT[n].label, v = rampM.uniforms.nm.value[i], out = hv && Math.abs(l[0] / -l[1] / th - o.sx) + l[2] * .27 / -l[1] / th > .97, z = -l[1] - (out && n === 'talos' ? 8 : 0), m = l[2] * .27; v.x = out ? mix(l[0], clamp2(l[0], (o.sx - .97) * th * z + m, (o.sx + .97) * th * z - m), kn) : l[0]; v.y = out ? mix(l[1], -z, kn) : l[1]; }); }
  cam.position.copy(o.pos); cam.up.set(0, 1, 0); cam.lookAt(o.aim); cam.fov = o.fov; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] += o.sx; cam.projectionMatrix.elements[9] += o.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  const td = curve(TOD, p); setTime(td); bakeEnv(td); return p;
}
function parts(dt) {
  for (const n in fleet) { const c = fleet[n]; c.pw = mix(c.pw || 0, c.power, 1 - Math.exp(-dt * (c.power > .99 ? 4 : 1.8))); if (c.pw < .004 && !c.power) c.pw = 0; for (const s of c.spins) { s.th = (s.th || 0) + s.w * c.pw * dt; s.g.quaternion.setFromAxisAngle(s.ax, s.th); s.disc.material.opacity = ss(.35, 1, c.pw) * (s.kind === 'rotor' ? .30 : .55); s.disc.visible = c.pw > .3; } }
  const nt = U.nite.value; for (const g of glows) { const on = g.c.root.visible; g.m.visible = on; if (!on) continue; let k = g.k === 'strobe' ? (((time * .8 + g.o) % 1) < .06 ? 1 : 0) : g.k === 'beacon' ? Math.pow(.5 + .5 * Math.sin(time * 4 + g.o * 6), 6) : mix(.55, 1, nt); g.m.material.opacity = k * mix(.75, 1, nt); }
  const i = clamp(Math.round(P), 1, K), c = fleet[ORDER[i - 1]]; if (c) { const s = SPOT[c.name], f = c.name === 'helios' ? 1.3 : c.name === 'chiron' ? 1.6 : c.name === NEW ? 2.4 : 0; cabin.position.set(s.p[0] + Math.cos(s.yaw) * f, c.root.position.y + c.size.y * .52, s.p[1] - Math.sin(s.yaw) * f); cabin.intensity = (c.name === 'helios' ? 16 : 5) * ss(.6, 1.6, curve(TOD, P)) * (1 - ss(2.9, 3.4, curve(TOD, P))) * (1 - ss(.35, .6, Math.abs(P - i))); }
}
const cl = [], tm = new T.Matrix4(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function draw() {
  const hi = !ramp.visible; sky.position.copy(cam.position);
  if (!hi) {
    LIST.forEach((n, i) => { const c = fleet[n], u = rampM.uniforms; if (!c || c.gone) { u.cs.value[i].set(1e5, 1e5, 1, 1); return; } const y = c.root.position.y, a = c.root.rotation.y, k = 1 + y * .1; u.cs.value[i].set(c.root.position.x, c.root.position.z, c.size.x * .5 * k * (y > 14 ? .001 : 1), c.size.z * (n === 'talos' ? .2 : n === 'tyto' ? .36 : .24) * k); u.ch.value[i].set(Math.cos(a), Math.sin(a)); });
    mir.position.set(cam.position.x, -cam.position.y, cam.position.z); tmp.set(0, 0, -1).applyQuaternion(cam.quaternion); tmp.y *= -1; mir.up.set(0, 1, 0); mir.lookAt(tmp.add(mir.position)); mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrix.elements[9] *= -1; mir.projectionMatrixInverse.copy(mir.projectionMatrix).invert(); mir.updateMatrixWorld(); mir.matrixWorldInverse.copy(mir.matrixWorld).invert();
    rampM.uniforms.TM.value.copy(bias).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse); rampM.uniforms.cam.value.copy(cam.position);
    ramp.visible = false; const tmo = ren.toneMapping; ren.toneMapping = T.NoToneMapping; sky.position.copy(mir.position); ren.setRenderTarget(refl); ren.render(scene, mir); ren.setRenderTarget(null); ren.toneMapping = tmo; ramp.visible = true; sky.position.copy(cam.position);
  }
  ren.render(scene, cam);
}
function size() { W = hero.clientWidth || innerWidth; H = hero.clientHeight || innerHeight; small = W < 700 || W / H < .8; const pr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75) * q * Math.min(1, Math.sqrt(5.2e6 / (W * H * Math.min(devicePixelRatio || 1, 1.75) ** 2))); ren.setPixelRatio(pr); ren.setSize(W, H, false); const s = (small ? .5 : .6) * pr; refl.setSize(Math.max(64, W * s | 0), Math.max(64, H * s | 0)); }

export async function start(onProgress) {
  lite(Math.min(innerWidth, innerHeight) < 600);
  ren = new T.WebGLRenderer({ canvas: cv, ...GL }); const dbg = ren.getContext().getExtension('WEBGL_debug_renderer_info'), who = dbg ? String(ren.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : ''; if (!window.nxForce && /swiftshader|llvmpipe|basic render|software/i.test(who)) { ren.dispose(); throw new Error('software'); }
  ren.toneMapping = T.ACESFilmicToneMapping; ren.outputColorSpace = T.SRGBColorSpace; ren.info.autoReset = false; scene = new T.Scene(); cam = new T.PerspectiveCamera(24, 1, .25, 1400); mir = new T.PerspectiveCamera(24, 1, .25, 1400); refl = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, samples: 2 }); size();
  sky = new T.Mesh(new T.SphereGeometry(900, 48, 32), skyMat()); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(50, 48, 32), envMat())); pm = new T.PMREMGenerator(ren);
  sunL = new T.DirectionalLight('#fff', 1); hemi = new T.HemisphereLight('#fff', '#000', 1); fill = new T.DirectionalLight('#dfe9ff', 1); cabin = new T.PointLight('#ffd6a0', 0, 7, 1.7); scene.add(sunL, sunL.target, hemi, cabin, fill, fill.target);
  try { await document.fonts.load('600 200px Archivo'); } catch (e) {}
  const nm = LIST.map(n => { const l = SPOT[n].label; return new T.Vector4(l[0], l[1], l[2], l[3]); }); rampM = rampMat(refl.texture, new T.Matrix4(), names(LIST.map(n => ({ helios: 'PEGASUS', orion: 'PELICAN' })[n] || n.toUpperCase())), nm); ramp = new T.Mesh(new T.PlaneGeometry(RAMP.size * 4, RAMP.size * 4).rotateX(-PI / 2), rampM); ramp.position.z = -60; scene.add(ramp);
  for (const [z, n, gap, col, sz] of [[-96, 9, 13, '#5b8dff', 1.15], [-188, 25, 12, '#ffd59a', 1.5]]) for (let i = 0; i < n; i++) { const m = lamp(col, sz); m.position.set((i - (n - 1) / 2) * gap + (z < -150 ? 0 : -4), .5, z); scene.add(m); lights.push(m); }
  let done = 0; await Promise.all(LIST.map(async n => { const c = await craft(n, SPOT[n].s); fleet[n] = c; scene.add(c.root); const k = n === 'orion' ? 1 / .3048 : 1, add = (col, at, kd, s) => { const m = lamp(col, s * k); m.position.copy(at); c.body.add(m); glows.push({ m, c, k: kd, o: glows.length * .37 }); }; add('#ff3b30', c.tips[0], 'nav', .42); add('#35e07a', c.tips[1], 'nav', .42); add('#ffffff', c.tips[0], 'strobe', 1.0); add('#ffffff', c.tips[1], 'strobe', 1.0); add('#ff4b3e', c.tips[2], 'beacon', .7); onProgress && onProgress(++done / LIST.length); }));
  const tk = await craft('truck', .3048); fleet.truck = tk; tk.power = 0; scene.add(tk.root); for (const z of [-3.1, 3.1]) { const m = lamp('#fff3d6', 2.6 / .3048 * .5); m.position.set(tk.box.max.x + .2, 4.2, z); tk.body.add(m); glows.push({ m, c: tk, k: 'nav', o: 0 }); }
  place(0); parts(0); await ren.compileAsync(scene, cam).catch(() => {}); draw(); ready = true; (hero.querySelector('.top') || hero.firstElementChild).after(cv); return { frame, size, cv };
}
export function frame(p, dt, moving) { P = p; if (moving) time += dt; U.t.value = time; ren.info.reset(); place(p); parts(moving ? dt : 0); draw(); return ren.info.render; }
export const look = drag, state = { get fleet() { return fleet; }, get ren() { return ren; }, get cam() { return cam; }, get scene() { return scene; }, set q(v) { q = v; size(); }, get q() { return q; }, STOP, SPOT, ORDER, set time(v) { time = v; }, size };

const vq = V3(0, 0, 0);
export function spots() { return LIST.map(n => { const c = fleet[n]; let a = 9, b = -9, e = 9, d = -9; const g = c.box, m = c.body.matrixWorld; for (let i = 0; i < 8; i++) { vq.set(i & 1 ? g.max.x : g.min.x, i & 2 ? g.max.y : g.min.y, i & 4 ? g.max.z : g.min.z).applyMatrix4(m).project(cam); a = Math.min(a, vq.x); b = Math.max(b, vq.x); e = Math.min(e, -vq.y); d = Math.max(d, -vq.y); } return { n, x: (a + 1) / 2, y: (e + 1) / 2, w: (b - a) / 2, h: (d - e) / 2 }; }); }
// one posed picture of one aircraft, for the still images on the page
export function still(o) { SKYU.tree.value = 1; ramp.visible = true; for (const n in fleet) { const c = fleet[n]; c.root.visible = n === o.name; if (n !== 'truck') pose(c, 9, 0); c.root.visible = n === o.name; c.pw = c.power = 0; } if (o.th) fleet[o.name].spins.forEach((s, i) => { s.th = o.th[i] || 0; }); parts(0); for (const g of glows) g.m.visible = g.c.name === o.name && g.k === 'nav'; for (const l of lights) l.visible = !!o.lamps; const s = SPOT[o.name], c = fleet[o.name], L = Math.max(c.size.x, c.size.z * .8), y = s.yaw + o.a * PI / 180; rampM.uniforms.nm.value.forEach((v, i) => { v.z = o.label ? SPOT[LIST[i]].label[2] : .001; }); cam.position.set(s.p[0] + Math.cos(y) * o.d * L, o.h * L, s.p[1] - Math.sin(y) * o.d * L); cam.fov = o.fov; cam.aspect = W / H; cam.lookAt(s.p[0], c.size.y * o.y, s.p[1]); cam.updateProjectionMatrix(); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); setTime(o.tod); lastTod = -9; bakeEnv(o.tod); cabin.intensity = 0; draw(); }
export function dots() { const p = v => { vq.copy(v).project(cam); return [(vq.x + 1) / 2, (1 - vq.y) / 2]; }; return { lamps: lights.map(l => p(l.position)), tips: LIST.flatMap(n => fleet[n].tips.map(t => p(vq.copy(t).applyMatrix4(fleet[n].body.matrixWorld)))), depth: LIST.map(n => fleet[n].root.position.distanceTo(cam.position)) }; }
export function stop() { try { scene && scene.traverse(o => { o.geometry && o.geometry.dispose(); }); refl && refl.dispose(); envRT && envRT.dispose(); ren && ren.dispose(); ren && ren.forceContextLoss(); } catch (e) {} cv.remove(); }
