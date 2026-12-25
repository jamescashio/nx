// Sound for everything that moves. It reads the same numbers that move the model, so a door is heard when the door moves,
// whoever opened it: a button, a scene, the tour, a flight or the owner's phone.
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mx = (...v) => Math.max(...v.map(x => x || 0)), F = (a, ...k) => mx(...k.map(n => a.flow?.[n]));
// up: leaves rest. dn: comes home, at which point. off: leaves its far end. Each is [sound, loudness, pitch]. m: the motor, [loop, loudness, pitch, speed that counts as full].
const CH = {
  gull: { x: s => mx(s.gullL, s.gullR), up: ['doorO', .9], dn: ['doorC', .95, 1], at: .36, m: ['servo', .3, .8, .7] },
  hold: { x: s => s.hold, up: ['hatchO', .9, .82], dn: ['doorC', .7, 1.12], at: .34, m: ['servo', .42, .72, .7] },
  frunk: { x: s => s.frunk, up: ['hatchO', .8, .92], dn: ['hatchC', .8, .8], at: .05, m: ['servo', .4, .86, .7] },
  cowl: { x: s => s.cowl, up: ['hatchO', .8, .86], dn: ['hatchC', .9, .74], at: .05, m: ['servo', .4, .78, .7] },
  port: { x: s => s.port, up: ['hatchO', .5, 1.3], dn: ['hatchC', .5, 1.2], at: .06, m: ['servo', .16, 1.25, 1] },
  fold: { x: s => s.fold, dn: ['hatchC', .35, 1.15], at: .03, off: ['hatchC', .25, 1.3], m: ['servo', .4, 1, .6] },
  swivel: { x: s => s.swivel, dn: ['hatchC', .3, .9], at: .02, m: ['servo', .42, .66, .6] },
  kneel: { x: s => s.kneel, up: ['kneel', .8], off: ['kneel', .5, 1.2], m: ['screw', .3, .9, .7] },
  stair: { x: s => mx(s.stairL, s.stairR), up: ['hatchO', .55, 1.15], dn: ['hatchC', .75, .95], at: .03, off: ['hatchC', .5, .82], m: ['servo', .36, .84, .32] },
  gear: { x: s => s.gear, up: ['gearU', .95], off: ['gearD', .95], m: ['screw', .34, 1.15, .4] },
  wipe: { x: s => s.wipe > 0 && s.wipe < 1 ? s.wipe : 0, m: ['servo', .5, 1.35, .12] },
  cells: { x: s => s.cells, up: ['cover', .9], off: ['cover', .8, .92] },
  mask: { x: s => s.mask, up: ['mask', .9], dn: ['hatchC', .4, 1.2], at: .05, m: ['servo', .14, 1.4, .3] },
  rat: { x: s => s.rat, up: ['ratO', 1], m: ['screw', .22, .8, .5] },
  krug: { x: s => s.krug, m: ['screw', .5, 1.1, .5] }, flap: { x: s => s.flap, m: ['screw', .6, .95, .5] },
  tab: { x: s => Array.isArray(s.tab) ? s.tab[0] : s.tab || 0, m: ['servo', .22, 1.6, 3] },
  spoil: { x: s => s.spoil, up: ['swoosh', .34, 1.35], dn: ['hatchC', .4, .9], at: .04, m: ['servo', .3, 1.2, 1.2] },
  roll: { x: s => s.roll, m: ['servo', .34, 1.15, 2.4] }, el: { x: s => s.el, m: ['servo', .34, .92, 2.4] }, yaw: { x: s => s.yawC, m: ['servo', .34, 1.02, 2.4] },
  steer: { x: s => s.steer, m: ['servo', .3, .9, 1.2] }, scoop: { x: s => s.door, m: ['servo', .3, .74, .5] }, valve: { x: s => s.fv, up: ['hatchC', .9, .7], off: ['hatchC', .8, .8] }, ofv: { x: s => s.ofv, m: ['servo', .16, 1.3, .4] },
  bp: { x: s => (Array.isArray(s.bp) ? s.bp[1] : s.bp || 0) / 60, m: ['servo', .4, .6, .5] }, fb: { x: s => (s.fb || 0) / 60, m: ['servo', .34, .7, .5] },
  pack: { x: s => s.rpk, up: ['bag', .7, .7], m: ['screw', .5, .8, .2] },
  hoop: { x: (s, a) => a.hoop, up: ['shimmer', .7], off: ['hatchC', .3, 1.1] }, wall: { x: (s, a) => a.wall, up: ['doorC', .5, .8] }, btn: { x: (s, a) => a.btn, up: ['chime', 1] },
  xray: { x: (s, a) => a.xr, up: ['swoosh', .2, 1.25], off: ['swoosh', .12, .9] }, apart: { x: (s, a) => a.ex, up: ['swoosh', .8, .62], dn: ['doorC', .9, .8], at: .04, off: ['swoosh', .6, .8] },
  sweep: { x: (s, a) => a.sweep == null ? 0 : 1, up: ['swoosh', .6, .5] }, glass: { x: (s, a) => mx(...(a.glass || [0])), up: ['shimmer', .8], off: ['shimmer', .5] }, ar: { x: (s, a) => a.ar, up: ['blip', 1], off: ['blip', .5] },
  melt: { x: (s, a) => a.frost, off: ['ice', .9], at: .02 }, cell: { x: (s, a) => a.cell, up: ['zap', .9] }, gas: { x: (s, a) => a.vent, up: ['ext', .9, .8] },
  cable: { x: (s, a, st) => st.plug, up: ['plug', 1], dn: ['plug', .8, 1.1], at: .5 }, post: { x: (s, a) => a.post, m: ['screw', .3, .7, .5] },
  alarm: { x: (s, a) => a.red ? 1 : 0, up: ['alarm', 1] }, dog: { x: (s, a) => a.pet, up: ['dog', .9] }, look: { x: (s, a) => a.see, up: ['ping', 1] }, hot: { x: (s, a) => a.hot, dn: ['down', .9, .85], at: .3 },
};
// Things that happen at one moment of a scene, [seconds, sound, loudness, pitch], and sounds that last, [loop, from, to, loudness, pitch].
const CUE = {
  'Walk up and get in': [[.1, 'chirps', 1]], 'Load the luggage': [[2.4, 'bag', .9], [3.9, 'bag', .8, 1.1], [5.4, 'bag', .9, .9], [7, 'bag', .8, 1.05]], 'Slide in the range pack': [[7.5, 'bag', .9, .7], [8.6, 'plug', .9], [9, 'good', 1]],
  'Meet the brains': [[3.2, 'think', 1], [4.6, 'think', .8], [6, 'think', .7]], 'Check it from your phone': [[.5, 'chirps', .8]], 'Stand guard': [[.3, 'chirps', .7], [3, 'ping', 1], [5, 'ping', .8], [8.4, 'alarm', 1], [10.1, 'alarm', .8]],
  'See all around': [[3, 'ping', .9], [5.2, 'ping', .8], [7.4, 'ping', .8], [9.6, 'ping', .6]], 'Change the blade pitch': [[13.9, 'reverse', .5, 1.15]], 'Lose a motor': [[2.4, 'down', .7], [2.8, 'caution', 1]], 'Lose a battery pack': [[3.2, 'caution', 1], [7.4, 'chime', .7]],
  'Lose the turbine': [[3, 'caution', 1], [4.2, 'good', .7]], 'Contain a battery fault': [[3, 'caution', 1]], 'Stop short in the wet': [[.12, 'tire', 1], [.5, 'tire', .6, 1.15], [1.9, 'reverse', 1]], 'Lose cabin pressure': [[2.15, 'burst', 1], [2.5, 'horn', .8], [5.4, 'horn', .5], [15.4, 'chime', .8]],
  'Drop the air driven generator': [[.2, 'down', .6], [1.1, 'caution', 1], [10.4, 'good', .8]], 'Reach for the rescue gear': [[5.6, 'caution', .8], [6.8, 'ext', .7], [10.2, 'beacon', 1], [12.4, 'beacon', .7]], 'Steer with a jammed tail': [[1.3, 'zap', .7], [1.7, 'caution', 1]],
  'Fire bottles': [[2.2, 'ext', .9]], 'Radios': [[1, 'ptt', 1], [1.6, 'beacon', .5]], 'Cameras and lidar': [[1.2, 'ping', .9], [3.4, 'ping', .7], [5.6, 'ping', .6]], 'Parachute hatch': [[1.6, 'hatchO', .6, .9]], 'Nose computers': [[2, 'think', .9], [3.6, 'think', .7]],
  'Feel the bump before it hits': [[9.6, 'swoosh', .9, .6], [18, 'ping', .8], [19.6, 'ping', .6], [21.2, 'ping', .6], [24.3, 'servo', .5, 1.5], [24.8, 'swoosh', .3, .8]], 'See through dark and fog': [[5.2, 'ping', .9], [8.8, 'caution', .7]], 'Airbags in the belts': [[5.6, 'burst', .5, 1.3]], 'Gust laser': [[1.2, 'ping', .8], [3.2, 'ping', .6], [5.2, 'ping', .6]], 'Quiet at your ears': [[6.4, 'chime', .5]],
  'Air sensors': [[.6, 'ping', .4]], 'Wingtip lights': [[.2, 'tick', 1]], 'Side stick': [[6.4, 'chime', .4]],
}, LONG = {
  'Lose cabin pressure': [['breath', 7.4, 26, .95, 1], ['dive', 15.2, 25, .85, 1]], 'Drop the air driven generator': [['dive', 0, 31, .34, .9]], 'Oxygen in the armrest': [['breath', 2, 6.2, .9, 1]], 'Pet mode': [['vent', 0, 13, .5, 1]], 'Melt the ice': [['dive', 0, 12, .22, .9]],
  'Motors forward, against flutter': [['shake', 1, 6.4, .6, .9], ['shake', 6.4, 8.2, .25, .9]], 'Propellers on a stiff mount': [['shake', 1, 5.2, .6, 1.1], ['shake', 5.2, 6.8, .22, 1.1]], 'A tail that stays calm when loose': [['shake', 1, 5.6, .6, 1], ['shake', 5.6, 7.4, .22, 1]], 'Ailerons that stay calm when loose': [['shake', .8, 5.4, .5, 1.25], ['shake', 5.4, 7.2, .2, 1.25]],
  'Heated edges': [['charge', 1.2, 6.8, .2, 1.3]], 'Breathe easy up high': [['dive', 0, 18, .12, .9]],
};
export function makeFoley(audio) {
  let P = {}, V = {}, B = {}, lastN = '', lastT = 0, chk = 0, walk = 0, pk = 1, ft = 0;
  const hit = (a, k) => a && audio.hit(a[0], (a[1] ?? 1) * k, a[2] || 1);
  return {
    reset() { P = {}; V = {}; },
    // c: mode, name and time of the scene, camera distance, flying state
    tick(s, st, dt, c) {
      if (!(dt > 0)) return; const a = st.act || {}, L = {}, add = (n, g, r = 1) => { if (g < .004) return; const o = L[n]; if (!o) L[n] = [g, r]; else { if (g > o[0]) o[1] = r; o[0] = Math.min(1.1, o[0] + g * .5); } }, near = cl(.12 + 9 / (4 + (c.dist || 8)), .52, 1), fly = c.mode === 'fly', big = fly ? .55 : 1;
      if (c.mode !== pk) { pk = c.mode; P = {}; } if (fly) { if (Math.abs(c.ft - ft) > 1.2) P = {}; }
      const t = c.t, n = c.n || '', same = n === lastN && t >= lastT, t0 = same ? lastT : -1;
      for (const k in CH) {
        const h = CH[k], x = h.x(s, a, st) || 0, p = P[k]; P[k] = x; if (p == null || Math.abs(x - p) > (k === 'sweep' || k === 'alarm' || k === 'cable' ? 2 : .36)) { V[k] = 0; B[k] = x; continue; }
        const v = V[k] = (V[k] || 0) + (Math.abs(x - p) / dt - (V[k] || 0)) * Math.min(1, dt * 14);
        if (h.up && p <= .02 && x > .02) hit(h.up, near * big); if (h.dn && p > h.at && x <= h.at) hit(h.dn, near * big); if (x > p + 1e-5) B[k] = x; else if (h.off && B[k] > .05 && x < B[k] * .97) { hit(h.off, near * big); B[k] = 0; }
        if (h.m && v > .015 && !(fly && (k === 'bp' || k === 'fb'))) add(h.m[0], h.m[1] * near * (fly ? .4 : 1) * Math.pow(cl(v / h.m[3]), .7), h.m[2] * (.82 + .3 * cl(v / h.m[3])));
      }
      if (n && t - t0 < 1) for (const q of CUE[n] || []) if (q[0] > t0 && q[0] <= t) audio.hit(q[1], (q[2] ?? 1) * Math.max(.6, near), q[3] || 1);
      for (const q of n && LONG[n] || []) { const e = cl(Math.min((t - q[1]) / .7, (q[2] - t) / .7)); if (e > 0) add(q[0], q[3] * e, q[4]); }
      // what keeps running: air, liquid, electricity, the small wind turbine, a person walking
      add('vent', .5 * mx(F(a, 'cabIn', 'cabOut')) + .26 * F(a, 'suck'), 1); add('dive', .2 * mx(F(a, 'air', 'in', 'wake', 'fan'), .9 * (a.air || 0)), 1.1); add('liquid', .5 * F(a, 'gly', 'gly2', 'fuK', 'fuI', 'fuT', 'fuU', 'fuN') * near, F(a, 'fuK', 'fuI', 'fuT', 'fuU', 'fuN') ? .85 : 1.1);
      add('charge', mx(st.chg && !fly ? .5 : 0, a.pulse ? .22 : 0, .3 * F(a, 'amG', 'amB', 'amF', 'amW', 'bus'), .2 * (a.heat || 0)), st.chg ? 1 : 1.25); if ((s.ratw || 0) > .01) add('ratL', .75 * Math.sqrt(s.ratw) * near, .55 + .55 * s.ratw);
      if (a.stall) { const b = cl((a.stall[1] - 12.4) / 2.6) * a.stall[0]; add('shake', .5 * b, .85); add('dive', .22 * a.stall[0], .9); }
      if (a.who) { walk -= dt; if (a.who.m && a.who.k > .8 && walk <= 0) { audio.hit('steps', .9 * a.who.k); walk = 4.3; } if (!a.who.m) walk = 0; } else walk = 0;
      const q = Math.floor(a.chk || 0); if (q > chk && n) audio.hit(q >= 6 ? 'good' : 'beep', 1); chk = q;
      if (fly && c.M) { const M = c.M, on = x => ft < x && c.ft >= x && c.ft - ft < .6; if (on(M.td) && !M.sum) { audio.hit('tire', 1); if (!M.par) audio.hit('reverse', .8, 1, 1.1); else audio.hit('impact', .5); } if (M.par) { if (on(M.f + .15)) { audio.hit('hatchO', .8); audio.hit('chuteR', 1, 1, .5); } if (on(M.f + 2.2)) audio.hit('chuteO', 1); if (on(M.f + 4.4)) audio.hit('chuteO', .8, .85); } if (M.sos && on(.6)) audio.hit('caution', 1); if (M.sum && on(1)) audio.hit('chirps', 1); }
      ft = c.ft || 0; lastN = n; lastT = t;
      for (const k of ['servo', 'screw', 'breath', 'dive', 'ratL', 'charge', 'vent', 'liquid', 'shake']) audio.loop(k, L[k] ? L[k][0] : 0, L[k] ? L[k][1] : 1);
    }
  };
}
