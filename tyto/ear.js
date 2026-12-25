// The listening post: three aircraft fly over at their true difference in loudness, shaped by the same numbers the panel shows.
import { BANDS, aW } from './phys.js';
export const REF = 104;   // dBA that plays at full scale
export function makeEar() {
  let A = null, v = null, vol = 1, main = null;
  const init = () => {
    A = new (window.AudioContext || window.webkitAudioContext)(); const G = (g, to) => { const n = A.createGain(); n.gain.value = g; n.connect(to); return n; };
    const lim = A.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; main = G(vol, A.destination); lim.connect(main); const out = G(0, lim), pan = A.createStereoPanner(), air = A.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 9000; pan.connect(out); const dl = A.createDelay(3); dl.connect(air).connect(pan);
    const nb = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const src = () => { const s = A.createBufferSource(); s.buffer = nb; s.loop = true; s.start(0, Math.random() * 3); return s; };
    const hm = G(1, dl), lfo = A.createOscillator(), lg = G(0, hm.gain); lfo.type = 'triangle'; lfo.frequency.value = 40; lfo.connect(lg); lfo.start(); const w = src(), hiss = BANDS.filter((f, i) => i % 2 === 1).map(f => { const b = A.createBiquadFilter(), g = G(0, hm); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.1; w.connect(b).connect(g); return { f, g }; });
    const tone = [1, 2, 3].map(k => { const o = A.createOscillator(), g = G(0, dl); o.frequency.value = 400; o.connect(g); o.start(); return { o, g, k }; });
    const n = 30, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = (i % 2 ? 1 : .85) / i ** .7 * (1 + .5 * Math.sin(i * 2.1)); const p = A.createOscillator(), pg = G(0, dl); p.setPeriodicWave(A.createPeriodicWave(re, im)); p.frequency.value = 80; p.connect(pg); p.start();
    const bf = A.createBiquadFilter(), bg = G(0, lim), bs = src(); bf.type = 'bandpass'; bf.frequency.value = 480; bf.Q.value = .4; bs.connect(bf).connect(bg); v = { lg, lfo, out, pan, air, dl, hiss, tone, p, pg, bg, bf, next: 0 };
  };
  const set = (p, x, k = .06) => p.setTargetAtTime(x, A.currentTime, k), lin = db => 10 ** (db / 20);
  return {
    start() { if (!A) init(); A.resume(); }, vol(x) { vol = x; if (A) main.gain.setTargetAtTime(x, A.currentTime, .05); }, get on() { return !!A && A.state === 'running'; },
    // k kind, n noise result at the ear, dB level now, x side -1..1, r metres, dop doppler ratio, boost dB
    tick(o) {
      if (!A) return; if (!o) { set(v.out.gain, 0, .15); set(v.bg.gain, 0, .3); return; } set(v.out.gain, .95, .05); set(v.bg.gain, o.bg != null ? (o.bg < 0 ? 0 : lin(o.bg + (o.up || 0) - REF) * 1.5) : .0011 * (o.boost ? 1.6 : .8), .3); set(v.lg.gain, o.k === 'yo' ? .55 : 0); set(v.lfo.frequency, 40 * o.dop); set(v.bf.frequency, 430 + 120 * Math.sin(A.currentTime * .4), .3); set(v.pan.pan, Math.max(-.8, Math.min(.8, o.x)), .05); set(v.air.frequency, Math.max(900, 14000 / (1 + o.r / 260)), .1); v.dl.delayTime.setTargetAtTime(Math.min(2.6, o.r / 340), A.currentTime, .09);
      const L = o.dB + (o.up || 0) + (o.boost && o.k !== 'cub' ? 25 : 0) - REF + (o.k === 'cub' ? 12 : o.k === 'mk2' ? 2.3 : 0), n = o.n; set(v.pg.gain, o.k === 'cub' ? lin(L + 3) * .5 : o.k === 'yo' ? lin(L - 12) * .5 : 0); set(v.p.frequency, (o.k === 'yo' ? 40 : 79) * o.dop);
      const bd = n.bands, tot = Math.max(...bd.map((b, i) => b + aW(BANDS[i]))); v.hiss.forEach(h => { const i = BANDS.indexOf(h.f), q = o.k === 'cub' ? -12 : 0; set(h.g.gain, Math.min(1.6, lin(L + bd[i] - tot + q + 9))); });
      v.tone.forEach(t => { set(t.o.frequency, Math.min(9000, n.bpf * t.k * o.dop)); set(t.g.gain, o.k === 'cub' ? 0 : lin(L + n.toneRel - (t.k - 1) * 7)); });
      if (A.currentTime > v.next) { v.next = A.currentTime + 1.2 + Math.random() * 4; const t = A.currentTime, f = 2600 + Math.random() * 2400, g = A.createGain(), b = A.createOscillator(); g.gain.setValueAtTime(0, t); for (let i = 0; i < 3; i++) { g.gain.linearRampToValueAtTime(.0016, t + i * .16 + .03); g.gain.linearRampToValueAtTime(0, t + i * .16 + .11); } b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 1.2, t + .45); b.connect(g); g.connect(main); b.start(t); b.stop(t + .6); }
    }
  };
}
// The option nobody wants to use: a rocket pulls out one big canopy that carries the whole aircraft down.
import { THREE, TAU, sstep } from './kit.js';
import { clamp, lerp } from './kit.js';
const N = 28, R = 11.6, RING = 12, LINE = 27, COL = [0xf3f5f8, 0xe2b45a, 0xf3f5f8, 0x14254a].map(c => new THREE.Color(c));   // 76 ft (23 m) across
export function makeChute() {
  const g = new THREE.Group(), cs = []; g.visible = false; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }), lm = new THREE.LineBasicMaterial({ color: 0xe8ecf2, transparent: true, opacity: .75 }), sm = new THREE.LineBasicMaterial({ color: 0xd8a64a });
  for (const s of [0]) { const C = new THREE.Group(), n = N * 4, P = new Float32Array((RING + 1) * (n + 1) * 3), K = new Float32Array(P.length), I = []; for (let i = 0; i <= RING; i++) for (let j = 0; j <= n; j++) { const c = COL[(j >> 2) % 4], k = (i * (n + 1) + j) * 3, d = i === RING ? .75 : 1; K.set([c.r * d, c.g * d, c.b * d], k); if (i < RING && j < n) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('color', new THREE.BufferAttribute(K, 3)); ge.setIndex(I); const m = new THREE.Mesh(ge.toNonIndexed ? ge : ge, mat); m.frustumCulled = false; m.castShadow = true; const L = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)), lm); L.frustumCulled = false; C.add(m, L); g.add(C); cs.push({ C, ge, L, s, n }); }
  const strap = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 6), 3)), sm); strap.frustumCulled = false; g.add(strap);
  const rk = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.5, 2) })), tr = new THREE.Mesh(new THREE.CylinderGeometry(.09, .5, 1, 14, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0xf2f4f7, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); g.add(rk, tr);
  // u: seconds since the rocket fired, land: seconds since touchdown (negative before)
  const shape = (c, k, fall, t) => { const P = c.ge.attributes.position.array, rr = R * k, H = lerp(17, 8.6, k), w = c.n + 1; for (let i = 0; i <= RING; i++) { const a = lerp(.1, 1.42, i / RING), y0 = Math.cos(a) / Math.cos(.1) * H * (1 - .72 * fall), r0 = Math.sin(a) * rr; for (let j = 0; j <= c.n; j++) { const p = j / c.n * TAU, sc = Math.abs(Math.sin(p * N / 2)), puff = 1 + .035 * sc * Math.sin(a) * k + .012 * Math.sin(p * 3 + t * 5) * Math.sin(a), r = r0 * puff, o = (i * w + j) * 3; P[o] = Math.cos(p) * r; P[o + 1] = y0 + (i === RING ? -.35 * sc * k : 0) + .1 * Math.sin(p * 5 + t * 7) * Math.sin(a) * (1 + fall * 6); P[o + 2] = Math.sin(p) * r; } }
    c.ge.attributes.position.needsUpdate = true; c.ge.computeVertexNormals(); const Q = c.L.geometry.attributes.position.array, y1 = Math.cos(1.42) / Math.cos(.1) * H * (1 - .72 * fall); for (let j = 0; j < N; j++) { const p = j / N * TAU, o = j * 6; Q[o] = Math.cos(p) * rr * .988; Q[o + 1] = y1; Q[o + 2] = Math.sin(p) * rr * .988; Q[o + 3] = 0; Q[o + 4] = -LINE * lerp(1, .72, fall) ; Q[o + 5] = 0; } c.L.geometry.attributes.position.needsUpdate = true; };
  return { g, update(u, land, clock, hook, pts, drift) { g.visible = u > 0 && land < 14; if (!g.visible) return; g.position.copy(hook); const up = sstep(0, 1.1, u), k = clamp(.07 + .33 * sstep(1.0, 1.9, u) + .6 * sstep(3.0, 4.6, u) + .05 * Math.sin(clamp((u - 4.4) / 1.2) * Math.PI)), fall = sstep(.6, 7, land), h = lerp(0, 5.5, up);
      rk.visible = tr.visible = u < 1.5; rk.position.set(drift * .4 * u, u * 34, 0); tr.scale.y = Math.max(.1, u * 34); tr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rk.position.clone().normalize()); tr.material.opacity = .5 * (1 - sstep(.7, 1.5, u));
      for (const c of cs) { const lean = c.s * .46 * sstep(2.2, 5, u) + .035 * Math.sin(clock * .9 + c.s), back = lerp(1.1, .06, sstep(.8, 5, u)) + .03 * Math.sin(clock * .7); shape(c, k * (1 - .3 * fall), fall, clock); c.C.visible = u > .5; const a = lean + c.s * .9 * fall; c.C.rotation.set(a, 0, -back - 1.3 * fall); const L2 = LINE * lerp(1, .72, fall) * up; c.C.position.set(0, h, 0).add(new THREE.Vector3(0, L2, 0).applyEuler(c.C.rotation)); if (fall > 0) c.C.position.y = Math.max(c.C.position.y * (1 - fall * .93), 1 - hook.y); c.L.visible = land < 3; }
      const Q = strap.geometry.attributes.position.array; pts.forEach((p, i) => { Q.set([p.x - hook.x, p.y - hook.y, p.z - hook.z, 0, h, 0], i * 6); }); strap.geometry.attributes.position.needsUpdate = true; strap.visible = u > .5 && land < 2; } };
}
// How hard each control panel pushes: thin airfoil flap theory, a lifting wing correction, and a quarter off for real air.
import { SURF, LE, TE, SP } from './shape.js';
import { AC } from './phys.js';
export const PN = ['Body flap', 'Inner flap', 'Outer flap', 'Inner elevon', 'Outer elevon', 'Split rudder'];
const tau = E => { const t = Math.acos(Math.max(-1, Math.min(1, 2 * E - 1))); return 1 - (t - Math.sin(t)) / Math.PI; };
// A: twelve angles in radians, left wing first, back edge down is plus. v in m/s. Answers in newtons.
export function push(A, v) {
  const q = .6125 * v * v, cla = 2 * Math.PI * AC.ar / (AC.ar + 2), P = []; let lift = 0, roll = 0, yaw = 0, drag = 0;
  SURF.forEach(([, a, b, h], i) => { for (const s of [-1, 1]) { const d = A[(s > 0 ? 6 : 0) + i], z = (a + b) / 2, c = LE(z) - TE(z); let f = 0; if (i < 5) { const e = Math.sign(d) * Math.min(Math.abs(d), .3 + .5 * Math.max(0, Math.abs(d) - .3)); f = q * c * (b - a) * cla * tau(h / c) * .75 * e; lift += f; roll -= f * z * s; } else { f = 2.2 * q * h * (b - a) * Math.sin(d) ** 2; drag += f; yaw += f * z * s; } P.push({ i, s, z: z * s, x: TE(z) + h * .5, d, f }); } });
  // steady roll: the wing going down pushes back about half as hard as a perfect one
  return { P, lift, roll, yaw, drag, rate: roll / (q * AC.area * AC.span) / .5 * 2 * v / AC.span, SP };
}
