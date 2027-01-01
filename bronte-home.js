// Everything the home page says and shows about Bronte. Figures: her lab, twenty third version, Thu Dec 31, 2026.
(() => {
  const D = document, $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)], make = h => { const t = D.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  // change some words and leave everything round them alone. A line that has since been rewritten is left as it is
  const say = (at, from, to) => { const e = typeof at === 'string' ? $(at) : at; if (!e) return; const w = D.createTreeWalker(e, 4); let n; while (n = w.nextNode()) if (n.data.includes(from)) { n.data = n.data.replace(from, to); return; } console.warn('seven: not found:', from); };
  const nb = t => t.replace(/(\d) (kt|km\/h|NM|km|ft|m|lb|kg|hp|kW)\b/g, '$1\u00a0$2');   // a figure keeps its unit on the same line
  const LINE = 'This is Bronte. One seat, two electric fans, and no help from anyone. She takes off, breaks the sound barrier, and lands, all by herself.';

  const put = (im, f, keep) => { im._own = f; if (!keep) im.style.visibility = 'hidden'; const show = () => { im.style.visibility = ''; }; im.addEventListener('load', show, { once: true }); im.addEventListener('error', show, { once: true }); im.src = f; if (im.complete) show(); }, FLY = NXJ.pic;

  window.NX7 = {
    k: 'bronte', n: 'Bronte',
    pair: im => im._own && [im._own, im._own.replace('.webp', '-m.webp')], model: () => fetch('m/bronte.json').then(r => r.json()).then(d => [d, 'm/bronte.webp']),
    spin: [['x', 34, 'fan'], ['x', -32, 'fan']], eng: [['n', 'bandpass', 980, .5, .21], ['n', 'highpass', 4200, .4, .016], ['sawtooth', 392, 1500, .017], ['sawtooth', 372, 1500, .015], ['sine', 784, 5000, .013], ['sine', 1180, 5200, .005], ['n', 'lowpass', 140, .6, .20]],
    line: { spot: { p: [3.4, -37.6], yaw: -1.52, s: 1, label: [2.9, -33.15, 5.4, .0] }, stop: { a: [128, 22], h: [.26, .11], d: [1.42, 1.30], aim: [.02, .50], fov: 33 }, form: [-4, 11.5, -19] },
    // her stop on the live flight line, and the words for it on the spoken walk. She has no recorded line yet, so the walk shows it and waits
    stop: { n: 'bronte', t: 'Bronte', p: 'One seat and two electric fans. She takes off from a runway, breaks the sound barrier on her own battery, and lands herself.', f: [['Mach 1.57', nb('held for two minutes, on paper (901 kt, 1,668 km/h)')], ['Mach 1.68', nb('for a 30 second burst (962 kt, 1,782 km/h)')]] },
    // the recording says six at 2.86 seconds, for 2.3 seconds. That much is left out
    walk: { mend: (b, A) => { const R = b.sampleRate, a = Math.round(2.86 * R), n = Math.round(2.3 * R), o = A.createBuffer(b.numberOfChannels, b.length - n, R); for (let k = 0; k < b.numberOfChannels; k++) { const x = b.getChannelData(k), y = o.getChannelData(k); y.set(x.subarray(0, a)); y.set(x.subarray(a + n), a); } return o; }, line: LINE, secs: 8, first: 'Welcome to the NX Cashio Aeronautics Lab. Waste less, fly faster, carry more, and come home safe. Shall we walk the line?', last: 'None of them has flown yet, so open one up, take it apart, and check our math. When you are done, the little house brings you home.', cut: [[0, 8.32], [8.62, 10.01], [18.93, 9.321], [28.551, 9.29], [38.141, 9.56], [48.001, 8.38], [56.681, 8.06], null, [67.2, 7.571]] },
    // her flight figures, for the ladder and the hot day sum. They come from her own lab
    sheet: ({ ft, lb, kt }) => { const more = [['Climb', ['9,480 ft/min', '48 m/s'], 'low down, at full power'], ['Range', ['252 NM', '467 km'], 'at 433 kt (803 km/h)'], ['Glide, no power', ['15.4 to 1', '79 NM, 146 km'], 'from 31,200 ft (9,500 m)'], ['Lifts off at', kt(168)], ['Landing roll', ['2,480 ft', '757 m'], 'dry runway, with her brake chute'], ['Two fans', ['10,560 hp', '7,875 kW'], 'steady'], ['Full weight', ['15,590 lb', '7,073 kg']]]; return { n: 'Bronte', alt: 45500, v: {
      'Two minutes': { why: 'She climbs by herself. On the way up her motors run past their steady limit for 148 seconds, and she goes through Mach 1 while still climbing. A shallow dive takes her to top speed. She holds it, and comes home.', L: [['Top of her climb', ['42,000 ft', '12,800 m'], 'then she dives'], ['Takeoff roll', ['4,080 ft', '1,243 m']], ['Useful load', lb(250), 'one pilot, with kit'], ['Held for two minutes', ['Mach 1.57', '901 kt, 1,668 km/h'], 'at 36,100 ft (11,000 m)'], ...more] },
      '30 second burst': { why: 'The same flight, spent faster. She climbs higher, pushes harder, and has half a minute at her very fastest. There is still enough left to land, and to try the landing twice.', L: [['Top of her climb', ['45,500 ft', '13,900 m'], 'then she dives'], ['Takeoff roll', ['4,080 ft', '1,243 m']], ['Useful load', lb(250), 'one pilot, with kit'], ['Held for 30 seconds', ['Mach 1.68', '962 kt, 1,782 km/h'], 'at 39,400 ft (12,000 m)'], ...more] } } }; },
    roll: [4078, 4200, 4326, 4457, 4592, 4733, 4879, 5031, 5189, 5353, 5523, 5700, 5884, 6075, 6274, 6482, 6697]   // her own curve, a gentle takeoff. Flat out she needs 2,950 ft at sea level
  };

  D.documentElement.classList.add('n7');
  D.head.append(make(`<style>#bronte,.pn[data-k=bronte]{--sig:#5ce4f2;--sgt:#006e80}.go .run{height:calc(var(--vh)*9.55)}
.pn.end h2{text-wrap:balance}
.strip{grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))!important}
.cmp{min-width:1240px}.cmp thead th:nth-child(n+2){width:13.2%!important}.mx{min-width:1130px}
.lad button.top7::before{content:"";position:absolute;left:50%;top:-1px;width:12px;height:12px;border-left:3px solid #5ce4f2;border-top:3px solid #5ce4f2;transform:translateX(-50%) rotate(45deg)}.lad button.top7{transform:none;padding-top:16px}
#rivals .r7{display:grid;grid-template-columns:auto minmax(0,1fr);gap:28px;align-items:center;padding:26px 30px;border-radius:12px;background:rgba(11,27,51,.07)}#rivals .r7 img{width:150px;height:auto}#rivals .r7 h3{margin:0 0 8px}#rivals .r7 p{margin:0;font-size:18px;line-height:1.5;max-width:60em}
#compare thead th:nth-child(8){box-shadow:inset 0 -4px 0 #006e80}
@media (min-width:1100px){.nm{grid-template-columns:repeat(4,minmax(0,1fr));gap:64px 40px}.yb{grid-template-columns:repeat(4,1fr)!important}.yb button{padding-left:10px!important;padding-right:6px!important}}
@media (max-width:760px){.go .run{height:calc(var(--vh)*9.55)}.cmp.js{min-width:0}.cmp.js thead th:nth-child(n+2){width:auto!important}.strip{grid-template-columns:1fr 1fr!important}#rivals .r7{grid-template-columns:1fr;padding:22px 20px;gap:14px}#rivals .r7 img{width:110px}.lad button.top7{padding-top:12px}.lad button.top7 img{display:none}.lad button.top7 b{font-size:22px}.lad button.top7 small{white-space:normal;max-width:7.5em}}</style>`));

  // ---------- the opening screen and the first picture ----------
  const op = $('#nxh'); if (op) { $('.hf', op).append(make(`<img src="${FLY}" alt="" style="--y:46%;--h:9vmin;--d:2.1s;--w:.9s;--x:46%">`)); }
  const top = $('.hero .top'); if (top) { top.alt = 'Seven aircraft parked at true scale on a wet ramp at sunset, each with its name painted beside it'; }
  $('.hs')?.append(make('<a href="#bronte" tabindex="-1" style="left:48.30%;top:64.74%;width:18.60%;height:32.00%"><b>Bronte</b></a>'));
  
  const copy = (list, last, f) => { const L = $(list); if (!L) return; const a = $(last, L); if (!a) return; const n = a.cloneNode(true); f(n); a.after(n); return n; };
  copy('.strip', 'a:last-of-type', a => { a.href = '#bronte'; a.children[0].textContent = 'Bronte'; a.children[1].textContent = 'Faster than her own thunder'; });

  // ---------- her own band, after Pelican ----------
  const o = $('#orion'); if (o) {
    const b = o.cloneNode(true); b.id = 'bronte'; const im = $('.pic', b); put(im, 'img/bronte.webp'); im.alt = 'Bronte, a slim white one seat jet with electric fans, on a wet ramp at dusk'; im.removeAttribute('data-par'); im.setAttribute('loading', 'lazy'); im.style.objectPosition = '80% 100%';
    const [h, q, p] = $('.band>div', b).children; h.textContent = 'Bronte'; q.textContent = 'What if you could outrun your own thunder?'; p.textContent = 'One seat, all electric. She takes off from a runway, breaks the sound barrier and lands, all by herself. No fuel, just a battery. On paper, with the newest cells there are.';
    const F = [['Mach 1.57', 'held for two minutes, from a runway (901 kt, 1,668 km/h)'], ['Mach 1.68', 'for a 30 second burst (962 kt, 1,782 km/h)'], ['10,560 hp', 'from two fans that turn opposite ways (7,875 kW)']], G = $$('.facts>div', b); F.forEach(([v, t], i) => { const g = G[i]; if (!g) return; $('dd', g).textContent = v; $('dt', g).textContent = nb(t); });
    $('.mr', b).innerHTML = '<div><dt>Top of her climb</dt><dd>45,500 ft (13,900 m)</dd></div><div><dt>Takeoff roll</dt><dd>4,080 ft (1,243 m)</dd></div><div><dt>Landing roll</dt><dd>2,480 ft (757 m), with her brake chute</dd></div>';
    const a = $$('.fx a', b); a.slice(1).forEach(x => x.remove()); a[0].href = 'bronte/index.html'; a[0].textContent = 'Open the Bronte lab'; o.after(b);
  }

  // ---------- compare ----------
  copy('.scale', 'figure:last-of-type', f => { f.style.setProperty('--ft', '24.4'); put($('img', f), 'img/top-bronte.webp'); $('img', f).alt = 'Bronte from above'; $('figcaption', f).innerHTML = nb('<b>Bronte</b>24.4 ft<br>(7.4 m)'); });
  for (const s of ['#ca', '#cb']) $(s)?.append(new Option('Bronte', '7'));
  const COL = { Carries: 'One pilot', Power: 'Battery', Cruise: '433 kt (803 km/h), or 901 kt (1,668 km/h) for two minutes', Range: '252 NM (467 km)', 'Takeoff roll': '4,080 ft (1,243 m)', 'Useful load': '250 lb (113 kg)', Ceiling: '45,500 ft (13,900 m)', Climb: '9,480 ft/min (48 m/s)', 'Glide, no power': '15.4 to 1', Weight: '15,590 lb (7,073 kg) full', 'Sees bumps coming': 'Laser planned, not worked out yet', 'Airbags, planned': 'None planned. A parachute for the whole aircraft instead' };
  const col = (t, names) => { if (!t) return; for (const r of t.rows) { const c = r.cells[r.cells.length - 1].cloneNode(true), k = r.cells[0].textContent.trim(); c.classList.remove('z'); c.textContent = r === t.rows[0] ? 'Bronte' : nb(names[k] ?? 'Not worked out yet'); r.append(c); } };
  col($('.cmp'), COL);

  // ---------- flight data ----------
  $('#lad')?.append(make(`<button type="button" data-k="bronte" class="top7" aria-pressed="false" aria-controls="card" style="--y:.6%;--x:clamp(20px,5.6vw,80px);--xs:12px;--w:84px;--h:.5"><img src="${FLY}" alt=""><span>Bronte<b>45,500 ft</b><small>13,900 m, off the top</small></span></button>`));
  copy('#runs', 'li:nth-child(2)', l => { $('b', l).textContent = 'Bronte'; $('.rwy', l).style.cssText = '--r:43.38%;--s:43.38%'; $('img', l).src = FLY; $('.num', l).innerHTML = '4,080 ft <small>(1,243 m)</small><em>as at sea level</em>'; });
  

  // ---------- costs ----------
  $('.rv6')?.after(make(`<div class="r7"><img loading="lazy" src="${FLY}" alt="Bronte from above"><div><h3>Bronte has nothing to stand beside</h3><p>Nobody sells an electric aircraft this fast. The record with a pilot aboard is 300 kt (556 km/h), set by the Rolls-Royce Spirit of Innovation. Charging her for one flight costs about $224. Her price is not worked out yet, and wear on a battery emptied that fast will cost far more than the charge.</p></div></div>`));

  // ---------- the race ----------
  
  copy('.nrcl', 'li:last-of-type', l => { l.dataset.kt = 901; l.style.setProperty('--h', '20px'); $('.nrn b', l).textContent = 'Bronte'; $('.nrn i', l).textContent = '901 kt (1,668 km/h)'; $('.nrk img', l).src = FLY; $('.nrr>i', l).textContent = '40 s'; });
  

  // ---------- range ----------
  for (const [m, s] of [['on batteries', '433 kt (803 km/h), 252 NM (467 km)']]) copy('.ls', 'li:last-of-type', l => { $('b', l).textContent = 'Bronte'; $('i', l).textContent = m; $('.s', l).textContent = nb(s); });

  // ---------- the tech ----------
  
  
  const own = $$('.own'); own[0]?.append(make(`<div><img loading="lazy" src="${FLY}" alt=""><p><b>Bronte</b> dives to thicker air by herself if the cabin leaks. One button lands her at the nearest runway she can reach. Near the ground the computers keep her tail off the runway, even with the stick held full back.</p></div>`));
  own[1]?.append(make(`<div><img loading="lazy" src="${FLY}" alt=""><p><b>Bronte</b> has all 10,560 hp (7,875 kW) at 31,200 ft (9,500 m), where the air is about a third as thick as at sea level. A jet engine would have lost most of its push by then.</p></div>`));
  col($('.mx'), { Lidar: '1', Radar: 'Yes, in the nose', 'Heat cameras': 'None yet', 'Flight computers': '3', 'Lands itself': 'Yes, and takes off too', 'If all power goes': 'Glides 79 NM (146 km) from 31,200 ft, or a parachute' });
  
  

  // ---------- names, labs, sound, footer ----------
  
  
  $('.nm')?.append(make(`<article data-name="bronte"><svg viewBox="-3 -3 106 106" aria-hidden="true"><g class="l">${['M17 41L12 31L20 21L32 22L40 11L54 9L64 18L76 16L87 26L85 38L75 43L17 41', 'M55 42L39 64L53 62L40 93', 'M64 55L71 63L69 74', 'M75 51L85 63L82 80', 'M29 56L22 64L24 74'].map((d, i) => `<path pathLength="1" style="--i:${i}" d="${d}"/>`).join('')}</g><g class="p">${[[17, 41, 1.1], [12, 31, 1.4], [20, 21, 1], [40, 11, 1.6], [64, 18, 1.1], [87, 26, 1.7], [75, 43, 1.1], [55, 42, 1.2], [39, 64, 1.7], [53, 62, 1.3], [40, 93, 2.1], [71, 63, 1.1], [85, 63, 1.4], [22, 64, 1.2]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="--i:${i % 7}"/>`).join('')}</g></svg><p class="g" lang="grc">Βρόντη</p><h3>Bronte. The thunder</h3><p>Two sisters carried bolts for Zeus. Astrape was the lightning, so she went first. Bronte was the thunder that followed.</p><p class="w">Ours goes so fast that her thunder has to follow her.</p><div><a href="bronte/index.html">Open Bronte</a></div></article>`));
  copy('.yb', 'button:last-of-type', b => { b.dataset.hear = 'bronte'; b.lastChild.textContent = 'Bronte'; });
  copy('footer nav', 'a:last-of-type', a => { a.href = 'bronte/index.html'; a.textContent = 'Bronte'; });
})();
