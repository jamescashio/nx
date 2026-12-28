// NX Cashio Flight Studio · sound: recorded engine loops, synthesized wind and one shots, and a generative score
import { VO, lineKey } from './vo.js';
import { FXM } from './thrum.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Chords as MIDI notes, low to high. Two four bar halves in D minor and its relatives.
const PROG = [[50, 57, 60, 64, 65], [46, 53, 57, 60, 62], [53, 57, 60, 64, 67], [48, 55, 57, 62, 64], [43, 53, 58, 62, 57], [53, 57, 62, 65, 60], [46, 53, 58, 62, 57], [45, 52, 57, 62, 64]];
const PAT = [0, 2, 1, 3, 2, 0, 3, 1, 0, 3, 2, 1, 3, 2, 0, 2], BEAT = 60 / 66, CH = BEAT * 8;

// Music by cashio, made with Suno. Loop points in seconds.
export const SONGS = {
  work: { t: 'Built to Work', f: 'draft-horse', loop: [14.7500, 108.4078] }, ton: { t: 'Dependable Force', f: 'one-ton', loop: [12.5600, 103.1122] },
  bay: { t: 'Open Water at Sunrise', f: 'across-the-bay', loop: [7.6000, 109.9793] }, line: { t: 'Watchful Ground', f: 'hold-the-line', loop: [7.6200, 90.1178] }
};
export const SONG_OF = { show: 'work', mk2: 'work', size: 'work', cost: 'work', proof: 'work', lift: 'ton', parts: 'ton', pow: 'ton', cool: 'ton', air: 'ton', fly: 'bay', rng: 'bay', safe: 'line', ctl: 'line', sway: 'line' };

