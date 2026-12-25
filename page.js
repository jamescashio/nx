// Sound for the smaller pages of the site: the same music and small effects as the home page, on the same shared switch. See nav.js.
(() => {
  const btn = document.getElementById('sb'), M = { on: false, mus: 60, vo: 100, fx: 70 }, MID = { mus: 60, vo: 100, fx: 70 }; let A = null;
  const OFF = '<path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/>', ON = '<path d="M16 9a4.200 4.200 0 0 1 0 6M18.700 6.400a8 8 0 0 1 0 11.200"/>';
  const paint = () => { btn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z"/>${M.on ? ON : OFF}</svg>`; btn.setAttribute('aria-label', M.on ? 'Turn the sound off' : 'Turn the sound on'); btn.title = btn.getAttribute('aria-label'); };
  const turn = v => { M.on = v; if (v) { A ??= new (window.AudioContext || window.webkitAudioContext)(); A.resume(); } paint(); };
  const blip = (hz, to, len, v) => { if (!M.on || !A || !M.fx) return; const n = A.currentTime, o = A.createOscillator(), g = A.createGain(); v *= Math.pow(M.fx / 70, 1.7); o.frequency.setValueAtTime(hz, n); o.frequency.exponentialRampToValueAtTime(to, n + len); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .005); g.gain.exponentialRampToValueAtTime(.0004, n + len); o.connect(g).connect(A.destination); o.start(n); o.stop(n + len + .02); };
  document.addEventListener('click', e => { if (e.target.closest('button,a,summary') && !e.target.closest('[data-h]')) blip(620, 900, .09, .07); });
  btn.removeAttribute('aria-expanded'); btn.addEventListener('click', () => turn(!M.on)); paint();
  NXN.sound({ btn: '#sb', on: () => M.on, set: turn, get: () => ({ mus: M.mus / MID.mus, vo: M.vo / MID.vo, fx: M.fx / MID.fx }), put: l => { for (const k in MID) M[k] = Math.min(100, Math.round((l[k] ?? 1) * MID[k])); } });
  // the music stops while a sound test on this page plays, so a whisper stays a whisper
  const test = () => !!document.querySelector('[data-h][aria-pressed=true]'); NXN.tune({ on: () => M.on && !test(), vol: () => Math.pow(M.mus / MID.mus, 1.7) * .3, src: () => 'snd/home.mp3' });
})();
