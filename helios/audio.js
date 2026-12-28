// NX Cashio Flight Studio · sound: recorded engine loops, synthesized wind and one shots, and a generative score
import { VO } from './vo.js';
import { HIT, LOOP, TRACK, SONG } from './share.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Chords as MIDI notes, low to high. Two four bar halves in D minor and its relatives.
const PROG = [[50, 57, 60, 64, 65], [46, 53, 57, 60, 62], [53, 57, 60, 64, 67], [48, 55, 57, 62, 64], [43, 53, 58, 62, 57], [53, 57, 62, 65, 60], [46, 53, 58, 62, 57], [45, 52, 57, 62, 64]];
const PAT = [0, 2, 1, 3, 2, 0, 3, 1, 0, 3, 2, 1, 3, 2, 0, 2], BEAT = 60 / 66, CH = BEAT * 8;

export function makeAudio(base) {
  const lerpX = (a, b, t) => a * Math.pow(b / a, t);
  let TB = null, A = null, master, sfx, mus, rev, dly, lpS, wind, windF, windG, noiseB, timer = 0, nextT = 0, ci = 0, inten = .25, key = 0;
  const bufs = {}, loading = {}, voices = {}, want = { sfx: true, mus: true, voice: false };
  // three volumes, 0 to 1, where .7 is the mix as it was set by ear and 1 is about twice as loud
  const vol = { mus: .7, voice: .7, sfx: .7 }, gk = v => Math.pow(clamp(v) / .7, 1.7); let trk = null, wantT = 'theme', noT = false;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function init() {
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createDynamicsCompressor(); master.threshold.value = -11; master.knee.value = 10; master.ratio.value = 3; master.attack.value = .008; master.release.value = .28;
    const out = A.createGain(); out.gain.value = .95; master.connect(out); out.connect(A.destination);
    sfx = A.createGain(); sfx.gain.value = 0; lpS = A.createBiquadFilter(); lpS.type = 'lowpass'; lpS.frequency.value = 18000; sfx.connect(lpS); lpS.connect(master);
    mus = A.createGain(); mus.gain.value = 0; mus.connect(master);
    // hall: decaying stereo noise as the impulse response
    const L = Math.floor(A.sampleRate * 3.8), ir = A.createBuffer(2, L, A.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const x = i / L; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .4 * x); d[i] = lp * Math.pow(1 - x, 2.6) * (i < 400 ? i / 400 : 1); } }
    rev = A.createConvolver(); rev.buffer = ir; const rg = A.createGain(); rg.gain.value = .9; rev.connect(rg); rg.connect(mus);
    dly = A.createDelay(2); dly.delayTime.value = BEAT * .75; const fb = A.createGain(); fb.gain.value = .36; const dl = A.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400; dly.connect(dl); dl.connect(fb); fb.connect(dly); dl.connect(mus); dl.connect(rev);
    noiseB = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); { const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    wind = A.createBufferSource(); wind.buffer = noiseB; wind.loop = true; windF = A.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = .45; windG = A.createGain(); windG.gain.value = 0; wind.connect(windF); windF.connect(windG); windG.connect(sfx); wind.start(); try { els(); } catch (e) { }
    apply();
  }
  const musG = () => want.mus ? (trk ? .40 : .5) * window.NXP.hush * dk * gk(vol.mus) : 0, sfxG = () => want.sfx ? .6 * gk(vol.sfx) * (dk < 1 ? .72 : 1) : 0;
  function apply() { if (!A) return; const n = A.currentTime; sfx.gain.setTargetAtTime(sfxG(), n, .12); mus.gain.setTargetAtTime(musG(), n, want.mus ? .4 : .2); if (VG) VG.gain.setTargetAtTime(vGain(), VA.currentTime, .06); if (want.sfx) { packs(); } if (!noT) { if (want.mus) ensure(wantT); else endT(); return; } if (want.mus && !timer) { nextT = Math.max(nextT, n + .15); timer = setInterval(pump, 240); pump(); } if (!want.mus && timer) { clearInterval(timer); timer = 0; } }

  // ----- recorded music: one looping track at a time, crossfaded when the scene changes -----
  const TB2 = {}; let tLoad = '';
  const decode = b => { try { return new OfflineAudioContext(2, 1, 32000).decodeAudioData(b.slice(0)).catch(() => A.decodeAudioData(b)); } catch (e) { return A.decodeAudioData(b); } };
  // Two sets of music: 's' whole songs, played through two media elements so they need little memory, and 'e' short seamless loops.
  let mset = 's'; const EL = [], SB = {}, POS = {}, noS = {}, song = n => mset === 's' && SONG[n] && !noS[n], idOf = n => (song(n) ? 's-' : 'm-') + n;
  const OWN = /(^|\.)cashio\.us$|\.github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  const HUSH = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function els() { if (EL.length) return; for (let i = 0; i < 2; i++) { const e = new Audio(), g = A.createGain(); e.src = OWN ? base + 'vo/13.mp3' : HUSH; e.play().catch(() => { }); g.gain.value = 0; A.createMediaElementSource(e).connect(g); g.connect(mus); EL.push({ e, g, n: '' }); } }   // made on a press, so a phone lets them play later
  async function ensure(n) {
    if (!TRACK[n]) { endT(1.1); return; } const id = idOf(n), S = song(n); if (trk?.id === id || tLoad === id) return; tLoad = id;
    try {
      if (S && OWN) SB[n] = base + `snd/s-${n}.mp3`;
      else if (S) { if (!SB[n]) { const r = await fetch(base + `snd/s-${n}.mp3`); if (!r.ok) throw r.status; SB[n] = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' })); } }
      else if (!TB2[n]) { const r = await fetch(base + `snd/m-${n}.mp3`); if (!r.ok) throw r.status; const b = await decode(await r.arrayBuffer()); for (const k in TB2) if (k !== trk?.n) delete TB2[k]; TB2[n] = b; }
    } catch (e) { if (tLoad === id) tLoad = ''; if (S) { noS[n] = 1; return ensure(n); } if (!trk) { noT = true; apply(); } return; }
    const gone = () => idOf(wantT) !== id || !want.mus || trk?.id === id; if (tLoad === id) tLoad = ''; if (gone()) return;
    const same = trk?.n === n, up = same ? .9 : 2.6; let o;
    if (S) { o = EL.find(x => x !== trk?.o); if (!o) return; o.n = n; o.e.src = SB[n]; o.e.loop = true; const p = POS[n] || 0; if (p > 1 && p < SONG[n][1] - 12) o.e.addEventListener('loadedmetadata', () => { if (o.n === n) o.e.currentTime = p; }, { once: true });
      tLoad = id; try { await o.e.play(); } catch (e) { if (tLoad === id) tLoad = ''; if (e?.name === 'AbortError') return; noS[n] = 1; return ensure(n); } if (tLoad === id) tLoad = ''; if (gone()) { if (o.n === n && trk?.o !== o) o.e.pause(); return; } }
    endT(same ? .3 : 1); const t = A.currentTime; let s = null, g;
    if (S) g = o.g; else { s = A.createBufferSource(); g = A.createGain(); s.buffer = TB2[n]; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + TRACK[n]; s.connect(g); g.connect(mus); s.start(t + .03, .25); }
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + up); trk = { n, id, s, g, o }; mus.gain.setTargetAtTime(musG(), t, .3);
  }
  function endT(tc = .25) {
    if (!trk) return; const k = trk, t = A.currentTime; trk = null; try { k.g.gain.cancelScheduledValues(t); k.g.gain.setValueAtTime(k.g.gain.value, t); k.g.gain.setTargetAtTime(0, t, tc); k.s?.stop(t + tc * 6); } catch (e) { }
    if (k.o) { POS[k.n] = k.o.e.currentTime; setTimeout(() => { if (trk?.o !== k.o && k.o.n === k.n) k.o.e.pause(); }, tc * 5000); }
  }

  // ----- recorded effects: every short sound in one file, every loop in another -----
  let HB = null, LB = null, pk = false; const LV = {}, lastH = {};
  function packs() { if (pk || !A) return; pk = true; const get = n => fetch(base + `snd/${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => A.decodeAudioData(b)); get('hits').then(b => HB = b).catch(() => { }); get('loops').then(b => LB = b).catch(() => { }); }
  function play(n, k = 1, rate = 1, at = 0) { const m = HIT[n]; if (!m || !HB || !A || A.state !== 'running' || !want.sfx || k < .01) return false; const t = A.currentTime + at; if (t - (lastH[n] ?? -9) < .07) return true; lastH[n] = t; const s = A.createBufferSource(), g = A.createGain(); s.buffer = HB; s.playbackRate.value = rate; g.gain.value = k * 1.55; s.connect(g); g.connect(sfx); s.start(t, Math.max(0, m[0] - .02), m[1] + .06); return true; }
  function loop(n, k, rate = 1) { const m = LOOP[n]; let v = LV[n]; if (!m || !LB || !A || A.state !== 'running') return; const t = A.currentTime; if (!want.sfx) k = 0; if (!v) { if (k < .004) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = LB; s.loop = true; s.loopStart = m[0]; s.loopEnd = m[0] + m[1]; s.playbackRate.value = rate; g.gain.value = 0; s.connect(g); g.connect(sfx); s.start(t, m[0] + Math.random() * m[1] * .9); v = LV[n] = { s, g, idle: 0 }; } v.g.gain.setTargetAtTime(k, t, .07); v.s.playbackRate.setTargetAtTime(rate, t, .09); if (k < .004) { v.idle ||= t; if (t - v.idle > 1.4) { try { v.s.stop(); } catch (e) { } v.g.disconnect(); delete LV[n]; } } else v.idle = 0; }

  // ----- recorded loops -----
  function seamless(b) { // trim encoder padding, then fold the tail into the head so the loop point is continuous
    const sr = b.sampleRate, cut = Math.floor(sr * .06), X = Math.floor(sr * .9), N = b.length - 2 * cut, L = N - X; if (L < sr) return b;
    const o = A.createBuffer(b.numberOfChannels, L, sr);
    for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0; i < L; i++) d[i] = s[cut + i]; for (let i = 0; i < X; i++) { const f = i / X * Math.PI / 2; d[i] = s[cut + i] * Math.sin(f) + s[cut + L + i] * Math.cos(f); } }
    return o;
  }
  async function load(name) { if (bufs[name] || loading[name]) return; loading[name] = 1; try { const r = await fetch(base + 'a-' + name + '.mp3'); if (!r.ok) throw 0; bufs[name] = seamless(await A.decodeAudioData(await r.arrayBuffer())); } catch (e) { loading[name] = 0; } }
  function voice(name) { if (voices[name] || !bufs[name]) return voices[name]; const s = A.createBufferSource(), g = A.createGain(); s.buffer = bufs[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sfx); s.start(0, Math.random() * 2); return voices[name] = { s, g }; }
  function drop(name) { const v = voices[name]; if (!v) return; delete voices[name]; const n = A.currentTime; v.g.gain.setTargetAtTime(0, n, .15); try { v.s.stop(n + 1); } catch (e) { } }

  // ----- one shots -----
  function burst(o) { const n = A.currentTime + (o.at || 0), s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || .8; f.frequency.setValueAtTime(o.f0, n); f.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, n + o.d); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(o.g, n + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0005, n + o.d); s.connect(f); f.connect(g); g.connect(o.to || sfx); s.start(n, Math.random() * 2); s.stop(n + o.d + .05); }
  function tone(o) { const n = A.currentTime + (o.at || 0), s = A.createOscillator(), g = A.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f0, n); s.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, n + o.d); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(o.g, n + (o.a || .008)); g.gain.exponentialRampToValueAtTime(.0005, n + o.d); s.connect(g); g.connect(o.to || sfx); if (o.rev) g.connect(rev); s.start(n); s.stop(n + o.d + .05); }
  const HITS = {
    chirp(k) { burst({ f0: 2300, f1: 900, d: .32, g: .3 * k, q: 3 }); tone({ f0: 82, f1: 38, d: .38, g: .55 * k }); burst({ type: 'lowpass', f0: 260, d: .5, g: .35 * k }); },
    gear(k) { tone({ f0: 140, f1: 70, d: .09, g: .3 * k, type: 'triangle' }); burst({ type: 'lowpass', f0: 900, f1: 300, d: .07, g: .3 * k }); tone({ f0: 110, f1: 60, d: .12, g: .34 * k, type: 'triangle', at: .22 }); burst({ type: 'lowpass', f0: 700, f1: 250, d: .09, g: .3 * k, at: .22 }); },
    boom(k) { burst({ type: 'lowpass', f0: 420, f1: 60, d: 2.4, g: .9 * k, a: .03 }); tone({ f0: 58, f1: 26, d: 1.8, g: .8 * k, a: .02 }); burst({ f0: 3000, f1: 600, d: .7, g: .2 * k, q: .6 }); },
    whoosh(k) { const n = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(260, n); f.frequency.exponentialRampToValueAtTime(2600, n + .5); f.frequency.exponentialRampToValueAtTime(320, n + 1.15); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(.2 * k, n + .5); g.gain.exponentialRampToValueAtTime(.0005, n + 1.2); s.connect(f); f.connect(g); g.connect(sfx); s.start(n, Math.random()); s.stop(n + 1.3); },
    splash(k) { burst({ type: 'highpass', f0: 1400, f1: 500, d: 2.2, g: .34 * k, a: .25, q: .5 }); burst({ type: 'lowpass', f0: 500, f1: 120, d: 1.6, g: .3 * k, a: .3 }); },
    blip(k) { tone({ f0: 880, f1: 1320, d: .4, g: .05 * k }); tone({ f0: 1320, f1: 1760, d: .5, g: .034 * k, at: .09 }); },
    ptt(k) { burst({ f0: 2600, f1: 1400, d: .07, g: .16 * k, q: 1.4 }); tone({ f0: 1180, f1: 760, d: .04, g: .05 * k, type: 'square' }); },
    squelch(d) { const n = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.022, n + .05); g.gain.setValueAtTime(.022, n + d); g.gain.linearRampToValueAtTime(0, n + d + .12); s.connect(f); f.connect(g); g.connect(sfx); s.start(n, Math.random() * 2); s.stop(n + d + .2); },
    cut(k) { burst({ type: 'lowpass', f0: 1800, f1: 200, d: .16, g: .05 * k }); },
    // small electronic sounds, made here because clean tones are better drawn than recorded
    tick(k) { tone({ f0: 2100, f1: 1500, d: .03, g: .045 * k, a: .001 }); burst({ type: 'highpass', f0: 4200, d: .012, g: .03 * k, a: .001 }); },
    chirps(k) { for (const at of [0, .13]) { tone({ f0: 1850, f1: 2450, d: .075, g: .10 * k, a: .004, at }); tone({ f0: 3700, f1: 4900, d: .06, g: .02 * k, a: .004, at }); } },
    caution(k) { [0, .2, .4].forEach((at, i) => { tone({ f0: 740, d: .17, g: .10 * k, a: .01, at }); tone({ f0: 988, d: .17, g: .07 * k, a: .01, at }); }); },
    chime(k) { tone({ f0: 1046, d: .9, g: .09 * k, a: .006 }); tone({ f0: 784, d: 1.2, g: .09 * k, a: .006, at: .28 }); },
    good(k) { [784, 988, 1175].forEach((f, i) => tone({ f0: f, d: .5, g: .06 * k, a: .006, at: i * .09 })); },
    beep(k) { tone({ f0: 1320, d: .09, g: .07 * k, a: .004 }); },
    ping(k) { tone({ f0: 1570, f1: 1480, d: 1.1, g: .05 * k, a: .004 }); tone({ f0: 2355, d: .6, g: .016 * k, a: .004 }); },
    alarm(k) { [0, .16, .32, .48].forEach((at, i) => tone({ f0: i % 2 ? 1180 : 1560, d: .15, g: .085 * k, a: .006, type: 'triangle', at })); },
    beacon(k) { for (let i = 0; i < 4; i++) tone({ f0: 1500, f1: 420, d: .3, g: .05 * k, a: .01, type: 'triangle', at: i * .33 }); },
    shimmer(k) { [1318, 1760, 2637].forEach((f, i) => tone({ f0: f, f1: f * 1.02, d: 1.3, g: .022 * k, a: .25, at: i * .12 })); },
    think(k) { for (let i = 0; i < 7; i++) tone({ f0: 900 + 260 * ((i * 5) % 7), d: .05, g: .028 * k, a: .003, at: i * .075 }); }
  };

  // ----- score -----
  const mtof = m => 440 * Math.pow(2, (m - 69 + key) / 12);
  function pluck(f, tt, vel) { const o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.001; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(vel, tt + .012); g.gain.exponentialRampToValueAtTime(.0004, tt + 1.1); o.connect(g); o2.connect(g); g.connect(mus); g.connect(dly); g.connect(rev); o.start(tt); o2.start(tt); o.stop(tt + 1.15); o2.stop(tt + 1.15); }
  function chord(notes, T0) {
    const k = inten, f = A.createBiquadFilter(), g = A.createGain(), E = T0 + CH; f.type = 'lowpass'; f.Q.value = .7;
    f.frequency.setValueAtTime(320 + 900 * k, T0); f.frequency.linearRampToValueAtTime(520 + 2300 * k, T0 + CH * .55); f.frequency.linearRampToValueAtTime(320 + 900 * k, E + 2.6);
    g.gain.setValueAtTime(0, T0); g.gain.linearRampToValueAtTime(.042, T0 + 2.4); g.gain.setValueAtTime(.042, E - .3); g.gain.linearRampToValueAtTime(0, E + 2.8); f.connect(g); g.connect(mus); g.connect(rev);
    notes.forEach((n, i) => { for (const det of [-8, 7]) { const o = A.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det + i * 2; o.connect(f); o.start(T0); o.stop(E + 3); } });
    { const o = A.createOscillator(), b = A.createGain(); o.type = 'sine'; o.frequency.value = mtof(notes[0] - 12); b.gain.setValueAtTime(0, T0); b.gain.linearRampToValueAtTime(.085, T0 + .5); b.gain.setValueAtTime(.085, E - .5); b.gain.linearRampToValueAtTime(0, E + .6); o.connect(b); b.connect(mus); o.start(T0); o.stop(E + .7); }
    { const o = A.createOscillator(), b = A.createGain(); o.type = 'sine'; o.frequency.value = mtof(notes[4] + 24); b.gain.setValueAtTime(0, T0); b.gain.linearRampToValueAtTime(.008 + .01 * k, T0 + CH * .5); b.gain.linearRampToValueAtTime(0, E + 1); o.connect(b); b.connect(rev); o.start(T0); o.stop(E + 1.1); }
    for (let s = 0; s < 16; s++) { const tt = T0 + s * BEAT / 2; if (k < .3 ? s % 4 : (k < .55 ? (s % 2 && rnd() < .55) : rnd() < .12)) continue; pluck(mtof(notes[1 + PAT[s] % 4] + 12 + (s % 8 > 5 ? 12 : 0)), tt, .018 + .05 * k * (s % 4 ? .7 : 1)); }
    if (k > .5) for (let b = 0; b < 8; b++) { const tt = T0 + b * BEAT, o = A.createOscillator(), gg = A.createGain(); o.frequency.setValueAtTime(92, tt); o.frequency.exponentialRampToValueAtTime(40, tt + .2); gg.gain.setValueAtTime(.0001, tt); gg.gain.linearRampToValueAtTime(.15 * (k - .4) * (b % 2 ? .6 : 1), tt + .006); gg.gain.exponentialRampToValueAtTime(.0005, tt + .32); o.connect(gg); gg.connect(mus); o.start(tt); o.stop(tt + .35); }
  }
  function pump() { if (!A || A.state !== 'running') return; if (nextT < A.currentTime) nextT = A.currentTime + .1; while (nextT < A.currentTime + 1.3) { chord(PROG[ci++ % PROG.length], nextT); nextT += CH; } }

  // ----- the recorded narrator: one file per tour scene, one slice per caption -----
  const vk = c => c.replace(/[\d.,]+/g, '#'), VK = {}; for (const c in VO) (VK[vk(c)] ??= []).push(c); const vline = c => VO[c] || (VK[vk(c)]?.length === 1 ? VO[VK[vk(c)][0]] : null);
  let VA = null, VG = null, vs = null, vEnd = 0, vTok = 0, vLoad = false, vRate = 1; const vGain = () => Math.min(2, gk(vol.voice)), VB = {}, VP = {}, VQ = [], vuse = f => { const i = VQ.indexOf(f); if (i >= 0) VQ.push(VQ.splice(i, 1)[0]); };
  function vctx() { if (!VA) { VA = new (window.AudioContext || window.webkitAudioContext)(); VG = VA.createGain(); VG.gain.value = vGain(); VG.connect(VA.destination); } if (VA.state !== 'running') VA.resume().catch(() => { }); return VA; }
  function vget(f) { return VP[f] ??= fetch(new URL(`vo/${f}.mp3`, base)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => vctx().decodeAudioData(b)).then(b => { VQ.push(f); while (VQ.length > 4) { const o = VQ.shift(); delete VB[o]; delete VP[o]; } return VB[f] = b; }).catch(e => { delete VP[f]; throw e; }); }
  function vstop() { vTok++; vLoad = false; vRate = 1; vEnd = 0; if (vs) { try { vs.onended = null; vs.stop(); } catch (e) { } vs = null; } duck(1); }
  let dk = 1; function duck(k) { if (dk === k) return; dk = k; if (A) { mus.gain.setTargetAtTime(musG(), A.currentTime, .25); sfx.gain.setTargetAtTime(sfxG(), A.currentTime, .25); } }
  function vplay(L) { const [f, at, len, slot] = L, go = b => { const C = vctx(), n = C.createBufferSource(); n.buffer = b; n.connect(VG); n.start(C.currentTime + .03, at, len); vs = n; vEnd = C.currentTime + len + .03; vRate = Math.max(.34, Math.min(1, slot / (len + .45))); n.onended = () => { if (vs === n) { vs = null; vRate = 1; duck(1); } }; duck(.4); }; vstop(); vuse(f); if (VB[f]) return go(VB[f]); const k = vTok; vLoad = true; const late = setTimeout(() => { if (k === vTok) vLoad = false; }, 6000); vget(f).then(b => { clearTimeout(late); if (k === vTok) { vLoad = false; go(b); } }, () => { clearTimeout(late); if (k === vTok) { vLoad = false; browserSay(L.text); } }); }

  // ----- narration through the browser's own speech voices -----
  let brit = null; const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  function pickVoice() { if (!synth) return; const v = synth.getVoices(); brit = v.find(x => /en-GB/i.test(x.lang) && /hazel|libby|sonia|female|serena|kate|martha/i.test(x.name)) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  const speech = () => clamp(gk(vol.voice) * .85);
  function browserSay(text) { if (!synth || !want.voice || !text) return; try { synth.cancel(); const u = new SpeechSynthesisUtterance(text); if (brit) u.voice = brit; u.lang = brit ? brit.lang : 'en-GB'; u.rate = .96; u.pitch = 1; u.volume = speech(); synth.speak(u); } catch (e) { } }
  if (synth) { try { pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice); } catch (e) { } }

  return {
    want, hasVoice: true, get started() { return !!A; },
    get on() { return !!A && A.state === 'running'; }, nx() { if (A) mus.gain.setTargetAtTime(musG(), A.currentTime, .2); },
    start() { try { if (!A) init(); if (A.state !== 'running') A.resume(); if (trk?.o?.e.paused) trk.o.e.play().catch(() => { }); apply(); } catch (e) { } },
    set(k, v) { want[k] = v; apply(); if (k === 'voice' && !v) { vstop(); if (synth) try { synth.cancel(); } catch (e) { } } },
    stop() { if (A) A.suspend(); for (const o of EL) o.e.pause(); },
    hit(n, k = 1, rate = 1, at = 0) { if (!A || A.state !== 'running' || !want.sfx) return; if (play(n, k, rate, at)) return; try { HITS[n] && HITS[n](/^(ptt|squelch|tick)$/.test(n) ? k : k * 1.6); } catch (e) { } },
    loop, speech, vol, setVol(o) { for (const k in o) if (k in vol && o[k] >= 0) vol[k] = clamp(+o[k]); apply(); }, musK: () => gk(vol.mus), has: k => !!vline(k), track(n) { if (wantT === n) return; wantT = n; if (A && want.mus && !noT) ensure(n); }, set music(v) { mset = v === 'e' ? 'e' : 's'; if (A && want.mus && !noT) ensure(wantT); }, get music() { return mset; }, now: () => ({ n: wantT, title: song(wantT) ? SONG[wantT][0] : '' }), get track_() { return { want: wantT, on: trk?.n || '', id: trk?.id || '', at: trk?.o?.e.currentTime, run: trk?.o ? !trk.o.e.paused : null, noS: Object.keys(noS), synth: noT, loops: Object.keys(LV), hits: !!HB, bank: !!LB }; },
    say(text) { if (!want.voice || !text) return; const L = vline(text); if (L) { if (synth) try { synth.cancel(); } catch (e) { } L.text = text; return vplay(L); } vstop(); browserSay(text); },
    ready(text) { const L = vline(text); if (L && !VB[L[0]]) vget(L[0]).catch(() => { }); }, pre(f) { vuse(f); if (f != null && !VB[f]) vget(f).catch(() => { }); }, voiceLen(f) { let n = 0; for (const c in VO) if (VO[c][0] === f) n += Math.max(VO[c][3], VO[c][2] + .45); return n; }, get rate() { return vLoad ? 0 : vs ? vRate : 1; }, voiceAt: () => vs ? Math.max(0, vEnd - VA.currentTime) : 0,
    get waiting() { return vLoad; }, sample() { const c = Object.keys(VO).find(x => VO[x][0] === 1) || Object.keys(VO)[0]; if (c) { const L = [...VO[c]]; L[2] = Math.min(L[2], 4.2); L.text = c; vplay(L); } },
    get speaking() { return want.voice && (vLoad || !!vs || !!synth && (synth.speaking || synth.pending)); },
    hush() { vstop(); if (synth) try { synth.cancel(); } catch (e) { } },
    // the turbine, played live from its own numbers: n is shaft speed (0..1), hot the flame, kw the share of full generator load, near how close you stand, duck how much skin is in the way
    turbine(o) {
      if (!A || A.state !== 'running') return; const t = A.currentTime, n = clamp(o.n, 0, 1.1), on = n > .004 && want.sfx;
      if (!TB) { if (!on) return; const G = A.createGain(), F = A.createBiquadFilter(); G.gain.value = 0; F.type = 'lowpass'; F.frequency.value = 9000; G.connect(F); F.connect(sfx); const osc = (type, g0 = 0) => { const s = A.createOscillator(), g = A.createGain(); s.type = type; g.gain.value = g0; s.connect(g); g.connect(G); s.start(); return { s, g }; }, air = (type, q) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = type; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(G); s.start(0, Math.random() * 2); return { f, g }; };
        const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 5.3; lfo.start(); lfo.connect(lg); lg.gain.value = 0; TB = { G, F, w1: osc('sine'), w2: osc('sine'), w3: osc('triangle'), hum: osc('sawtooth'), hum2: osc('sine'), rush: air('bandpass', .8), roar: air('lowpass', .7), hiss: air('highpass', .5), lg, hot: 0, tk: 0 }; lg.connect(TB.w1.s.detune); lg.connect(TB.w2.s.detune); }
      const B = TB, go = (p, v, c = .07) => p.setTargetAtTime(v, t, c), nn = n * n, f = 150 + 3650 * Math.pow(n, 1.15), near = clamp(o.near), duck = clamp(o.duck || 0);
      go(B.G.gain, on ? .85 * near : 0, .12); go(B.F.frequency, lerpX(11000, 520, duck), .2); go(B.lg.gain, 9 * (1 - n) + 3, .3);
      go(B.w1.s.frequency, f); go(B.w1.g.gain, .075 * Math.pow(n, .8) * (1 - .35 * n)); go(B.w2.s.frequency, f * 2.37); go(B.w2.g.gain, .030 * nn); go(B.w3.s.frequency, f * .31); go(B.w3.g.gain, .05 * n);
      go(B.hum.s.frequency, 48 + 352 * n); go(B.hum.g.gain, .012 * n + .030 * clamp(o.kw)); go(B.hum2.s.frequency, 2 * (48 + 352 * n)); go(B.hum2.g.gain, .05 * clamp(o.kw));
      go(B.rush.f.frequency, 260 + 2700 * nn); go(B.rush.g.gain, .30 * nn + .04 * n); go(B.roar.f.frequency, 90 + 260 * clamp(o.hot)); go(B.roar.g.gain, clamp(o.hot) * (.5 + .12 * Math.sin(t * 17) * Math.sin(t * 5.1)), .05); go(B.hiss.f.frequency, 2400 + 1800 * n); go(B.hiss.g.gain, .055 * clamp(o.hot) * nn);
      if (on && o.hot > .03 && B.hot <= .03) { burst({ type: 'lowpass', f0: 130, f1: 420, d: .9, g: .75 * near, a: .09 }); tone({ f0: 46, f1: 74, d: .7, g: .45 * near, a: .07 }); } B.hot = o.hot;
      if (on && o.spark && t > B.tk) { B.tk = t + .135; burst({ type: 'highpass', f0: 3600, f1: 2500, d: .018, g: .16 * near, a: .001 }); tone({ f0: 1900, f1: 900, d: .012, g: .05 * near, type: 'square', a: .001 }); }
    },
    // st: { names, active (0..1), pw, lift, cruise (0..1), kt, dist (camera distance in aircraft lengths), space, key }
    tick(st) {
      if (!A || A.state !== 'running') return; const n = A.currentTime; key = st.key || 0;
      inten += ((st.active > .5 ? .34 + .62 * clamp(Math.max(st.pw, st.lift * .8)) : .16) - inten) * .02;
      for (const nm of st.names) load(nm); for (const nm in voices) if (!st.names.includes(nm)) drop(nm);
      const att = clamp(1.15 / (1 + Math.pow(st.dist / 7, 1.25)), .16, 1) * st.active;
      st.names.forEach((nm, i) => { const v = voice(nm); if (!v) return; let p = clamp(st.pw), g, r;
        if (nm === 'rotor') { p = clamp(Math.max(st.lift, st.pw * .45)); g = .2 + .62 * p; r = .86 + .24 * p; }
        else if (nm === 'rocket') { g = p > .02 ? .3 + .8 * p : 0; r = .88 + .22 * p; }
        else if (nm === 'jet') { g = .14 + .5 * p; r = .8 + .42 * p; }
        else { g = .16 + .5 * p; r = .76 + .5 * p; }
        if (i > 0) g *= st.names[0] === 'rotor' ? .25 + .75 * st.cruise : .55;
        v.g.gain.setTargetAtTime(g * att, n, .18); v.s.playbackRate.setTargetAtTime(r, n, .25); });
      const w = Math.pow(clamp(st.kt / 280), 1.5) * (1 - st.space); windG.gain.setTargetAtTime(.55 * w * st.active * clamp(att * 1.6), n, .3); windF.frequency.setTargetAtTime(380 + 1300 * w, n, .4);
      lpS.frequency.setTargetAtTime(st.space > .5 ? 320 : 18000, n, .6);
    }
  };
}
