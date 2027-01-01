// Ties the live 3D flight line (line.js) to the page: scroll position, words, names, drag to look, and stepping back to the picture on a slow machine.
const UP = /\/site\/(index\.html)?$/.test(location.pathname) ? '../' : '', R = document.documentElement, NX = window.NX, $ = (s, r = document) => r.querySelector(s), run = $('.run'), hero = $('.hero');
const STOPS = [
  { n: 'zephyr', t: 'Zephyr', p: 'Two seats, two electric fans and a nozzle that points. It turns harder than anything else here.', f: [['9 g', 'its hardest turn'], ['46.8°', 'a second, at lesson weight']], a: UP + 'zephyr/index.html' },
  { n: 'helios', t: 'Pegasus', p: 'Seven seats rise in rows under one long canopy, so the back row sees the sky too.', f: [['68%', 'of the view is open sky and ground'], ['380 NM', 'on new battery cells (700 km)']], a: UP + 'helios/index.html' },
  { n: 'tyto', t: 'Tyto', p: 'The fans hide on top of the wing. From below you would hear about as much as in a library.', f: [['38 dBA', 'from 250 ft (76 m) below, likely 37 to 43'], ['436 ft', 'takeoff roll (133 m)']], a: UP + 'tyto/index.html' },
  { n: 'orion', t: 'Pelican', p: 'It stands on four tall legs so the truck can drive right under it and trade two boxes.', f: [['3 min 20 s', 'to swap both boxes'], ['38,000 lb', 'of cargo (17,237 kg)']], a: UP + 'orion/index.html' },
  { n: 'talos', t: 'Talos', p: 'Two rotors, four feet and nobody on board. It picks up a ton and sets it where you point.', f: [['2,205 lb', 'lifted (1,000 kg)'], ['661 lb', 'its own weight (300 kg)']], a: UP + 'talos/index.html' },
  { n: 'chiron', t: 'Chiron Four', p: 'A hospital bed, two medics, and a rotor that spins free in cruise. It lands beside you and leaves for the hospital.', f: [['300 kt', 'in cruise (556 km/h)'], ['318 NM', 'with a patient aboard (589 km)']], a: UP + 'chiron/index.html' } ];
// one more aircraft can join from its own page
if (window.NX7) STOPS.push({ ...window.NX7.stop, a: UP + NX7.k + '/index.html' });
const X = STOPS.length - 6, N = 8 + X;
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; }, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const quit = () => { const inside = run.getBoundingClientRect().top < -40 && run.getBoundingClientRect().bottom > innerHeight * .5, h = run.offsetHeight; R.classList.remove('l3', 'go'); kit.forEach(e => e.remove()); if (inside) scrollTo({ top: 0, behavior: 'instant' }); };

const shade = el('<div class="sct" aria-hidden="true"></div>'), scrim = el('<div class="scrim" aria-hidden="true"></div>'), white = el('<div class="wh" aria-hidden="true"></div>'), hint = el('<div class="hint"><span role="status">Getting the aircraft ready</span></div>'), dragTip = el('<div class="dt" aria-hidden="true">Drag to look around</div>');
const pans = STOPS.map(s => el(`<div class="pn" data-k="${s.n}"><div><h2>${s.t}</h2><p>${s.p}</p></div><div class="pf"><dl>${s.f.map(f => `<div><dt>${f[1]}</dt><dd>${f[0]}</dd></div>`).join('')}</dl><a href="${s.a}">Open the ${s.t} lab</a></div></div>`));
pans.push(el(`<div class="pn end"><div><h2>${X ? 'Seven' : 'Six'} aircraft, one lab</h2><p>None of them has flown yet. Every one is a working 3D model with its math on show.</p></div><div class="pf"><a href="#aircraft">Meet them one at a time</a></div></div>`));
const nav = el(`<nav class="ln" aria-label="Flight line">${STOPS.map((s, i) => `<button type="button" data-go="${i + 1}">${s.t}</button>`).join('')}</nav>`), kit = [shade, scrim, white, hint, dragTip, nav, ...pans]; pans.forEach(p => { p.inert = true; });

