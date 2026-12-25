// What a real phone shows when it opens the link from the computer: only the owner's app, with no 3D, so it starts at once and spares the battery.
import { makeOwner } from './owner.js';
import { cabinFt } from './aero5.js';
import { phone, codeOf } from './remote.js';
const $ = id => document.getElementById(id), root = document.documentElement; root.classList.add('phone');
try { const p = JSON.parse(localStorage.getItem('x5lab') || '{}'); root.style.fontSize = [14, 16, 18, 20, 22][p.ts ?? 1] + 'px'; root.dataset.ts = p.ts ?? 1; } catch (e) { }
let s = { n: 'Pegasus', soc: 82, r: '', ch: '', say: '', act: null, p: {}, low: 0, trip: null }, wire = null;
const H = { name: () => s.n, soc: () => s.soc, range: () => s.r, charge: () => s.ch, say: () => s.say, act: () => s.act, is: k => k === 'low' ? !!s.low : !!((s.p[k] || 0) & 2), has: k => !!((s.p[k] || 0) & 1), trip: () => s.trip, wb: () => s.wb || null, cabinFt, layout() { }, air() { }, stop() { }, set() { }, flash() { }, look() { }, play() { }, bring() { } };
const app = makeOwner({ $, nf: (n, d = 0) => (+n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), H, send(c, v) { navigator.vibrate?.(8); wire?.send(c, v); } });
const bar = document.createElement('p'); bar.id = 'phB'; bar.setAttribute('role', 'status'); const own = $('own'); document.body.append(own); own.before(bar);
const say = (t, cls = '') => { bar.className = cls; bar.textContent = t; };
app.show(true); own.classList.add('off'); say('Looking for your computer');
const ok = v => v && typeof v === 'object' && typeof v.n === 'string' && v.p && typeof v.p === 'object';
(async () => {
  try {
    wire = await phone(codeOf(location.hash), { state(v) { if (!ok(v)) return; s = { ...s, ...v }; app.take(v); }, link(up) { own.classList.toggle('off', !up); say(up ? 'Connected to your computer' : 'Open the aircraft on your computer, with the code still showing', up ? 'on' : ''); } });
  } catch (e) { wire = null; }
  if (!wire) { say('This phone could not connect. Sign in to Claude on this phone with the same account as your computer, then open the link again.', 'bad'); const a = document.createElement('button'); a.textContent = 'Open the full page instead'; a.addEventListener('click', () => { location.hash = ''; location.reload(); }); bar.append(a); }
})();
