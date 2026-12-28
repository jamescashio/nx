// NX Cashio Flight Studio · sound: recorded engine loops, synthesized wind and one shots, and a generative score
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Chords as MIDI notes, low to high. Two four bar halves in D minor and its relatives.
const PROG = [[50, 57, 60, 64, 65], [46, 53, 57, 60, 62], [53, 57, 60, 64, 67], [48, 55, 57, 62, 64], [43, 53, 58, 62, 57], [53, 57, 62, 65, 60], [46, 53, 58, 62, 57], [45, 52, 57, 62, 64]];
const PAT = [0, 2, 1, 3, 2, 0, 3, 1, 0, 3, 2, 1, 3, 2, 0, 2], BEAT = 60 / 66, CH = BEAT * 8;

const FXM = {"tfan":[0.22,8.0,1],"wind":[8.58,9.0,1],"amb":[17.94,13.0,1],"servo":[31.3,5.4,1],"latch":[36.94,0.75],"gear":[37.81,1.5],"seal":[39.43,0.85],"whoosh":[40.4,0.95],"owl":[41.47,2.2],"relay":[43.79,0.28],"tires":[44.19,1.6],"up":[45.91,2.75],"down":[48.78,3.5],"chute":[52.4,3.0],"airbag":[55.52,0.85]};
export function makeAudio(base) {
  let A = null, master, sfx, mus, scr, rev, dly, lpS, wind, windF, windG, noiseB, fanF, fanG, anM, anS, tdA, timer = 0, nextT = 0, ci = 0, inten = .25, key = 0;
  const bufs = {}, loading = {}, voices = {}, want = { sfx: true, mus: true, voice: false }, lv = { mus: 1, sfx: 1, duck: 1 };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function init() {
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createDynamicsCompressor(); master.threshold.value = -11; master.knee.value = 10; master.ratio.value = 3; master.attack.value = .008; master.release.value = .28;
    const out = A.createGain(); out.gain.value = .95; master.connect(out); out.connect(A.destination);
    sfx = A.createGain(); sfx.gain.value = 0; lpS = A.createBiquadFilter(); lpS.type = 'lowpass'; lpS.frequency.value = 18000; sfx.connect(lpS); lpS.connect(master); fx = window.NXP?.fx?.(A, sfx, base + 'fx.mp3?v=c781e7b3', FXM, .8) || null;
    mus = A.createGain(); mus.gain.value = 0; mus.connect(master); scr = A.createGain(); scr.connect(mus);   // scr carries the built in score, the recorded songs go straight to mus
    // hall: decaying stereo noise as the impulse response
    const L = Math.floor(A.sampleRate * 3.8), ir = A.createBuffer(2, L, A.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const x = i / L; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .4 * x); d[i] = lp * Math.pow(1 - x, 2.6) * (i < 400 ? i / 400 : 1); } }
    rev = A.createConvolver(); rev.buffer = ir; const rg = A.createGain(); rg.gain.value = .9; rev.connect(rg); rg.connect(scr);
    dly = A.createDelay(2); dly.delayTime.value = BEAT * .75; const fb = A.createGain(); fb.gain.value = .36; const dl = A.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400; dly.connect(dl); dl.connect(fb); fb.connect(dly); dl.connect(scr); dl.connect(rev);
    noiseB = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); { const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    wind = A.createBufferSource(); wind.buffer = noiseB; wind.loop = true; windF = A.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = .45; windG = A.createGain(); windG.gain.value = 0; wind.connect(windF); windF.connect(windG); windG.connect(sfx); wind.start();
    // the ducted fans: a soft rush with almost no note in it
    { const s = A.createBufferSource(); s.buffer = noiseB; s.loop = true; fanF = A.createBiquadFilter(); fanF.type = 'bandpass'; fanF.frequency.value = 520; fanF.Q.value = .8; fanG = A.createGain(); fanG.gain.value = 0; s.connect(fanF); fanF.connect(fanG); fanG.connect(sfx); s.start(0, 1.3); }
    anM = A.createAnalyser(); anS = A.createAnalyser(); anM.fftSize = anS.fftSize = 512; mus.connect(anM); lpS.connect(anS); tdA = new Float32Array(512);
    apply(); let was = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { was = A.state === 'running'; if (was) A.suspend(); } else if (was) A.resume(); });   // quiet when the tab is out of sight
  }
  function apply() { if (!A) return; const n = A.currentTime; sfx.gain.setTargetAtTime(want.sfx ? .6 * lv.sfx : 0, n, .08); mus.gain.setTargetAtTime(want.mus ? .5 * lv.mus * lv.duck * window.NXP.hush : 0, n, lv.duck < 1 ? .16 : .3); const rec = runSong(); if (want.mus && !rec && !timer) { nextT = Math.max(nextT, n + .15); timer = setInterval(pump, 240); pump(); } if ((!want.mus || rec) && timer) { clearInterval(timer); timer = 0; } }

  // ----- songs: each plays its own opening once, then loops between a and b, two spots a whole lap apart where the recording is the same -----
  const SONGS = { night: { t: 'Hangar at Midnight', a: 28.63623, b: 123.37562 }, coast: { t: 'A Major', a: 62.39810, b: 132.72210 }, unseen: { t: 'High Altitude Watch', a: 16.70300, b: 88.70000 }, help: { t: 'Gentle Determination', a: 34.92688, b: 122.19854 } }, keepN = matchMedia('(max-width:860px)').matches ? 1 : 2; let song = null, playing = null;
  async function fetchSong(k) { const q = SONGS[k]; if (q.buf || q.busy || q.bad) return; q.busy = 1; try { const r = await fetch(new URL('mu/' + k + '.mp3', import.meta.url).href); if (!r.ok) throw 0; const d = await r.arrayBuffer(); q.buf = await new Promise((ok, no) => { const z = A.decodeAudioData(d, ok, no); z?.then?.(ok, no); }); q.used = Date.now(); } catch (e) { q.bad = 1; } q.busy = 0; const old = Object.keys(SONGS).filter(n => SONGS[n].buf && n !== song && n !== playing?.k).sort((x, y) => SONGS[x].used - SONGS[y].used); while (Object.values(SONGS).filter(z => z.buf).length > keepN && old.length) SONGS[old.shift()].buf = null; apply(); }
  const spot = p => { const q = SONGS[p.k], t = p.from + A.currentTime - p.t0; return t < q.b ? t : q.a + (t - q.a) % (q.b - q.a); };
  function endSong(f = 2.6) { if (!playing) return; const p = playing, n = A.currentTime; playing = null; SONGS[p.k].at = spot(p); p.g.gain.cancelScheduledValues(n); p.g.gain.setTargetAtTime(0, n, f / 4); try { p.s.stop(n + f * 1.6); } catch (e) { } }
  function runSong() {   // keep the right song playing, or none
    const k = !bt && want.mus && song && !SONGS[song].bad ? song : null; if (playing && playing.k !== k) endSong(); const wait = k && !SONGS[k].buf; if (wait) fetchSong(k);
    if (k && !playing && SONGS[k].buf) { const q = SONGS[k], s = A.createBufferSource(), g = A.createGain(), n = A.currentTime, from = q.at || 0; s.buffer = q.buf; s.loop = true; s.loopStart = q.a; s.loopEnd = q.b; g.gain.setValueAtTime(0, n); g.gain.setTargetAtTime(1, n + .05, from ? .8 : .12); s.connect(g); g.connect(mus); s.start(n + .05, from); q.used = Date.now(); playing = { k, s, g, t0: n + .05, from }; }
    scr.gain.setTargetAtTime(k || bt ? 0 : 1, A.currentTime, .6); return !!k;
  }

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
  // recorded one shots, by the name the page asks for: [sound, loudness, speed]
  let fx = null; const RH = { gear: ['gear', 1.6, 1], whoosh: ['whoosh', 1.7, 1], tick: ['relay', 1, 1.1], chirp: ['tires', 1.7, 1.08], seal: ['seal', 1.5, 1], latch: ['latch', 1.5, 1], chute: ['chute', 1.8, 1], airbag: ['airbag', 1.7, 1] }, PK = { door: ['seal', 1.5, 1], gear: ['gear', 1.6, 1], tip: ['latch', 1.2, .9], bh: ['seal', 1.4, .9], fold: ['latch', 1.5, .9], pod: ['latch', 1.5, .8], mouth: ['', 0, 1, .4], sh: ['', 0, 1, .5] };
  const HITS = {
    chirp(k) { burst({ f0: 2300, f1: 900, d: .32, g: .3 * k, q: 3 }); tone({ f0: 82, f1: 38, d: .38, g: .55 * k }); burst({ type: 'lowpass', f0: 260, d: .5, g: .35 * k }); },
    gear(k) { tone({ f0: 140, f1: 70, d: .09, g: .3 * k, type: 'triangle' }); burst({ type: 'lowpass', f0: 900, f1: 300, d: .07, g: .3 * k }); tone({ f0: 110, f1: 60, d: .12, g: .34 * k, type: 'triangle', at: .22 }); burst({ type: 'lowpass', f0: 700, f1: 250, d: .09, g: .3 * k, at: .22 }); },
    boom(k) { burst({ type: 'lowpass', f0: 420, f1: 60, d: 2.4, g: .9 * k, a: .03 }); tone({ f0: 58, f1: 26, d: 1.8, g: .8 * k, a: .02 }); burst({ f0: 3000, f1: 600, d: .7, g: .2 * k, q: .6 }); },
    whoosh(k) { const n = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(260, n); f.frequency.exponentialRampToValueAtTime(2600, n + .5); f.frequency.exponentialRampToValueAtTime(320, n + 1.15); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(.2 * k, n + .5); g.gain.exponentialRampToValueAtTime(.0005, n + 1.2); s.connect(f); f.connect(g); g.connect(sfx); s.start(n, Math.random()); s.stop(n + 1.3); },
    splash(k) { burst({ type: 'highpass', f0: 1400, f1: 500, d: 2.2, g: .34 * k, a: .25, q: .5 }); burst({ type: 'lowpass', f0: 500, f1: 120, d: 1.6, g: .3 * k, a: .3 }); },
    blip(k) { tone({ f0: 880, f1: 1320, d: .5, g: .035 * k, to: mus, rev: true }); tone({ f0: 1320, f1: 1760, d: .6, g: .025 * k, to: mus, rev: true, at: .09 }); },
    ptt(k) { burst({ f0: 2600, f1: 1400, d: .07, g: .16 * k, q: 1.4 }); tone({ f0: 1180, f1: 760, d: .04, g: .05 * k, type: 'square' }); },
    squelch(d) { const n = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.022, n + .05); g.gain.setValueAtTime(.022, n + d); g.gain.linearRampToValueAtTime(0, n + d + .12); s.connect(f); f.connect(g); g.connect(sfx); s.start(n, Math.random() * 2); s.stop(n + d + .2); },
    servo(k, d = .8) { const n = A.currentTime, o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, n); o.frequency.linearRampToValueAtTime(310, n + d * .2); o.frequency.setValueAtTime(310, n + d * .8); o.frequency.linearRampToValueAtTime(170, n + d); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.035 * k, n + .06); g.gain.setValueAtTime(.035 * k, n + d * .85); g.gain.linearRampToValueAtTime(0, n + d); o.connect(f); f.connect(g); g.connect(sfx); o.start(n); o.stop(n + d + .05); burst({ type: 'lowpass', f0: 900, f1: 300, d: .06, g: .22 * k, at: d }); },
    tick(k) { burst({ type: 'highpass', f0: 2600, d: .03, g: .12 * k }); tone({ f0: 900, f1: 600, d: .05, g: .06 * k, type: 'triangle' }); },
    good(k) { tone({ f0: 660, d: .16, g: .11 * k }); tone({ f0: 990, d: .34, g: .11 * k, at: .11 }); },
    bad(k) { tone({ f0: 300, f1: 230, d: .2, g: .14 * k, type: 'triangle' }); tone({ f0: 220, f1: 170, d: .34, g: .14 * k, type: 'triangle', at: .16 }); },
    cut(k) { burst({ type: 'lowpass', f0: 1800, f1: 200, d: .16, g: .05 * k }); }
  };

  // ----- score -----
  const mtof = m => 440 * Math.pow(2, (m - 69 + key) / 12);
  function pluck(f, tt, vel) { const o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.001; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(vel, tt + .012); g.gain.exponentialRampToValueAtTime(.0004, tt + 1.1); o.connect(g); o2.connect(g); g.connect(scr); g.connect(dly); g.connect(rev); o.start(tt); o2.start(tt); o.stop(tt + 1.15); o2.stop(tt + 1.15); }
  function chord(notes, T0) {
    const k = inten, f = A.createBiquadFilter(), g = A.createGain(), E = T0 + CH; f.type = 'lowpass'; f.Q.value = .7;
    f.frequency.setValueAtTime(320 + 900 * k, T0); f.frequency.linearRampToValueAtTime(520 + 2300 * k, T0 + CH * .55); f.frequency.linearRampToValueAtTime(320 + 900 * k, E + 2.6);
    g.gain.setValueAtTime(0, T0); g.gain.linearRampToValueAtTime(.042, T0 + 2.4); g.gain.setValueAtTime(.042, E - .3); g.gain.linearRampToValueAtTime(0, E + 2.8); f.connect(g); g.connect(scr); g.connect(rev);
    notes.forEach((n, i) => { for (const det of [-8, 7]) { const o = A.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det + i * 2; o.connect(f); o.start(T0); o.stop(E + 3); } });
    { const o = A.createOscillator(), b = A.createGain(); o.type = 'sine'; o.frequency.value = mtof(notes[0] - 12); b.gain.setValueAtTime(0, T0); b.gain.linearRampToValueAtTime(.085, T0 + .5); b.gain.setValueAtTime(.085, E - .5); b.gain.linearRampToValueAtTime(0, E + .6); o.connect(b); b.connect(scr); o.start(T0); o.stop(E + .7); }
    { const o = A.createOscillator(), b = A.createGain(); o.type = 'sine'; o.frequency.value = mtof(notes[4] + 24); b.gain.setValueAtTime(0, T0); b.gain.linearRampToValueAtTime(.008 + .01 * k, T0 + CH * .5); b.gain.linearRampToValueAtTime(0, E + 1); o.connect(b); b.connect(rev); o.start(T0); o.stop(E + 1.1); }
    for (let s = 0; s < 16; s++) { const tt = T0 + s * BEAT / 2; if (k < .3 ? s % 4 : (k < .55 ? (s % 2 && rnd() < .55) : rnd() < .12)) continue; pluck(mtof(notes[1 + PAT[s] % 4] + 12 + (s % 8 > 5 ? 12 : 0)), tt, .018 + .05 * k * (s % 4 ? .7 : 1)); }
    if (k > .5) for (let b = 0; b < 8; b++) { const tt = T0 + b * BEAT, o = A.createOscillator(), gg = A.createGain(); o.frequency.setValueAtTime(92, tt); o.frequency.exponentialRampToValueAtTime(40, tt + .2); gg.gain.setValueAtTime(.0001, tt); gg.gain.linearRampToValueAtTime(.15 * (k - .4) * (b % 2 ? .6 : 1), tt + .006); gg.gain.exponentialRampToValueAtTime(.0005, tt + .32); o.connect(gg); gg.connect(scr); o.start(tt); o.stop(tt + .35); }
  }
  function pump() { if (!A || A.state !== 'running') return; if (nextT < A.currentTime) nextT = A.currentTime + .1; while (nextT < A.currentTime + 1.3) { chord(PROG[ci++ % PROG.length], nextT); nextT += CH; } }

  // ----- the light show tune: 120 beats a minute, written here note by note so the lights always know which beat it is -----
  const BPS = 2, DP = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], LEAD = [0, 2, 3, 2, 4, 3, 2, 0, 1, 2, 4, 5, 4, 3, 2, 1], PEN = [69, 72, 74, 76, 79, 81]; let bt = null;
  function beatNote(f, tt, d, v, type, cut) { const o = A.createOscillator(), g = A.createGain(), q = A.createBiquadFilter(); o.type = type; o.frequency.value = f; q.type = 'lowpass'; q.Q.value = 5; q.frequency.setValueAtTime(cut, tt); q.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .22), tt + d); g.gain.setValueAtTime(.0001, tt); g.gain.linearRampToValueAtTime(v, tt + .006); g.gain.exponentialRampToValueAtTime(.0006, tt + d); o.connect(q); q.connect(g); g.connect(bt.g); if (type === 'square') g.connect(bt.e); o.start(tt); o.stop(tt + d + .05); }
  function beatHit(kind, tt, v) { if (kind === 'kick') { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(150, tt); o.frequency.exponentialRampToValueAtTime(42, tt + .13); g.gain.setValueAtTime(v, tt); g.gain.exponentialRampToValueAtTime(.0008, tt + .3); o.connect(g); g.connect(bt.g); o.start(tt); o.stop(tt + .33); return; } const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), hat = kind === 'hat', d = hat ? .05 : .16; s.buffer = noiseB; f.type = hat ? 'highpass' : 'bandpass'; f.frequency.value = hat ? 7500 : 1700; g.gain.setValueAtTime(v, tt); g.gain.exponentialRampToValueAtTime(.0008, tt + d); s.connect(f); f.connect(g); g.connect(bt.g); s.start(tt, Math.random() * 2); s.stop(tt + d + .02); }
  function beatPump() { if (!bt || A.state !== 'running') return; while (bt.t0 + bt.n / (BPS * 4) < A.currentTime + .4) { const n = bt.n++, tt = bt.t0 + n / (BPS * 4), s = n % 16, bar = Math.floor(n / 16), c = DP[bar % 4], full = bar % 16 >= 4; if (s % 4 === 0) beatHit('kick', tt, .5); if (s % 8 === 4 && bar % 16 >= 2) beatHit('clap', tt, .24); if (s % 4 === 2) beatHit('hat', tt, .13); else if (full && s % 2) beatHit('hat', tt, .045); if (s % 4 !== 0 || s === 12) { if (s % 2 === 0) beatNote(mtof(c[0] - 12 + (s === 14 ? 12 : 0)), tt, .2, .2, 'sawtooth', 620); } beatNote(mtof(c[1 + [0, 1, 2, 1, 0, 2, 1, 2][s % 8]] + (s > 7 ? 12 : 0)), tt, .17, .06, 'square', 1200 + 1400 * (bar % 8) / 8); if (full && s % 2 === 0 && (s < 12 || bar % 2)) beatNote(mtof(PEN[LEAD[(n / 2 + bar * 3) % 16]]), tt, .26, .075, 'triangle', 4200); } }

  // ----- narration through the browser's own speech voices -----
  let brit = null; const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  function pickVoice() { if (!synth) return; const v = synth.getVoices(); brit = v.find(x => /en-GB/i.test(x.lang) && /hazel|libby|sonia|female|serena|kate|martha/i.test(x.name)) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  if (synth) { try { pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice); } catch (e) { } }

  return {
    want, hasVoice: !!synth, get started() { return !!A; },
    get on() { return !!A && A.state === 'running'; }, nx() { apply(); },
    start() { try { if (!A) init(); if (A.state !== 'running') A.resume(); apply(); } catch (e) { } },
    // mixer: how loud each bus is, 1 = as mixed. duck: music while someone talks
    level(m, s) { lv.mus = m; lv.sfx = s; apply(); }, duck(v) { if (lv.duck === v) return; lv.duck = v; apply(); },
    peek() { if (!A || A.state !== 'running') return [0, 0]; return [anM, anS].map(a => { a.getFloatTimeDomainData(tdA); let q = 0; for (const v of tdA) q += v * v; return Math.sqrt(q / tdA.length); }); },
    set(k, v) { want[k] = v; apply(); if (k === 'voice' && !v && synth) try { synth.cancel(); } catch (e) { } },
    // which song suits where we are, or null for the built in score
    song(k) { k = SONGS[k] ? k : null; if (k === song) return; song = k; if (A) apply(); },
    now() { return playing ? { k: playing.k, t: SONGS[playing.k].t, at: spot(playing) } : null; },
    stop() { if (A) A.suspend(); },
    get rec() { return !!fx?.ok; }, parts(p) { if (A && A.state === 'running' && want.sfx) fx?.parts(p, PK); },
    hit(n, k = 1, d) { if (!A || A.state !== 'running' || !want.sfx && n !== 'blip') return; if (want.sfx) { if (n === 'servo' && fx?.run('servo', 1.1 * k, d || .8, 1)) { fx.hit('latch', .8 * k, 1.15, 0, (d || .8) - .05); return; } const q = RH[n]; if (q && fx?.hit(q[0], q[1] * k, q[2] * (.96 + Math.random() * .08))) return; } try { HITS[n] && HITS[n](k, d); } catch (e) { } },
    say(text) { if (!synth || !want.voice || !text) return; try { synth.cancel(); const u = new SpeechSynthesisUtterance(text); if (brit) u.voice = brit; u.lang = brit ? brit.lang : 'en-GB'; u.rate = .96; u.pitch = 1; u.volume = .9; synth.speak(u); } catch (e) { } },
    // the light show tune. beatAt says where in the tune we are, in beats, or nothing when it is not playing
    beat(on) { if (!A) return; if (on && !bt) { bt = { n: 0, t0: A.currentTime + .15, g: A.createGain(), e: A.createGain(), id: 0 }; bt.g.gain.value = .62; bt.e.gain.value = .5; bt.g.connect(mus); { const d = A.createDelay(1), fb = A.createGain(); d.delayTime.value = .375; fb.gain.value = .34; bt.e.connect(d); d.connect(fb); fb.connect(d); fb.connect(mus); } bt.id = setInterval(beatPump, 90); beatPump(); apply(); } else if (!on && bt) { const q = bt; bt = null; clearInterval(q.id); q.g.gain.setTargetAtTime(0, A.currentTime, .15); q.e.gain.setTargetAtTime(0, A.currentTime, .15); setTimeout(() => { q.g.disconnect(); q.e.disconnect(); }, 1500); apply(); } },
    beatAt() { return bt && A.state === 'running' ? Math.max(0, (A.currentTime - bt.t0) * BPS) : undefined; },
    // an owl: two soft hoots and a longer one that trembles
    owl() { if (!A || A.state !== 'running' || !want.sfx) return; if (fx?.hit('owl', 1.7, 1, .35)) return; const hoot = (at, d, f, v, tr) => { const n = A.currentTime + at, o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(), q = A.createBiquadFilter(); o.type = 'sine'; o2.type = 'triangle'; for (const [w, m] of [[o, 1], [o2, 2.01]]) { w.frequency.setValueAtTime(f * .9 * m, n); w.frequency.linearRampToValueAtTime(f * m, n + d * .25); w.frequency.linearRampToValueAtTime(f * .88 * m, n + d); } q.type = 'lowpass'; q.frequency.value = 900; g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v, n + d * .22); if (tr) for (let i = 1; i < 9; i++) g.gain.linearRampToValueAtTime(v * (i % 2 ? .45 : .95), n + d * (.22 + i * .08)); g.gain.linearRampToValueAtTime(.0001, n + d); const b = A.createGain(); b.gain.value = .16; o.connect(g); o2.connect(b); b.connect(g); g.connect(q); q.connect(sfx); const w = A.createGain(); w.gain.value = .5; q.connect(w); w.connect(rev); o.start(n); o2.start(n); o.stop(n + d + .05); o2.stop(n + d + .05); }; hoot(.02, .3, 392, .5); hoot(.42, .22, 392, .42); hoot(.95, 1.1, 370, .55, 1); },
    hush() { if (synth) try { synth.cancel(); } catch (e) { } },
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
      const w = Math.pow(clamp(st.kt / 280), 1.5) * (1 - st.space); windG.gain.setTargetAtTime(.55 * w * st.active * clamp(att * 1.6), n, .3); windF.frequency.setTargetAtTime(380 + 1300 * w, n, .4); { const q = clamp(st.fan || 0) ** 1.3; fanG.gain.setTargetAtTime(.1 * q, n, .25); fanF.frequency.setTargetAtTime(380 + 700 * q, n, .3); if (fx?.ok) { fanG.gain.setTargetAtTime(.02 * q, n, .25); windG.gain.setTargetAtTime(.1 * w * st.active * clamp(att * 1.6), n, .3); fx.loop('tfan', .62 * q, .72 + .42 * q, .25); fx.loop('wind', 1.4 * w * (st.active > 0 ? 1 : 0), .74 + st.kt / 620, .3); fx.loop('amb', st.night && st.kt < 12 ? .42 : 0, 1, .9); } }
      lpS.frequency.setTargetAtTime(st.space > .5 ? 320 : 18000, n, .6);
    }
  };
}
