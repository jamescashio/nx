// Sound for the home page: music, a spoken walk along the flight line, the engines of each aircraft as you pass it, and small effects.
// The levels and the on or off switch are shared with every lab through nav.js, so sound follows the visitor around the site.
(() => {
  const $ = (s, r = document) => r.querySelector(s), R = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, MID = { mus: 60, vo: 100, fx: 70 };
  // on a computer that keeps the home page in its own folder, the labs are one step up
  const UP = /\/site\/(index\.html)?$/.test(location.pathname) ? '../' : ''; if (UP) for (const a of document.querySelectorAll('a[href$="/index.html"]')) a.setAttribute('href', UP + a.getAttribute('href'));
  // what the narrator says, in order, and [start, length] of each line in snd/walk-7.mp3. Voice: ElevenLabs, Sandy Soft.
  const LINES = ["Welcome to the NX Cashio Aeronautics Lab. Six aircraft, one idea. Waste less, fly faster, carry more, and come home safe. Shall we walk the line?", "This is Zephyr. Two seats, two electric fans, and a nozzle that points where you want to go. It turns harder than anything else here, so do finish your tea first.", "Pegasus. Seven seats, rising in rows like a theatre, under one long canopy. The back row gets the sky too, which is only fair.", "Tyto is named after the barn owl, and has the same manners. The fans hide on top of the wing. From below, you would hear about as much as you do in a library.", "Pelican stands on four tall legs, so the truck can drive right underneath. Two boxes off, two boxes on, and the aircraft stays exactly where it is.", "Talos has two rotors, four feet, and nobody on board. It weighs less than a concert grand piano, and it is drawn to lift a ton.", "Chiron brings the hospital bed to you. One patient. It lands beside the road, loads up, and heads for the hospital.", "Six aircraft, one lab. None of them has flown yet, so open one up, take it apart, and check our math. When you are done, the little house brings you home."], CUT = [[0.0, 10.62], [10.92, 10.01], [21.23, 9.321], [30.851, 9.29], [40.441, 10.0], [50.741, 8.38], [59.421, 8.06], [67.781, 9.73]], WHO = ['', 'zephyr', 'helios', 'tyto', 'orion', 'talos', 'chiron', ''], HERE = { zephyr: 'zephyr', x5: 'helios', tyto: 'tyto', orion: 'orion', talos: 'talos', chiron: 'chiron' }, SECT = ['top', 'zephyr', 'x5', 'tyto', 'orion', 'talos', 'chiron', 'aircraft'];
  // one more aircraft can join from its own page. Its stop on the walk may have words and no voice yet
  const S7 = window.NX7, X = S7 ? 1 : 0, END = 7 + X; if (S7) { const w = S7.walk; LINES[0] = w.first; LINES.splice(7, 1, w.line, w.last); CUT.splice(0, 8, ...w.cut); WHO.splice(7, 0, S7.k); HERE[S7.k] = S7.k; SECT.splice(7, 0, S7.k); }
  const M = { on: false, ...MID }; let A = null, vG, fG, noise, voice = null, vsrc = null, vend = 0, box = null;
  const lev = k => M[k] ? Math.pow(M[k] / MID[k], k === 'vo' ? 1.4 : 1.7) : 0;

  // ---------- engines: each one is made from a few waves and some noise, so there is nothing to download ----------
  // ['n', filter, Hz, Q, level, beats a second] is noise, [wave, Hz, low pass, level] is a tone
  const ENG = {
    zephyr: [['n', 'bandpass', 820, .5, .20], ['n', 'highpass', 3400, .4, .014], ['sawtooth', 262, 1100, .020], ['sine', 524, 4000, .014], ['sine', 1048, 5000, .005]],
    helios: [['n', 'bandpass', 620, .6, .15], ['triangle', 188, 900, .060], ['sine', 376, 3000, .020], ['sine', 752, 4000, .007]],
    tyto: [['n', 'lowpass', 340, .4, .075], ['sine', 74, 400, .045]],
    orion: [['sawtooth', 58, 520, .075], ['sawtooth', 58.7, 520, .070], ['triangle', 116, 700, .060], ['n', 'bandpass', 330, .5, .13]],
    talos: [['n', 'lowpass', 230, .7, .66, 8.6], ['n', 'bandpass', 900, .6, .08, 8.6], ['triangle', 92, 500, .055]],
    chiron: [['n', 'bandpass', 560, .7, .34, 10.8], ['n', 'lowpass', 170, .7, .44, 10.8], ['sine', 1333, 4000, .008], ['sawtooth', 118, 420, .050]],
    ...(S7 ? { [S7.k]: S7.eng } : {})
  };
  const makeNoise = C => { const b = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  function engine(C, k, out, nb) {
    const g = C.createGain(), par = []; g.gain.value = 0; g.connect(out);
    for (const p of ENG[k]) {
      const v = C.createGain(), f = C.createBiquadFilter(); if (p[0] === 'n') { const s = C.createBufferSource(); s.buffer = nb; s.loop = true; f.type = p[1]; f.frequency.value = p[2]; f.Q.value = p[3]; v.gain.value = p[5] ? p[4] * .42 : p[4]; s.connect(f).connect(v).connect(g); s.start(0, Math.random() * 1.9); par.push([f.frequency, p[2]]); if (p[5]) { const l = C.createOscillator(), q = C.createGain(); l.type = 'triangle'; l.frequency.value = p[5]; q.gain.value = p[4] * .58; l.connect(q).connect(v.gain); l.start(); par.push([l.frequency, p[5]]); } }
      else { const o = C.createOscillator(); o.type = p[0]; o.frequency.value = p[1]; f.type = 'lowpass'; f.frequency.value = p[2]; v.gain.value = p[3]; o.connect(f).connect(v).connect(g); o.start(); par.push([o.frequency, p[1]]); }
    }
    return { g, set(level, speed, t = .12) { const n = C.currentTime; g.gain.setTargetAtTime(level, n, t); for (const [a, b] of par) a.setTargetAtTime(b * speed, n, t); } };
  }
  const eng = {}, solo = { k: '', t: 0 }; let wind = null, rush = null;
  function start() {
    if (A) { A.resume(); return; } A = new (window.AudioContext || window.webkitAudioContext)(); vG = A.createGain(); fG = A.createGain(); const lim = A.createDynamicsCompressor(); vG.connect(lim); fG.connect(lim); lim.connect(A.destination); noise = makeNoise(A); fG.gain.value = 0; levels();
    const nz = (type, hz, q) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(fG); s.start(); return { f: f.frequency, g: g.gain }; }; wind = nz('lowpass', 260, .3); rush = nz('bandpass', 700, .8);
    fetch('snd/walk-7.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const p = A.decodeAudioData(b, ok, no); p && p.catch && p.catch(no); })).then(b => { voice = S7 ? S7.walk.mend(b, A) : b; }).catch(() => { voice = null; });
  }
  const levels = () => { if (!A) return; const n = A.currentTime; vG.gain.setTargetAtTime(M.on ? lev('vo') : 0, n, .05); fG.gain.setTargetAtTime(M.on ? lev('fx') * (talking() ? .5 : 1) : 0, n, .12); }, talking = () => !!vsrc && A.currentTime < vend;
  const blip = (hz, to, len, v) => { if (!M.on || !A || !M.fx) return; const n = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hz, n); o.frequency.exponentialRampToValueAtTime(to, n + len); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .005); g.gain.exponentialRampToValueAtTime(.0004, n + len); o.connect(g).connect(fG); o.start(n); o.stop(n + len + .02); };
  const press = () => blip(620, 900, .09, .07), brush = () => blip(1500, 1650, .035, .012), gate = () => { blip(392, 392, .5, .05); setTimeout(() => blip(587, 587, .7, .045), 110); };

  // ---------- which aircraft is close, and how fast you are moving ----------
  let lastP = null, near = '', cards = {}; for (const [id, k] of Object.entries(HERE)) { const e = document.getElementById(id); if (e) new IntersectionObserver(q => { cards[k] = q[q.length - 1].intersectionRatio; }, { threshold: [0, .15, .3, .45, .6, .8] }).observe(e); }
  setInterval(() => {
    if (!A || !M.on || A.state !== 'running') return; levels(); const T = window.nxTour, run = $('.run'), r = run.getBoundingClientRect(), inRun = !!T && r.bottom > innerHeight * .5, W = {}; let sp = 0, up = 1;
    if (inRun) { const p = T.P; for (let i = 1; i < END; i++) { const w = ss(i + .08, i + .34, p) * (1 - ss(i + .55, i + 1, p)); if (w > .01) { W[WHO[i]] = w; up = .8 + .42 * ss(i + .1, i + .9, p); } } if (p > 6.75 + X) for (const k in ENG) W[k] = .16 * ss(6.75 + X, 7.1 + X, p); sp = lastP === null ? 0 : Math.abs(p - lastP) / .09; lastP = p; }
    else { lastP = null; for (const k in cards) if (cards[k] > .3) W[k] = .3 * ss(.3, .7, cards[k]); }
    const one = performance.now() < solo.t ? solo.k : ''; if (one) for (const k in ENG) W[k] = k === one ? .9 : 0;
    for (const k in ENG) { const w = (NXMOVE() || one ? W[k] : 0) || 0; if (w && !eng[k]) eng[k] = engine(A, k, fG, noise); if (eng[k]) eng[k].set(w * .9, w ? .55 + .45 * w * up : .4, .16); }
    const top = $('.hero').getBoundingClientRect().bottom > 80, n = A.currentTime; wind.g.setTargetAtTime(0, n, .5); rush.g.setTargetAtTime(Math.min(.16, sp * .10), n, .12); rush.f.setTargetAtTime(420 + Math.min(1600, sp * 1100), n, .12);
  }, 90);
  const NXMOVE = () => !window.NX || NX.on;

  // ---------- the panel ----------
  const btn = $('#sb'), OFF = '<path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/>', ON = '<path d="M16 9a4.200 4.200 0 0 1 0 6M18.700 6.400a8 8 0 0 1 0 11.200"/>';
  const paint = () => { btn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z"/>${M.on ? ON : OFF}</svg>`; btn.setAttribute('aria-label', M.on ? 'Sound, on' : 'Sound, off'); if (!box) return; for (const k in MID) { const i = $(`[data-v=${k}]`, box); if (+i.value !== M[k]) i.value = M[k]; i.style.setProperty('--p', M[k] + '%'); $(`[data-o=${k}]`, box).textContent = M[k] ? M[k] + '%' : 'Off'; } const b = $('.sm', box); b.textContent = M.on ? 'Turn the sound off' : 'Turn the sound on'; };
  const turn = v => { M.on = v; if (v) start(); else { talk(-1); if (walk) hold(); } levels(); paint(); };
  function panel(v) {
    if (!box) { box = document.createElement('div'); box.className = 'sp'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Sound'); box.innerHTML = `<b>Sound</b>${[['mus', 'Music'], ['vo', 'Voice'], ['fx', 'Effects']].map(([k, n]) => `<label>${n}<output data-o="${k}"></output><input type="range" min="0" max="100" data-v="${k}"></label>`).join('')}<button type="button" class="sm"></button><p>It stays on as you move around the site.</p>`; document.body.append(box); box.addEventListener('input', e => { const k = e.target.dataset.v; if (!k) return; M[k] = +e.target.value; if (!M.on) turn(true); levels(); paint(); }); box.addEventListener('change', e => { if (e.target.dataset.v === 'fx') press(); if (e.target.dataset.v === 'vo' && voice && !walk) talk(0, 1.9); }); $('.sm', box).addEventListener('click', () => turn(!M.on)); document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !btn.contains(e.target)) panel(false); }); }
    box.hidden = !v; btn.setAttribute('aria-expanded', v); if (v) { const r = btn.getBoundingClientRect(); box.style.top = r.bottom + 8 + 'px'; box.style.left = Math.max(12, Math.min(innerWidth - box.offsetWidth - 12, r.right - box.offsetWidth + 60)) + 'px'; } paint();
  }
  btn.addEventListener('click', () => { const v = !box || box.hidden; if (v && !M.on) turn(true); panel(v); }); addEventListener('keydown', e => { if (e.key === 'Escape' && box && !box.hidden) { panel(false); btn.focus(); } }); addEventListener('scroll', () => { if (box && !box.hidden && Math.abs(btn.getBoundingClientRect().bottom + 8 - parseFloat(box.style.top)) > 30) panel(false); }, { passive: true });

  // ---------- the narrator ----------
  function talk(i, cut) { if (vsrc) { try { vsrc.stop(); } catch (e) { } vsrc = null; } if (i < 0 || !voice || !A || !CUT[i]) return 0; const [s, d] = CUT[i], n = cut || d; vsrc = A.createBufferSource(); vsrc.buffer = voice; vsrc.connect(vG); vsrc.start(A.currentTime + .02, s, n); vend = A.currentTime + n; return n; }

  // ---------- the walk: the page scrolls itself from stop to stop while she talks ----------
  let walk = null, bar = null; const go = $('#walkB'), pans = () => [...document.querySelectorAll('.pn p')];
  const live = () => R.classList.contains('l3') && window.nxTour, yOf = p => { const run = $('.run'), hero = $('.hero'), r = run.getBoundingClientRect(), d = r.height - hero.getBoundingClientRect().height; return scrollY + r.top + p / (8 + X) * d; };
  const put = p => { const y = yOf(p); if (Math.abs(y - scrollY) > .4) scrollTo({ top: y, behavior: 'instant' }); };
  const words = v => pans().forEach((e, i) => { e.dataset.w ??= e.textContent; e.textContent = v && LINES[i + 1] ? LINES[i + 1] : e.dataset.w; });
  const ui = () => { if (!walk) { bar?.remove(); bar = null; return; } if (!bar) { bar = document.createElement('div'); bar.className = 'wk'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Spoken tour'); bar.innerHTML = '<button type="button" data-w="play"></button><button type="button" data-w="next">Next</button><button type="button" data-w="end">End tour</button><span role="status"></span>'; document.body.append(bar); bar.addEventListener('click', e => { const k = e.target.closest('[data-w]')?.dataset.w; if (k === 'play') walk.held ? carry() : hold(); else if (k === 'next') step(walk.i + 1); else if (k === 'end') end(); }); } $('[data-w=play]', bar).textContent = walk.held ? 'Carry on' : 'Pause'; const cap = !walk.i || !live(); $('span', bar).textContent = cap ? LINES[walk.i] : ''; $('span', bar).hidden = !cap; bar.classList.toggle('wkl', cap); bar.classList.toggle('wks', cap && walk.i > 0); };
  const hold = () => { if (!walk || walk.held) return; walk.held = true; talk(-1); ui(); }, carry = () => { walk.held = false; step(walk.i); }, end = () => { walk = null; talk(-1); words(false); ui(); go.disabled = false; };
  // while she reads line i the camera drifts from a to b around that stop, so the aircraft turns as you listen
  const from = i => i === 0 ? 0 : i === END ? 7.3 + X : i - .24, to = i => i === 0 ? 0 : i === END ? 7.75 + X : i + .22;
  function step(i) {
    if (!walk) return; if (i > END) return end(); walk.i = i; walk.held = false; const now = performance.now(); walk.p0 = live() ? nxTour.P : 0; walk.t0 = now; walk.mv = i === 0 ? .6 : live() ? (i === END ? 4.2 : 3.4) : 1.4; walk.said = false; walk.len = CUT[i] ? CUT[i][1] : S7.walk.secs; talk(-1); if (i) gate();
    if (!live()) { const e = document.getElementById(SECT[i]) || document.body; e.scrollIntoView({ behavior: NXMOVE() ? 'smooth' : 'instant', block: 'start' }); } ui();
  }
  function frame(t) {
    if (!walk) return; requestAnimationFrame(frame); if (walk.held || document.hidden) return; const s = (t - walk.t0) / 1000, i = walk.i, lead = i ? Math.min(1.5, walk.mv * .4) : 0;
    if (!walk.said && s > walk.mv - lead) { walk.said = true; walk.ts = s; talk(i); levels(); }
    if (live()) { const u = clamp(s / walk.mv), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; let p = walk.p0 + (from(i) - walk.p0) * e; if (s > walk.mv) p = from(i) + (to(i) - from(i)) * clamp((s - walk.mv) / Math.max(1, walk.len - lead + .9)); if (NXMOVE()) put(p); else if (walk.jumped !== i) { walk.jumped = i; put(i === END ? 7.6 + X : i); } }
    if (walk.said && s > walk.ts + walk.len + (i === END ? 1.6 : .9)) step(i + 1);
  }
  async function begin() {
    if (walk) return end(); go.disabled = true; if (!M.on) turn(true); else start(); const label = go.lastChild.textContent; go.lastChild.textContent = ' Getting ready'; const t0 = performance.now(); while (performance.now() - t0 < 14000 && ((!voice && performance.now() - t0 < 6000) || (R.classList.contains('l3') && !window.nxTour))) await new Promise(r => setTimeout(r, 120)); go.lastChild.textContent = label; go.disabled = false; walk = { i: 0 }; words(true); scrollTo({ top: 0, behavior: 'instant' }); if (window.nxTour && live()) nxTour.P = Math.min(nxTour.P, .02); step(0); requestAnimationFrame(frame);
  }
  go.addEventListener('click', begin); for (const e of ['wheel', 'touchmove']) addEventListener(e, x => { if (walk && !walk.held && !x.target.closest?.('.wk,.sp')) hold(); }, { passive: true }); addEventListener('keydown', e => { if (walk && !walk.held && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && !e.target.closest?.('button,input,select')) hold(); }); document.addEventListener('click', e => { if (walk && !walk.held && e.target.closest('.ln button,.nav a,.strip a')) hold(); }, true);

  // ---------- small effects, music, and the switch that all pages share ----------
  document.addEventListener('click', e => { if (e.target.closest('button,a,select,summary') && !e.target.closest('.sp')) press(); }); let hov = null; document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('button,a'); if (b && b !== hov) brush(); hov = b; });
  document.addEventListener('visibilitychange', () => { if (!A) return; document.hidden ? (A.suspend(), walk && hold()) : M.on && A.resume(); });
  paint(); NXN.sound({ btn: '#sb,#walkB', on: () => M.on, set: turn, get: () => ({ mus: M.mus / MID.mus, vo: M.vo / MID.vo, fx: M.fx / MID.fx }), put: l => { for (const k in MID) M[k] = Math.min(100, Math.round((l[k] ?? 1) * MID[k])); levels(); paint(); } });
  const song = NXN.tune({ on: () => M.on, vol: () => lev('mus') * .3, duck: () => !!A && talking(), src: () => 'snd/home.mp3' });
  window.nxSound = { hear(k, s = 4.5) { if (!k) { solo.t = 0; return; } if (!M.on) turn(true); if (!M.fx) { M.fx = MID.fx; levels(); paint(); } talk(-1); solo.k = k; solo.t = performance.now() + s * 1000; }, M, ENG, engine, makeNoise, get walk() { return walk; }, get talking() { return !!A && talking(); }, get voice() { return !!voice; }, song, eng, begin, step, end, CUT, LINES };
})();
