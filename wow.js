// More to play with on the home page: a flight rail that follows your scroll, a race, cards that lean toward
// the pointer, and a contrail that crosses the sky when the page is left alone. The page reads the same without it.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], R = document.documentElement;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let on = window.NX ? !!NX.on : !matchMedia('(prefers-reduced-motion:reduce)').matches; R.classList.toggle('wow', on);

  // ---------- the flight rail: where you are on the page, and a way to jump ----------
  const STOPS = [['top', 'Top'], ['short', 'The short version'], ['aircraft', 'Aircraft'], ['compare', 'Compare'], ['data', 'Flight data'], ['rivals', 'Costs'], ['race', 'Race'], ['range', 'Range'], ['tech', 'Tech'], ['why', 'Why electric'], ['worth', 'Worth it'], ['next', 'What is next'], ['build', 'Build one'], ['names', 'Names'], ['labs', 'Labs']].filter(q => $('#' + q[0]));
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
  const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th']; let run = 0, t0 = 0, seen = false;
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
// >>> fold
// On a phone the long lists show their first few rows and a button for the rest, and the picture cards sit in a row you swipe. Nothing is taken out: a bigger screen shows it all at once.
(() => {
  const $ = s => document.querySelector(s), W = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], btn = (c, t) => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.setAttribute('aria-expanded', 'false'); return b; };
  for (const [s, c, more, box] of [['#only .nrt', 'fd3'], ['#next .nrt', 'fd3'], ['#tech .own', 'fd3'], ['#why .own', 'fd3'], ['#range .ls', 'fd5'], ['#card', 'fdr', 'Show the other flight figures']]) {
    const e = $(s); if (!e) continue; const all = more || 'Show all ' + (W[e.children.length] || e.children.length), b = btn('fdb', all); e.classList.add(c); e.after(b);
    b.addEventListener('click', () => { const o = e.classList.toggle('op'); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Show fewer' : all; if (!o) e.scrollIntoView({ block: 'nearest' }); });
  }
  const rv = $('.rv6'); if (rv) { rv.classList.add('rvf'); for (const a of rv.children) { const b = btn('rvb', 'See the bills'), n = a.querySelector('h3')?.textContent || ''; b.setAttribute('aria-label', 'See the bills: ' + n); a.append(b); b.addEventListener('click', () => { const o = a.classList.toggle('op'); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Hide the bills' : 'See the bills'; b.setAttribute('aria-label', b.textContent + ': ' + n); }); } }
  for (const s of ['.on6', '.nm']) {
    const e = $(s); if (!e || e.children.length < 2) continue; e.classList.add('swp'); const n = [...e.children].filter(x => x.tagName === 'ARTICLE').length, d = document.createElement('p'); d.className = 'swn'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<i class="on"></i>' + '<i></i>'.repeat(n - 1) + '<span>Swipe to see all ' + (W[n] || n) + '</span>'; e.after(d); let q = 0;
    e.addEventListener('scroll', () => { if (q) return; q = requestAnimationFrame(() => { q = 0; const m = e.scrollWidth - e.clientWidth; if (m < 4) return; const k = Math.round(e.scrollLeft / m * (n - 1)); d.querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i === k)); }); }, { passive: true });
  }
})();
// <<< fold

// >>> pass map
// ===== where a real rotor and a real battery have to land for Talos to do its job. The lines and sums are fitted to the Talos lab's own model =====
window.nxPass = root => {
  // miles out with a ton and home empty, for a rotor of r lb and a battery that gives w Wh a kg on the trip, 15% kept back
  const LB = .45359237, Q = [-2.25971, .0561897, -.000547347, -1.79801e-5], miles = (r, w) => Q[0] + Q[1] * w + Q[2] * r + Q[3] * r * w, need = (r, m = 10) => (m - Q[0] - Q[2] * r) / (Q[1] + Q[3] * r);
  const nf = v => Math.round(v).toLocaleString('en-US'), lb = v => `${nf(v)} lb (${nf(v * LB)} kg)`, wh = v => `${nf(v * LB)} Wh a lb (${nf(v)} Wh a kg)`;
  const P = [['What is on sale today', 235, 284], ['Today’s cell, a 180 lb rotor', 180, 284], ['As drawn', 141, 320], ['NASA’s rotor, today’s cell', 304, 284]], R0 = 120, R1 = 340, W0 = 220, W1 = 340, S = { r: P[0][1], w: P[0][2] };
  root.innerHTML = `<div class="pmg"><svg role="img" aria-label="Map of rotor weight against battery. In the gold area Talos carries a ton 10 miles and gets home."></svg></div><div class="pmc"><p class="pmr" aria-live="polite"><b></b><span></span></p><label>Rotor, all four blades with hubs and mast<output></output><input type="range" min="${R0}" max="${R1}" step="1"></label><label>What the finished battery gives on the trip<output></output><input type="range" min="${W0}" max="${W1}" step="1"></label><div class="pmb">${P.map((p, i) => `<button type="button" data-i="${i}">${p[0]}</button>`).join('')}</div></div>`;
  const svg = root.querySelector('svg'), [ir, iw] = root.querySelectorAll('input'), [or, ow] = root.querySelectorAll('output'), big = root.querySelector('.pmr b'), sub = root.querySelector('.pmr span'), bs = [...root.querySelectorAll('button')]; let X, Y, bx;
  const draw = () => {
    const w = Math.max(300, svg.clientWidth || 600), sm = w < 520, h = sm ? 340 : Math.min(470, w * .66), l = sm ? 46 : 62, b = sm ? 50 : 56, t = 12, r = 12, fs = sm ? 13 : 15; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = h + 'px'; bx = { l, r: w - r, t, b: h - b };
    X = v => l + (v - R0) / (R1 - R0) * (w - l - r); Y = v => h - b - (v - W0) / (W1 - W0) * (h - b - t);
    const pt = (r, v) => `${X(r).toFixed(1)} ${Y(v).toFixed(1)}`, tx = (x, y, s, c = '', a = 'start') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" font-size="${fs}" class="${c}">${s}</text>`;
    const edge = m => { const a = []; for (let r = R0; r <= R1; r += 20) a.push(pt(r, need(r, m))); return a.join('L'); };
    svg.innerHTML = `<path class="z1" d="M${pt(R0, W0)}L${pt(R1, W0)}L${pt(R1, W1)}L${pt(R0, W1)}z"/><path class="z2" d="M${edge(10)}L${pt(R1, W1)}L${pt(R0, W1)}z"/><path class="ln" d="M${edge(9.5)}M${edge(11)}"/>`
      + tx(X(R1) - 12, Y(334), sm ? 'A ton, 10 miles and home' : 'Carries the ton 10 miles and gets home', 't2', 'end') + tx(X(R1) - 12, Y(223.5), 'Falls short of 10 miles', 't1', 'end')
      + `<rect class="sale" x="${X(188).toFixed(1)}" y="${Y(290).toFixed(1)}" width="${(X(283) - X(188)).toFixed(1)}" height="${(Y(277) - Y(290)).toFixed(1)}" rx="4"/>` + tx(X(230), Y(277) + 18, 'On sale today', 't1', 'end') + `<path class="nasa" d="M${pt(304, W0)}L${pt(304, 331)}"/>` + `<circle class="dr" cx="${X(135)}" cy="${Y(320)}" r="5"/>` + tx(X(135) + 10, Y(320) + 5, 'As drawn', 't2')
      + tx(X(304) - 6, Y(325), 'NASA’s sum', 't2', 'end') + [150, 200, 250, 300].map(v => tx(X(v), h - b + 20, v + (v === 150 ? ' lb' : ''), 'ax', 'middle')).join('') + tx((X(R0) + X(R1)) / 2, h - 8, 'Rotor weight', 'ax', 'middle') + [220, 240, 260, 280, 300, 320, 340].map(v => tx(l - 8, Y(v) + (v === 340 ? 11 : 5), nf(v * LB), 'ax', 'end')).join('') + (sm ? '' : `<text transform="translate(16 ${(t + h - b) / 2}) rotate(-90)" text-anchor="middle" font-size="${fs}" class="ax">Battery, Wh a lb</text>`)
      + `<g class="me"><path/><circle r="11"/></g>`; put();
  };
  const put = () => {
    const m = miles(S.r, S.w), n = need(S.r), far = S.w >= n - .3; ir.value = S.r; iw.value = S.w; or.textContent = lb(S.r); ow.textContent = wh(S.w); root.dataset.s = far ? 1 : 0;
    big.textContent = `${far ? 'Passes' : 'Short'}: a ton, ${far && m < 10 ? '10.0' : m < 10 && m > 9.9 ? (Math.floor(m * 100) / 100).toFixed(2) : m.toFixed(1)} miles (${(m * 1.609344).toFixed(1)} km) out`;
    const ok = (10 - Q[0] - Q[1] * S.w) / (Q[2] + Q[3] * S.w); // the heaviest rotor this battery can still take the full 10 miles
    sub.textContent = far ? 'It gets home with 15% of the battery still there. Ten miles (16 km) is the mark.' : `With this rotor the battery has to give ${wh(n)}. ${ok < 90 ? 'No rotor is light enough to fix that alone.' : `Or keep this battery and take ${lb(Math.max(1, S.r - ok))} off the rotor.`}`;
    bs.forEach((b, i) => b.setAttribute('aria-pressed', P[i][1] === S.r && P[i][2] === S.w)); if (!X) return; const g = svg.querySelector('.me'); g.children[0].setAttribute('d', `M${X(S.r)} ${bx.b}V${Y(S.w)}H${bx.l}`); g.children[1].setAttribute('cx', X(S.r)); g.children[1].setAttribute('cy', Y(S.w));
  };
  const at = e => { const q = svg.getBoundingClientRect(), k = svg.viewBox.baseVal, x = (e.clientX - q.left) * k.width / q.width, y = (e.clientY - q.top) * k.height / q.height, c = (v, a, b) => Math.round(Math.max(a, Math.min(b, v))); S.r = c(R0 + (x - bx.l) / (bx.r - bx.l) * (R1 - R0), R0, R1); S.w = c(W0 + (bx.b - y) / (bx.b - bx.t) * (W1 - W0), W0, W1); put(); };
  svg.addEventListener('pointerdown', e => { svg.setPointerCapture(e.pointerId); at(e); }); svg.addEventListener('pointermove', e => { if (e.buttons && svg.hasPointerCapture(e.pointerId)) at(e); });
  ir.addEventListener('input', () => { S.r = +ir.value; put(); }); iw.addEventListener('input', () => { S.w = +iw.value; put(); }); root.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { [, S.r, S.w] = P[b.dataset.i]; put(); } });
  put(); draw(); let lw = 0; new ResizeObserver(() => { if (svg.clientWidth !== lw) { lw = svg.clientWidth; draw(); } }).observe(svg);
};
if (document.getElementById('npm')) window.nxPass(document.getElementById('npm'));
