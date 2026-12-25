// The radio: what the aircraft says to air traffic control, what it hears back, and the plain English it can act on.
export const ME = 'Pegasus';
const D = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner'], dig = s => [...String(s)].map(c => c === '.' ? 'point' : D[+c]).join(' ');
const alt = n => { const k = Math.floor(n / 1000), h = Math.round(n % 1000 / 100); return [k ? dig(k) + ' thousand' : '', h ? D[h] + ' hundred' : ''].filter(Boolean).join(' '); };
// radio numbers are read digit by digit, except altitudes
export const spoken = t => t.replace(/X5/g, 'X five').replace(/(heading|squawk) (\d+)/gi, (_, a, b) => a + ' ' + dig(b)).replace(/(\d{1,2}),(\d{3})/g, (_, a, b) => alt(+(a + b))).replace(/\b(\d+\.\d+)\b/g, (_, a) => dig(a)).replace(/\b([1-9])00\b/g, (_, a) => D[a] + ' hundred').replace(/\d+/g, a => dig(a)).replace(/ ft\b/g, ' feet').replace(/ kt\b/g, ' knots').replace(/[“”]/g, '');
const SAY = s => spoken(s).length / 14.5 + .5;

// both flights, as [seconds, station, frequency, who speaks, words, what the autopilot sets from it]
export function script(M, o) {
  const L = [], add = (t, st, f, who, say, set) => L.push({ t, st, f, who, say, set: set || [], d: SAY(say) }), C = 'Coast Approach';
  if (M.sum) { add(1.2, 'Your phone', 'Starlink', 'cabin', 'On my way. Stay where you are.'); add(24.4, 'Your phone', 'Starlink', 'cabin', `Good to see you. The cabin is at 70 degrees, and ${o.dest} is ready when you are.`); return L; }
  if (M.par) { add(1.2, 'Cabin', 'Speakers', 'cabin', 'Both tail halves are stuck. I cannot reach a runway.'); add(5.2, C, '124.4', 'x5', `Mayday, mayday, mayday. ${ME}, tail failure, ${o.ppl} aboard. Coming down by parachute beside runway 9.`); add(M.f + 5.5, C, '124.4', 'atc', `${ME}, we see your canopies. Fire and ambulance are on the way.`, ['Rescue on the way']); add(M.f + 13, 'Cabin', 'Speakers', 'cabin', 'We are coming down slowly. Feet flat, heads back, belts tight.'); add(M.td + 3.4, C, '124.4', 'x5', `${ME} is down and upright. Motors off, battery off, doors opening.`); return L; }
  if (M.sos) {
    add(.6, 'Cabin', 'Speakers', 'cabin', 'The pilot needs help. I have control. Please stay in your seats.');
    add(7.5, C, '124.4', 'x5', `Mayday, mayday, mayday. ${ME}, pilot incapacitated, ${o.ppl} aboard. Landing runway 9, under one minute.`);
    add(17, C, '124.4', 'atc', `${ME}, roger your mayday. Runway 9 is yours. All other traffic, hold position.`, ['Runway 9', 'Traffic held']);
    add(24.5, C, '124.4', 'x5', `Runway 9, cleared to land. Request an ambulance at the runway, ${ME}.`);
    add(30.5, C, '124.4', 'atc', 'Fire and ambulance are rolling.', ['Rescue on the way']);
    add(37, 'Cabin', 'Speakers', 'cabin', 'We land in fifteen seconds. Belts tight, heads back.');
    add(M.t1 + .6, 'Bayside Tower', '118.3', 'x5', `${ME} is stopped on the runway. Motors off, doors opening.`);
    add(M.t1 + 6.2, 'Bayside Tower', '118.3', 'atc', `Roger, ${ME}. Help is beside you.`); return L;
  }
  const t = M.t0, CL = ['Bayside Clearance', '121.7'], G = ['Bayside Ground', '121.9'], T = ['Bayside Tower', '118.3'], P = [C, '124.4'];
  add(.6, ...CL, 'x5', `Bayside Clearance, ${ME}, information Kilo, ready to copy.`);
  add(5, ...CL, 'atc', `${ME}, cleared to ${o.dest} as filed. Climb and maintain 1,000. Squawk 4521.`, [o.dest, '1,000 ft', 'Squawk 4521']);
  add(12, ...CL, 'x5', `Cleared as filed, 1,000, squawk 4521, ${ME}.`);
  add(17.4, ...G, 'x5', `Ground, ${ME}, hangar one, ready to taxi.`);
  add(21, ...G, 'atc', `${ME}, runway 9, taxi via Alpha. Hold short, traffic on final.`, ['Runway 9', 'Via Alpha', 'Hold short']);
  add(26.2, ...G, 'x5', `Runway 9 via Alpha, hold short, ${ME}.`);
  add(M.lu - 4.6, ...T, 'atc', `${ME}, runway 9, line up and wait.`, ['Line up', 'Wait']);
  add(M.lu - .8, ...T, 'x5', `Line up and wait, ${ME}.`);
  add(t - 7.6, ...T, 'atc', `${ME}, wind 090 at 8, runway 9, cleared for takeoff.`, ['Cleared for takeoff']);
  add(t - 2.6, ...T, 'x5', `Cleared for takeoff, runway 9, ${ME}.`);
  add(t + 14.5, ...P, 'x5', `Coast, ${ME}, climbing 1,000.`);
  add(t + 18, ...P, 'atc', `${ME}, radar contact. Turn right heading 270, maintain 1,000.`, ['Right, heading 270', '1,000 ft']);
  add(t + 24.4, ...P, 'x5', `Right heading 270, 1,000, ${ME}.`);
  add(M.m + 1.4, ...P, 'x5', `Coast, ${ME}, we lost the left motor. Stable on two, continuing.`);
  add(M.m + 7, ...P, 'atc', `${ME}, roger. You are number one for runway 9. Cleared for the approach.`, ['Number one', 'Approach, runway 9']);
  add(M.m + 13.6, ...P, 'x5', `Number one, cleared for the approach, ${ME}.`);
  add(M.tA - 2, ...T, 'atc', `${ME}, runway 9, cleared to land.`, ['Cleared to land']);
  add(M.tA + 2.6, ...T, 'x5', `Cleared to land, runway 9, ${ME}.`);
  add(M.td + 7, ...G, 'atc', `${ME}, welcome. Left at Charlie, taxi to hangar two.`, ['Left at Charlie', 'Hangar two']);
  add(M.td + 12.4, ...G, 'x5', `Left at Charlie, hangar two, ${ME}. Good day.`);
  add(M.T - 10.5, 'Cabin', 'Speakers', 'cabin', `We have arrived at ${o.dest}. Your bags are waiting at the side door.`); return L;
}

