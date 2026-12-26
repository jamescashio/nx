// More to play with on the home page: a flight rail that follows your scroll, a race, cards that lean toward
// the pointer, and a contrail that crosses the sky when the page is left alone. The page reads the same without it.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], R = document.documentElement;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let on = window.NX ? !!NX.on : !matchMedia('(prefers-reduced-motion:reduce)').matches; R.classList.toggle('wow', on);

  // ---------- the flight rail: where you are on the page, and a way to jump ----------
  const STOPS = [['top', 'Top'], ['aircraft', 'Aircraft'], ['compare', 'Compare'], ['data', 'Flight data'], ['rivals', 'Costs'], ['race', 'Race'], ['range', 'Range'], ['tech', 'Tech'], ['why', 'Why electric'], ['worth', 'Worth it'], ['next', 'What is next'], ['build', 'Build one'], ['names', 'Names'], ['labs', 'Labs']].filter(q => $('#' + q[0]));
  const rail = document.createElement('nav'); rail.id = 'nxrail'; rail.setAttribute('aria-label', 'Where you are on this page');
  rail.innerHTML = `<i class="rt"></i><i class="rf"></i><svg class="rp" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 23l-2.200-7.500L1 12v-2l9-1.500V4c0-2 1-3.500 2-3.500S14 2 14 4v4.500l9 1.500v2l-8.800 3.500z"/></svg>` + STOPS.map(([k, n]) => `<a href="#${k}" data-k="${k}"><span>${n}</span></a>`).join('');
  const bar = document.createElement('i'); bar.id = 'nxbar'; bar.setAttribute('aria-hidden', 'true'); document.body.append(rail, bar);
  const dots = $$('a', rail); let tops = [], full = 1;
  const measure = () => { full = Math.max(1, R.scrollHeight - innerHeight); tops = STOPS.map(([k]) => clamp(($('#' + k).getBoundingClientRect().top + scrollY) / full)); dots.forEach((d, i) => d.style.setProperty('--t', tops[i])); };
  const place = () => { const p = clamp(scrollY / full); rail.style.setProperty('--p', p); bar.style.transform = `scaleX(${p})`; let j = 0; tops.forEach((t, i) => { if (p >= t - .012) j = i; }); dots.forEach((d, i) => d.classList.toggle('on', i === j)); rail.classList.toggle('show', scrollY > innerHeight * .5); };
  let tick = 0; addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; place(); }); }, { passive: true });
  addEventListener('resize', () => { measure(); place(); }); addEventListener('load', () => { measure(); place(); }); new ResizeObserver(() => { measure(); place(); }).observe(document.body); measure(); place();

  // ---------- cards lean toward the pointer ----------
  if (fine) $$('.tri article, #names [data-name], .scale figure').forEach(c => {
    c.classList.add('ntilt'); let raf = 0;
    c.addEventListener('pointermove', e => { if (!on || raf) return; raf = requestAnimationFrame(() => { raf = 0; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%'); c.classList.add('ntl'); }); });
    c.addEventListener('pointerleave', () => { c.classList.remove('ntl'); });
  });

  // ---------- headings draw their gold line as you reach them ----------
  const hs = $$('.sec h2'); hs.forEach(h => h.classList.add('nwh'));
  const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('nwz'); io.unobserve(e.target); } }), { threshold: .6 }); hs.forEach(h => io.observe(h));

  // ---------- the race: ten nautical miles, each at its own cruise speed ----------
  const race = $('#race'), lanes = race ? $$('.nrcl li', race) : [], NM = 10, PACE = 1.05; // seconds on the page for each minute of flight
  const mins = l => NM / +l.dataset.kt * 60, clock = m => { const s = Math.round(m * 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th']; let run = 0, t0 = 0, seen = false;
  const order = () => [...lanes].sort((a, b) => mins(a) - mins(b));
  const put = (l, f, done) => { l.style.setProperty('--f', f); l.classList.toggle('done', !!done); };
  function raceShow() { if (!race) return; cancelAnimationFrame(run); run = 0; order().forEach((l, i) => { put(l, 1, 1); $('.nrpl', l).textContent = PLACE[i]; }); $('#rcT').textContent = clock(Math.max(...lanes.map(mins))); $('#rcGo span').textContent = 'Race again'; race.classList.add('nrover'); }
  function raceGo() {
    if (!race) return; if (!on) return raceShow(); cancelAnimationFrame(run); race.classList.remove('nrover'); race.classList.add('nrrun'); lanes.forEach(l => { put(l, 0, 0); $('.nrpl', l).textContent = ''; }); $('#rcGo span').textContent = 'Start again'; t0 = performance.now(); let n = 0; const ord = order(), last = Math.max(...lanes.map(mins));
    try { if (window.NXN && NXN.shared && NXN.shared()?.on) { const a = new Audio('snd/flyby.mp3'); a.volume = .35; a.play().catch(() => { }); } } catch (e) { }
    const step = now => { const m = (now - t0) / 1000 / PACE; $('#rcT').textContent = clock(Math.min(m, last)); lanes.forEach(l => { const f = clamp(m / mins(l)); if (f >= 1 && !l.classList.contains('done')) { put(l, 1, 1); $('.nrpl', l).textContent = PLACE[ord.indexOf(l)]; n++; } else if (f < 1) put(l, f, 0); }); if (n < lanes.length) run = requestAnimationFrame(step); else { run = 0; race.classList.remove('nrrun'); race.classList.add('nrover'); $('#rcGo span').textContent = 'Race again'; } };
    run = requestAnimationFrame(step);
  }
  if (race) {
    race.classList.add('nrj'); lanes.forEach(l => put(l, 0, 0)); $('#rcGo').addEventListener('click', raceGo);
    new IntersectionObserver((L, o) => L.forEach(e => { if (e.isIntersecting && !seen) { seen = true; o.disconnect(); on ? setTimeout(raceGo, 500) : raceShow(); } }), { threshold: .55 }).observe($('.nrc', race));
  }

  // ---------- left alone at the top, a contrail crosses the sky ----------
  const hero = $('.hero'); let idle = 0, trail = null;
  if (hero) {
    trail = document.createElement('i'); trail.className = 'nctr'; trail.setAttribute('aria-hidden', 'true'); trail.innerHTML = '<b></b>'; const first = $('.hs', hero) || hero.firstElementChild; hero.insertBefore(trail, first);
    const fly = () => { if (!on || scrollY > innerHeight * .35 || document.hidden || $('.wk') || trail.classList.contains('go')) return; trail.style.setProperty('--y', (8.4 + Math.random() * 2).toFixed(1) + '%'); trail.style.setProperty('--tilt', (-1.4 + Math.random() * .9).toFixed(2) + 'deg'); trail.classList.add('go'); };
    trail.addEventListener('animationend', e => { if (e.target === trail) trail.classList.remove('go'); });
    const arm = () => { clearTimeout(idle); idle = setTimeout(function again() { fly(); idle = setTimeout(again, 26000); }, 9000); };
    ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(k => addEventListener(k, arm, { passive: true })); arm();
  }
  // the page's own Pause motion button stops all of this
  if (window.NX && NX.watch) NX.watch(v => { on = v; R.classList.toggle('wow', v); if (!v && seen) raceShow(); });
  window.NXW = { race: raceGo, show: raceShow, measure };
})();
