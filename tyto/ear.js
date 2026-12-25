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