// ---------- plain English in, settings out ----------
const W = { zero: 0, oh: 0, one: 1, two: 2, three: 3, tree: 3, four: 4, fower: 4, five: 5, fife: 5, six: 6, seven: 7, eight: 8, nine: 9, niner: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
export function numbers(s) { const T = s.toLowerCase().replace(/(\d),(\d{3})/g, '$1$2').replace(/[^a-z0-9. ]+/g, ' ').split(/\s+/), out = []; let q = []; const flush = () => { if (!q.length) return; if (q.some(x => x === 'h' || x === 'k')) { let tot = 0, run = []; const val = r => r.length > 1 && r.every(v => v < 10) ? +r.join('') : r.reduce((a, b) => a + b, 0); for (const x of q) { if (x === 'k') { tot += (val(run) || 1) * 1000; run = []; } else if (x === 'h') { tot += (val(run) || 1) * 100; run = []; } else run.push(x); } out.push(String(tot + val(run))); } else if (q.every(v => v < 10)) out.push(q.join('')); else { let r = '', p = null; for (const v of q) { if (p != null && p >= 20 && p % 10 === 0 && v < 10) r = r.slice(0, -1) + v; else r += v; p = v; } out.push(r); } q = []; };
  for (const w of T) { if (w in W) q.push(W[w]); else if (w === 'hundred') q.push('h'); else if (w === 'thousand') q.push('k'); else { flush(); out.push(w); } } flush(); return out.join(' '); }
const HD = { north: 360, east: 90, south: 180, west: 270, northeast: 45, southeast: 135, southwest: 225, northwest: 315 }, p3 = h => String(h).padStart(3, '0'), c3 = n => n.toLocaleString('en-US');
// s: { air, h, ft, kt, soc, ppl } now. Returns { say, set } with set only when there is something to fly.
export function parse(text, s) {
  const t = ' ' + numbers(text).replace(/\bpegasus\b|\bhelios\b|\baero x ?5\b|\baero x five\b/g, '') + ' ', say = [], set = {}, side = /\bleft\b/.test(t) ? -1 : /\bright\b/.test(t) ? 1 : 0, sd = side < 0 ? 'Left' : side > 0 ? 'Right' : '', no = r => ({ say: `Unable, ${r}, ${ME}.` }); let m;
  if (m = t.match(/\bsay (?:your )?(altitude|height|heading|speed|battery|fuel|souls|position|intentions)/)) return { say: { altitude: `${c3(Math.round(s.ft / 10) * 10)} ft, ${ME}.`, height: `${c3(Math.round(s.ft / 10) * 10)} ft, ${ME}.`, heading: `Heading ${p3(Math.round(s.h) % 360 || 360)}, ${ME}.`, speed: `${Math.round(s.kt)} kt, ${ME}.`, battery: `Battery ${Math.round(s.soc)} percent, ${ME}.`, fuel: `Battery ${Math.round(s.soc)} percent, turbine running, ${ME}.`, souls: `${s.ppl} aboard, ${ME}.`, position: `Over the bay, ${c3(Math.round(s.ft / 10) * 10)} ft, ${ME}.`, intentions: `Following the filed route, landing runway 9, ${ME}.` }[m[1]] };
  if (!s.air) return no('we are still on the ground');
  if (/\btraffic\b/.test(t) && !/heading|climb|descend/.test(t)) return { say: `Traffic in sight, ${ME}.` };
  if (/\b(resume|own navigation|as filed|cleared to land|cleared for the approach|direct)\b/.test(t)) return { say: `Resuming own navigation, landing runway 9, ${ME}.`, set: { resume: 1 } };
  if (/\bgo around\b/.test(t)) { set.h = 90; set.alt = 1500; return { say: `Going around, runway heading, climbing 1,500, ${ME}.`, set }; }
  const rest = t.replace(/heading (\d+)/, (_, a) => { m = a; set.hq = +a; return ' '; }); let r = rest;
  if (set.hq != null) { const h = set.hq; delete set.hq; if (h > 360) return no(`${h} is not a heading`); set.h = h || 360; set.dir = side; say.push(`${sd ? sd + ' heading' : 'Heading'} ${p3(h || 360)}`); }
  else if (m = r.match(/\b(\d+) degrees\b/)) { if (!side) return { say: `Left or right, for ${ME}?` }; set.h = (Math.round(s.h) + side * +m[1] + 720) % 360 || 360; set.dir = side; say.push(`${sd} ${m[1]} degrees, heading ${p3(set.h)}`); r = r.replace(m[0], ' '); }
  else if (m = r.match(/\b(north|south)?(east|west)\b|\b(north|south)\b/)) { const k = m[0].trim(); set.h = HD[k]; set.dir = side; say.push(`${sd ? sd + ' heading' : 'Heading'} ${p3(HD[k])}`); }
  else if (/\b(360|orbit|circle|hold)\b/.test(r) || /three ?60/.test(r)) { set.spin = side || 1; set.left = /orbit|circle|hold/.test(r) ? 1e9 : 360; say.push(set.left > 1e6 ? `Holding, ${side < 0 ? 'left' : 'right'} turns` : `${sd || 'Right'} three sixty`); r = r.replace(/\b360\b|three ?60/, ' '); }
  if (m = r.match(/\b(\d{2,3}) ?(?:knots|kt|kts)\b/) || r.match(/\b(?:speed|slow|reduce|increase)\D*(\d{2,3})\b/)) { const v = +m[1]; if (v < 110) return no(`${v} is too slow to hold our height`); if (v > 250) return no('250 is the limit down here'); set.kt = v; say.push(`${v} kt`); r = r.replace(m[0], ' '); }
  if (m = r.match(/\b(\d{3,5})\b/)) { const a = +m[1]; if (a < 500) return no('terrain. 500 is the lowest I can go'); if (a > 6000) return no('the bay sector stops at 6,000'); set.alt = a; say.push(`${a < s.ft - 50 ? 'Descending' : a > s.ft + 50 ? 'Climbing' : 'Holding'} ${c3(a)}`); }
  if (!say.length) return { say: `Say again for ${ME}?` };
  return { say: say.map((x, i) => i ? x[0].toLowerCase() + x.slice(1) : x).join(', ') + `, ${ME}.`, set };
}

// ---------- the card on the picture, the full log, and the voices ----------
export function makeRadio({ $, audio, jump, soundOn, askSound }) {
  const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null; let V = {}, L = [], live = null, cur = -1, key = '', end = 0, want = true;
  const pick = () => { if (!synth) return; const v = synth.getVoices().filter(x => /^en/i.test(x.lang)), f = (...q) => { for (const r of q) { const x = v.find(r); if (x) return x; } return null; }, gb = x => /en.GB/i.test(x.lang), us = x => /en.US/i.test(x.lang), fem = x => /hazel|libby|sonia|female|serena|kate|martha|susan|maisie|aria|jenny|zira|samantha|ava|allison/i.test(x.name), mal = x => /guy|david|mark|davis|tony|alex|fred|daniel|aaron|reed|eric|roger|steffan|male|evan|nathan|tom/i.test(x.name) && !/female/i.test(x.name);
    V = { x5: f(x => gb(x) && /hazel/i.test(x.name), x => gb(x) && fem(x), gb, fem, () => true), a: f(x => us(x) && mal(x), us, mal, () => true), b: f(x => us(x) && fem(x), us, () => true) }; };
  if (synth) { pick(); try { synth.addEventListener('voiceschanged', pick); } catch (e) { } }
  const hush = () => { if (synth) try { synth.cancel(); } catch (e) { } };
  function talk(l, rate = 1) { if (!synth || !want || !soundOn()) return; try { hush(); const u = new SpeechSynthesisUtterance(spoken(l.say)), me = l.who !== 'atc', v = me ? V.x5 : /Tower|Ground/.test(l.st) ? V.a : V.b; if (v) { u.voice = v; u.lang = v.lang; } u.rate = Math.min(1.9, (me ? 1.06 : 1.16) * rate); u.pitch = me ? 1.02 : /Tower/.test(l.st) ? .82 : /Ground/.test(l.st) ? 1 : .94; u.volume = audio.speech?.() ?? 1; if (l.who !== 'cabin') { audio.hit('ptt'); audio.hit('squelch', Math.min(8, l.d / rate)); u.onend = () => audio.hit('ptt', .7); } synth.speak(u); } catch (e) { } }
  const row = (l, i) => `<div class="rl ${l.who}${i ? ' old' : ''}"><small>${l.who === 'atc' ? l.st : l.who === 'cabin' ? (l.st === 'Your phone' ? 'To your phone' : 'To the cabin') : ME}</small><p>${l.say}</p>${l.set?.length ? `<span>${l.set.map(x => `<em>${x}</em>`).join('')}</span>` : ''}</div>`;
  function draw(S, i, on, t) { const l = S[i], k = i + '|' + on + '|' + !!live + '|' + soundOn() + S.length; if (k === key) return; key = k; const el = $('radio'); el.hidden = !l; if (!l) return; $('rdH').innerHTML = `<b>${l.st}</b><span>${l.f}</span>`; $('rdW').className = 'wv' + (on ? ' on ' + l.who : ''); $('rdS').hidden = soundOn(); $('rdL').innerHTML = S.slice(Math.max(0, i - 2), i + 1).reverse().map(row).join('') || ''; }
  return {
    get cur() { return (live || L)[cur]; }, get lines() { return L; }, hush, set want(v) { want = v; if (!v) hush(); },
    load(S) { L = S; live = null; cur = -1; key = ''; hush(); $('rlog').innerHTML = S.map((l, i) => `<button class="rl ${l.who}" data-i="${i}"><small>${l.who === 'atc' ? l.st : l.who === 'cabin' ? (l.st === 'Your phone' ? 'To your phone' : 'To the cabin') : ME}</small><p>${l.say}</p></button>`).join(''); [...$('rlog').children].forEach((b, i) => b.addEventListener('click', () => jump(L[i].t))); },
    // follow the flight clock; speak a call once, when the clock runs past it
    tick(t, play, rate) { if (live) { const l = live[live.length - 1]; draw(live, live.length - 1, l && performance.now() < end, 0); return; } let i = -1; while (i < L.length - 1 && L[i + 1].t <= t) i++; if (i !== cur) { if (play && i === cur + 1 && i >= 0 && t - L[i].t < 1.5 && rate < 2) talk(L[i], rate); else if (i < cur || i > cur + 1) hush(); cur = i; [...$('rlog').children].forEach((b, k) => { b.setAttribute('aria-current', k === i); b.classList.toggle('done', k < i); }); } if (!play) hush(); draw(L, Math.max(0, i), i >= 0 && play && t < L[i].t + L[i].d, t); $('radio').hidden = i < 0; },
    // talking with you instead of the script
    open() { if (!live) { live = []; hush(); } }, close() { live = null; key = ''; },
    tell(say) { talk({ who: 'cabin', say, st: '', d: SAY(say) }); },
    push(who, say, st, set) { live ??= []; const l = { who, say, st, f: '124.4', set, d: SAY(say) }; live.push(l); end = performance.now() + l.d * 1000; talk(l); return l.d; }
  };
}