let P = 0, G = 0, line = null, seen = true, raf = 0, last = 0, lastP = -1, slow = 0, cnt = 0, held = false, looked = false, now = -1; const hs = $('.hs'), ht = $('.ht'), links = {}; hs && hs.querySelectorAll('a').forEach(a => { links[a.getAttribute('href').slice(1).replace('x5', 'helios')] = a; });
const goal = () => { const r = run.getBoundingClientRect(), d = r.height - hero.getBoundingClientRect().height; return d > 10 ? clamp(-r.top / d) * N : 0; };
const jump = p => { const r = run.getBoundingClientRect(), d = r.height - hero.getBoundingClientRect().height; scrollTo({ top: scrollY + r.top + p / N * d }); };
function words(p) {
  let any = 0; pans.forEach((e, k) => { const i = k + 1, a = i < 7 + X ? ss(i - .40, i - .16, p) * (1 - ss(i + .30, i + .44, p)) : ss(7.02 + X, 7.3 + X, p); any = Math.max(any, a); e.style.opacity = a; e.style.transform = `translateY(${((1 - a) * (p < i ? 34 : -20)).toFixed(1)}px)`; const on = a > .5; if (e.inert === on) { e.inert = !on; e.classList.toggle('on', on); } });
  scrim.style.opacity = any * (p > 3.5 ? 1 : .78); white.style.opacity = ss(6.52 + X, 6.76 + X, p) * (1 - ss(6.80 + X, 7.05 + X, p)); const o = 1 - ss(.10, .42, p); ht.style.opacity = shade.style.opacity = o; ht.style.visibility = o < .02 ? 'hidden' : ''; hint.style.opacity = 1 - ss(.02, .2, p); hint.style.visibility = p > .2 ? 'hidden' : '';
  dragTip.style.opacity = looked ? 0 : ss(.7, .95, p) * (1 - ss(1.3, 1.45, p)); const n = p < .5 || p > 6.6 + X ? -1 : Math.round(p); if (n !== now) { now = n; [...nav.children].forEach((b, i) => { i + 1 === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); } nav.style.opacity = ss(.1, .4, p) * (1 - ss(6.5 + X, 6.8 + X, p)); nav.style.visibility = p < .1 || p > 6.8 + X ? 'hidden' : '';
  if (hs) { hs.style.visibility = p > .35 ? 'hidden' : ''; if (p <= .35) { Object.assign(hs.style, { left: 0, top: 0, width: '100%', height: '100%' }); for (const s of line.spots()) { const a = links[s.n]; if (a) Object.assign(a.style, { left: s.x * 100 + '%', top: s.y * 100 + '%', width: s.w * 100 + '%', height: s.h * 100 + '%' }); } } }
}
function tick(t) {
  raf = 0; if (!line || !seen || document.hidden) { last = 0; return; } const real = last ? t - last : 16; last = t; const dt = Math.min(.05, real / 1000); G = goal(); P += (G - P) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(G - P) < .0004) P = G;
  const d = line.look; if (!held) { d.tx *= Math.exp(-dt * .55); d.ty *= Math.exp(-dt * .55); if (Math.abs(G - lastP) > .02) { d.tx *= .93; d.ty *= .93; } } d.x += (d.tx - d.x) * Math.min(1, dt * 9); d.y += (d.ty - d.y) * Math.min(1, dt * 9); if (Math.abs(d.x) < .0004) d.x = 0; if (Math.abs(d.y) < .0004) d.y = 0;
  const still = !NX.on && Math.abs(P - lastP) < .0004 && !held && !d.x && !d.y; if (!still) { line.frame(P, dt, NX.on); words(P); lastP = P; }
  // a machine that cannot keep up gets fewer dots first, then the picture back
  if (!window.nxForce && real < 400 && !still) { cnt++; if (real > 26) slow++; if (cnt >= 80) { if (slow > 44) { if (line.state.q > .5) line.state.q = line.state.q * .8; else if (slow > 72 && real > 55) { line.stop(); line = null; quit(); return; } } cnt = slow = 0; } }
  raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf && line) { last = 0; raf = requestAnimationFrame(tick); } };

(async () => {
  hero.append(shade, scrim, white, dragTip, nav, ...pans, hint);
  try {
    const mod = await import('./line.js'), said = hint.firstChild; const got = await mod.start(k => { said.textContent = `Getting the aircraft ready, ${Math.round(k * 100)}%`; });
    line = { ...mod, look: mod.look, state: mod.state }; const mark = run.nextElementSibling, m0 = mark.getBoundingClientRect().top, past = m0 < innerHeight * .35; R.classList.add('go'); mod.state.size(); if (past) scrollBy({ top: mark.getBoundingClientRect().top - m0, behavior: 'instant' });
    const im = $('.hero .top'), sc = im && im.nx; if (sc) { sc.st = 1; sc.dead = 1; sc.cv && sc.cv.remove(); }
    said.textContent = 'Scroll to walk the flight line'; hint.classList.add('ok');
    const cv = got.cv; let id = -1, x0 = 0, y0 = 0, tx = 0, ty = 0; cv.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; tx = line.look.tx; ty = line.look.ty; held = true; cv.classList.add('held'); try { cv.setPointerCapture(id); } catch (x) {} }); cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (P < .5) return; line.look.tx = clamp(tx + (e.clientX - x0) / innerWidth * 1.7, -1.6, 1.6); line.look.ty = e.pointerType === 'mouse' ? clamp(ty + (e.clientY - y0) / innerHeight * 1.1, -.5, .9) : ty; if (Math.abs(e.clientX - x0) > 30) looked = true; }); const up = e => { if (e.pointerId === id) { id = -1; held = false; cv.classList.remove('held'); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); line = null; quit(); });
    nav.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) jump(+b.dataset.go); }); hs && hs.addEventListener('click', e => { const a = e.target.closest('a'), i = a && STOPS.findIndex(s => links[s.n] === a); if (a && i >= 0) { e.preventDefault(); jump(i + 1); } });
    addEventListener('keydown', e => { if (!line || !seen || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); jump(clamp(Math.round(G) + k, 0, 7.6 + X)); } });
    let zt = 0; new ResizeObserver(() => { clearTimeout(zt); zt = setTimeout(() => { if (line) { line.state.size(); lastP = -1; wake(); } }, 60); }).observe(hero); new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }).observe(hero); document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true }); NX.watch(() => { lastP = -1; wake(); });
    P = goal(); line.frame(P, 0, false); words(P); wake(); window.nxTour = { jump, get P() { return P; }, set P(v) { P = v; }, line, words, stop: () => { cancelAnimationFrame(raf); raf = 1; } };
  } catch (e) { window.nxWhy = String(e && e.stack || e); quit(); }
})();