export function makeAudio(base) {
  let A = null, master, sfx, mus, gen, vox, rev, dly, lpS, wind, windF, windG, noiseB, timer = 0, nextT = 0, ci = 0, inten = .25, key = 0;
  const bufs = {}, loading = {}, voices = {}, want = { sfx: true, mus: true, voice: false }, vol = { mus: 1, sfx: 1, vox: .9 }; let duck = 1;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function init() {
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createDynamicsCompressor(); master.threshold.value = -11; master.knee.value = 10; master.ratio.value = 3; master.attack.value = .008; master.release.value = .28;
    const out = A.createGain(); out.gain.value = .95; master.connect(out); out.connect(A.destination);
    sfx = A.createGain(); sfx.gain.value = 0; lpS = A.createBiquadFilter(); lpS.type = 'lowpass'; lpS.frequency.value = 18000; sfx.connect(lpS); lpS.connect(master); fx = window.NXP?.fx?.(A, sfx, base + 'fx.mp3?v=b970eeb6', FXM, .85) || null;
    mus = A.createGain(); mus.gain.value = 0; mus.connect(master); gen = A.createGain(); gen.connect(mus); vox = A.createGain(); vox.gain.value = vol.vox; vox.connect(master);
    // hall: decaying stereo noise as the impulse response
    const L = Math.floor(A.sampleRate * 3.8), ir = A.createBuffer(2, L, A.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const x = i / L; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .4 * x); d[i] = lp * Math.pow(1 - x, 2.6) * (i < 400 ? i / 400 : 1); } }
    rev = A.createConvolver(); rev.buffer = ir; const rg = A.createGain(); rg.gain.value = .9; rev.connect(rg); rg.connect(gen);
    dly = A.createDelay(2); dly.delayTime.value = BEAT * .75; const fb = A.createGain(); fb.gain.value = .36; const dl = A.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400; dly.connect(dl); dl.connect(fb); fb.connect(dly); dl.connect(gen); dl.connect(rev);
    noiseB = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); { const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    wind = A.createBufferSource(); wind.buffer = noiseB; wind.loop = true; windF = A.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = .45; windG = A.createGain(); windG.gain.value = 0; wind.connect(windF); windF.connect(windG); windG.connect(sfx); wind.start();
    apply();
  }
  function apply() { if (!A) return; const n = A.currentTime; sfx.gain.setTargetAtTime(want.sfx ? .6 * vol.sfx : 0, n, .08); vox.gain.setTargetAtTime(vol.vox * 1.1, n, .06); mus.gain.setTargetAtTime(want.mus ? .5 * vol.mus * duck * window.NXP.hush : 0, n, want.mus && vol.mus > 0 ? (duck < 1 ? .18 : .45) : .06); /* level 0 or sound off: close in about a third of a second, not three */ if (want.mus && !timer) { nextT = Math.max(nextT, n + .15); timer = setInterval(pump, 240); pump(); } if (!want.mus && timer) { clearInterval(timer); timer = 0; } tune(); }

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
  let fx = null; const RH = { gear: ['latch', 1.5, 1], whoosh: ['whoosh', 1.7, 1], hook: ['hook', 1.5, 1], clamp: ['clamp', 1.6, 1], box: ['box', 1.7, 1], creak: ['creak', 1.1, 1], relay: ['relay', 1.3, 1], chute: ['chute', 1.8, 1], squelch: ['caution', 3.6, 1] }, PK = { nose: ['latch', 1.5, .9], fold: ['latch', 1.5, 1], lid: ['latch', 1.2, 1.1], hood: ['latch', 1.2, 1.2], bf: ['latch', 1.5, .85], foot: ['latch', 1.2, 1], foot2: ['latch', 1.2, .95], pin: ['hook', 1.4, .9], roll: ['clamp', 1.4, 1], vent: ['', 0, 1, .6], turn: ['', 0, 1, .5] };
  const HITS = {
    chirp(k) { burst({ f0: 2300, f1: 900, d: .32, g: .3 * k, q: 3 }); tone({ f0: 82, f1: 38, d: .38, g: .55 * k }); burst({ type: 'lowpass', f0: 260, d: .5, g: .35 * k }); },
    gear(k) { tone({ f0: 140, f1: 70, d: .09, g: .3 * k, type: 'triangle' }); burst({ type: 'lowpass', f0: 900, f1: 300, d: .07, g: .3 * k }); tone({ f0: 110, f1: 60, d: .12, g: .34 * k, type: 'triangle', at: .22 }); burst({ type: 'lowpass', f0: 700, f1: 250, d: .09, g: .3 * k, at: .22 }); },
    boom(k) { burst({ type: 'lowpass', f0: 420, f1: 60, d: 2.4, g: .9 * k, a: .03 }); tone({ f0: 58, f1: 26, d: 1.8, g: .8 * k, a: .02 }); burst({ f0: 3000, f1: 600, d: .7, g: .2 * k, q: .6 }); },
    whoosh(k) { const n = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(260, n); f.frequency.exponentialRampToValueAtTime(2600, n + .5); f.frequency.exponentialRampToValueAtTime(320, n + 1.15); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(.2 * k, n + .5); g.gain.exponentialRampToValueAtTime(.0005, n + 1.2); s.connect(f); f.connect(g); g.connect(sfx); s.start(n, Math.random()); s.stop(n + 1.3); },
    splash(k) { burst({ type: 'highpass', f0: 1400, f1: 500, d: 2.2, g: .34 * k, a: .25, q: .5 }); burst({ type: 'lowpass', f0: 500, f1: 120, d: 1.6, g: .3 * k, a: .3 }); },
    blip(k) { tone({ f0: 880, f1: 1320, d: .5, g: .035 * k }); tone({ f0: 1320, f1: 1760, d: .6, g: .025 * k, at: .09 }); },
    ptt(k) { burst({ f0: 2600, f1: 1400, d: .07, g: .16 * k, q: 1.4 }); tone({ f0: 1180, f1: 760, d: .04, g: .05 * k, type: 'square' }); },
    squelch(d) { const n = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.022, n + .05); g.gain.setValueAtTime(.022, n + d); g.gain.linearRampToValueAtTime(0, n + d + .12); s.connect(f); f.connect(g); g.connect(sfx); s.start(n, Math.random() * 2); s.stop(n + d + .2); },
    cut(k) { burst({ type: 'lowpass', f0: 1800, f1: 200, d: .16, g: .05 * k }); }
  };

  // ----- songs: one per group of areas. Each plays its opening once, then goes round between two matching bars -----
  let song = null, live = null, songT = 0, onSong = null; const decks = {};
  const quiet = () => !!(live || (song && decks[song]?.st === 'wait')); // the built in score plays only where there is no song
  const now = () => { const n = live ? SONGS[live.k].t : ''; if (onSong) onSong(n); };
  function lift(secs) { const d = live; if (!d) return; live = null; const n = A.currentTime, [a, b] = SONGS[d.k].loop; let x = d.at + Math.max(0, n - d.t0); if (x > b) x = a + (x - a) % (b - a); decks[d.k].pos = x; d.g.gain.cancelScheduledValues(n); d.g.gain.setTargetAtTime(0, n, secs / 4); try { d.s.stop(n + secs * 1.5); } catch (e) { } }
  async function deck(k) { let d = decks[k]; if (d?.buf || d?.st === 'wait' || d?.st === 'no') return; d = decks[k] = { pos: 0, ...d, st: 'wait' }; const late = setTimeout(() => { if (d.st === 'wait') d.st = 'slow'; }, 5000);
    try { const r = await fetch(base + 'mu/' + SONGS[k].f + '.mp3'); if (!r.ok) throw 0; d.buf = await A.decodeAudioData(await r.arrayBuffer()); d.st = 'ok'; } catch (e) { d.st = 'no'; } clearTimeout(late); d.used = performance.now();
    const keep = Object.keys(decks).filter(q => decks[q].buf).sort((p, q) => decks[q].used - decks[p].used); for (const q of keep.slice(matchMedia('(pointer: coarse)').matches ? 2 : 4)) if (q !== live?.k && q !== song) decks[q].buf = null; tune(); }
  function tune() {
    if (!A) return; const k = want.mus ? song : null; if (live && live.k !== k) { lift(1.4); now(); } if (!k) { gen.gain.setTargetAtTime(1, A.currentTime, .6); return; } if (live) return; const d = decks[k]; if (!d?.buf) { deck(k); if (decks[k].st !== 'wait') gen.gain.setTargetAtTime(1, A.currentTime, .6); return; }
    const n = A.currentTime + .04, s = A.createBufferSource(), g = A.createGain(), [a, b] = SONGS[k].loop; s.buffer = d.buf; s.loop = true; s.loopStart = a; s.loopEnd = b; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + (d.pos ? 1.2 : .25)); s.connect(g); g.connect(mus); s.start(n, d.pos); d.used = performance.now(); live = { k, s, g, at: d.pos, t0: n }; gen.gain.setTargetAtTime(0, n, .35); now();
  }

  // ----- score -----
  const mtof = m => 440 * Math.pow(2, (m - 69 + key) / 12);
  function pluck(f, tt, vel) { const o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.001; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(vel, tt + .012); g.gain.exponentialRampToValueAtTime(.0004, tt + 1.1); o.connect(g); o2.connect(g); g.connect(gen); g.connect(dly); g.connect(rev); o.start(tt); o2.start(tt); o.stop(tt + 1.15); o2.stop(tt + 1.15); }
  function chord(notes, T0) {
    const k = inten, f = A.createBiquadFilter(), g = A.createGain(), E = T0 + CH; f.type = 'lowpass'; f.Q.value = .7;
    f.frequency.setValueAtTime(320 + 900 * k, T0); f.frequency.linearRampToValueAtTime(520 + 2300 * k, T0 + CH * .55); f.frequency.linearRampToValueAtTime(320 + 900 * k, E + 2.6);
    g.gain.setValueAtTime(0, T0); g.gain.linearRampToValueAtTime(.042, T0 + 2.4); g.gain.setValueAtTime(.042, E - .3); g.gain.linearRampToValueAtTime(0, E + 2.8); f.connect(g); g.connect(gen); g.connect(rev);
    notes.forEach((n, i) => { for (const det of [-8, 7]) { const o = A.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = det + i * 2; o.connect(f); o.start(T0); o.stop(E + 3); } });
    { const o = A.createOscillator(), b = A.createGain(); o.type = 'sine'; o.frequency.value = mtof(notes[0] - 12); b.gain.setValueAtTime(0, T0); b.gain.linearRampToValueAtTime(.085, T0 + .5); b.gain.setValueAtTime(.085, E - .5); b.gain.linearRampToValueAtTime(0, E + .6); o.connect(b); b.connect(gen); o.start(T0); o.stop(E + .7); }
    { const o = A.createOscillator(), b = A.createGain(); o.type = 'sine'; o.frequency.value = mtof(notes[4] + 24); b.gain.setValueAtTime(0, T0); b.gain.linearRampToValueAtTime(.008 + .01 * k, T0 + CH * .5); b.gain.linearRampToValueAtTime(0, E + 1); o.connect(b); b.connect(rev); o.start(T0); o.stop(E + 1.1); }
    for (let s = 0; s < 16; s++) { const tt = T0 + s * BEAT / 2; if (k < .3 ? s % 4 : (k < .55 ? (s % 2 && rnd() < .55) : rnd() < .12)) continue; pluck(mtof(notes[1 + PAT[s] % 4] + 12 + (s % 8 > 5 ? 12 : 0)), tt, .018 + .05 * k * (s % 4 ? .7 : 1)); }
    if (k > .5) for (let b = 0; b < 8; b++) { const tt = T0 + b * BEAT, o = A.createOscillator(), gg = A.createGain(); o.frequency.setValueAtTime(92, tt); o.frequency.exponentialRampToValueAtTime(40, tt + .2); gg.gain.setValueAtTime(.0001, tt); gg.gain.linearRampToValueAtTime(.15 * (k - .4) * (b % 2 ? .6 : 1), tt + .006); gg.gain.exponentialRampToValueAtTime(.0005, tt + .32); o.connect(gg); gg.connect(gen); o.start(tt); o.stop(tt + .35); }
  }
  function pump() { if (!A || A.state !== 'running' || quiet()) return; if (nextT < A.currentTime) nextT = A.currentTime + .1; while (nextT < A.currentTime + 1.3) { chord(PROG[ci++ % PROG.length], nextT); nextT += CH; } }

  // ----- narration: recorded lines, one file per scene. The browser's own voice steps in only where a line or its file is missing -----
  const reels = {}; let clipNow = null, clipN = 0;
  const reel = f => reels[f] ||= fetch(base + 'vo/' + f + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => A.decodeAudioData(b)).catch(() => null);
  function cutClip() { clipN++; if (clipNow) { const { s, g } = clipNow; clipNow = null; const n = A.currentTime; g.gain.setTargetAtTime(0, n, .03); try { s.stop(n + .15); } catch (e) { } } }
  async function clip(v, text) {
    cutClip(); const id = clipN, b = await reel(v[0]); if (id !== clipN || !want.voice) return; if (!b) { speak(text); return; }
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.connect(g); g.connect(vox); s.start(A.currentTime + .02, v[1], v[2]); clipNow = { s, g }; duck = .42; apply(); s.onended = () => { if (clipNow?.s === s) { clipNow = null; duck = 1; apply(); } };
  }

  // ----- narration through the browser's own speech voices -----
  let brit = null; const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  function pickVoice() { if (!synth) return; const v = synth.getVoices(); brit = v.find(x => /en-GB/i.test(x.lang) && /hazel|libby|sonia|female|serena|kate|martha/i.test(x.name)) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  if (synth) { try { pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice); } catch (e) { } }

  function speak(text) { if (!synth) return; try { synth.cancel(); const u = new SpeechSynthesisUtterance(text); if (brit) u.voice = brit; u.lang = brit ? brit.lang : 'en-GB'; u.rate = .96; u.pitch = 1; u.volume = Math.min(1, vol.vox); u.onstart = () => { duck = .42; apply(); }; u.onend = u.onerror = () => { duck = 1; apply(); }; if (vol.vox > .01) synth.speak(u); } catch (e) { } }

  return {
    want, hasVoice: !!synth, get started() { return !!A; },
    get on() { return !!A && A.state === 'running'; }, nx() { apply(); },
    start() { try { if (!A) init(); if (A.state !== 'running') A.resume(); apply(); } catch (e) { } },
    set(k, v) { want[k] = v; apply(); if (k === 'voice' && !v) { if (A) { cutClip(); duck = 1; apply(); } if (synth) try { synth.cancel(); } catch (e) { } } },
    stop() { if (A) A.suspend(); },
    parts(p) { if (A && A.state === 'running' && want.sfx) fx?.parts(p, PK); },
    hit(n, k = 1) { if (!A || A.state !== 'running' || !want.sfx) return; { const q = RH[n]; if (q && fx?.hit(q[0], q[1] * k, q[2] * (.96 + Math.random() * .08))) return; } try { HITS[n] && HITS[n](k); } catch (e) { } },
    say(text) { if (!want.voice || !text) return; const v = VO[lineKey(text)]; if (v && A) { if (synth) try { synth.cancel(); } catch (e) { } clip(v, text); } else { if (A) cutClip(); speak(text); } },
    // how long the recorded line takes, or 0 when nothing will be heard
    len(text) { return want.voice && A && A.state === 'running' && vol.vox > .01 ? VO[lineKey(text)]?.[2] || 0 : 0; },
    cue(text) { const v = A && want.voice && text && VO[lineKey(text)]; if (v) reel(v[0]); },
    get speaking() { return !!clipNow; },
    hush() { duck = 1; if (A) cutClip(); apply(); if (synth) try { synth.cancel(); } catch (e) { } },
    vol(k, v) { vol[k] = v; apply(); },
    // pick the song for an area; a short wait skips areas you only pass through
    song(k) { if (k === song) return; clearTimeout(songT); songT = setTimeout(() => { song = k; tune(); }, A && want.mus ? 350 : 0); },
    get playing() { return live ? { k: live.k, t: SONGS[live.k].t, s: (() => { const [a, b] = SONGS[live.k].loop, x = live.at + A.currentTime - live.t0; return x > b ? a + (x - a) % (b - a) : x; })() } : null; }, set onSong(f) { onSong = f; now(); },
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
