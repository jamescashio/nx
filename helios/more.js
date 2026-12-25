// Load and balance, the hangar check, and the small 3D effects the newer scenes use.
import { makeStrike } from './strike.js';
import { THREE, ctex } from './kit.js';
import { SEATS, LEN, GEAR } from './geom.js';
import { X5, VERS, empty, cg, BAL, noseLift, takeoff, TAIL, XF } from './aero5.js';
import { TANK } from './fuel.js';

const nf = (x, d = 0) => (+x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }), LB = .45359237, FT = 3.28084, GAL = 6.7;
const lbkg = lb => `${nf(Math.round(lb / 10) * 10)} lb (${nf(Math.round(lb * LB / 10) * 10)} kg)`, $ = id => document.getElementById(id);
const xOf = mac => X5.xac + .25 * X5.mac - mac * X5.mac, HCG = 1.45;

// ---------- will it balance ----------
export function makeLoad() {
  const L = { on: [1, 1, 1, 1, 0, 0, 0], each: 190, bags: 120, fuel: 100, key: '' }, tank = TANK.gal * GAL;
  const box = $('ldSeats'); if (!box) return { refresh() { }, state: () => null };
  box.innerHTML = `<svg viewBox="0 0 100 150" aria-hidden="true"><path d="M50 4C30 22 24 52 24 84v52c0 6 4 10 10 10h32c6 0 10-4 10-10V84c0-32-6-62-26-80Z" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.4"/></svg>` + SEATS.map((s, i) => `<button data-i="${i}" aria-pressed="false" aria-label="${s[0]}" style="left:${50 + s[2] / .56 * 20}%;top:${[34, 34, 58, 58, 82, 82, 82][i]}%"></button>`).join('');
  const sum = () => { const B = X5.ver === 'bat', k = X5.pack, e = empty(k), n = L.on.reduce((a, b) => a + b, 0), ppl = L.on.map(o => o ? L.each : 0), fuel = B ? 0 : tank * L.fuel / 100, w = e + n * L.each + L.bags + fuel, c = cg(ppl, { hold: L.bags }, fuel, k), c0 = B ? c : cg(ppl, { hold: L.bags }, Math.min(fuel, 150), k), lim = BAL(Math.min(w, X5.lb)); return { B, k, e, n, ppl, fuel, w, c, c0, lim, over: w - X5.lb, fits: Math.max(0, Math.min(tank, X5.lb - e - n * L.each - L.bags)) }; };
  function draw() {
    const S = sum(), { B, c, c0, lim } = S; L.key = [X5.ver, X5.pack, X5.lb].join();
    box.querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', !!L.on[i]); b.textContent = L.on[i] ? '●' : ''; });
    $('ldPO').textContent = `${nf(L.each)} lb (${nf(L.each * LB)} kg)`; $('ldBO').textContent = lbkg(L.bags); if ($('ldFO')) $('ldFO').textContent = `${nf(Math.round(S.fuel / GAL))} gal, ${lbkg(S.fuel)}`;
    const ok = S.over <= 0, inB = c.mac >= lim.fwd - 1e-6 && c.mac <= lim.aft + 1e-6, in0 = c0.mac >= lim.fwd - 1e-6 && c0.mac <= lim.aft + 1e-6, good = ok && inB && in0;
    // bar: nose to the left, the green band is the room between the limits, in percent of the mean wing chord
    const a = -.1, b = .5, X = m => 20 + (Math.max(a, Math.min(b, m)) - a) / (b - a) * 300, dot = (m, col, r) => `<circle cx="${X(m)}" cy="34" r="${r}" fill="${col}" stroke="#0b1018" stroke-width="2"/>`;
    $('ldBar').innerHTML = `<svg viewBox="0 0 340 78" role="img" aria-label="Balance point ${nf(c.mac * 100)} percent of the mean wing chord. Limits ${nf(lim.fwd * 100)} to ${nf(lim.aft * 100)} percent."><rect x="20" y="28" width="300" height="12" rx="6" fill="currentColor" fill-opacity=".14"/><rect x="${X(lim.fwd)}" y="28" width="${X(lim.aft) - X(lim.fwd)}" height="12" rx="3" fill="#1fa45c" fill-opacity=".8"/>${B ? '' : `<line x1="${X(c.mac)}" y1="34" x2="${X(c0.mac)}" y2="34" stroke="#ffd35a" stroke-width="3"/>` + dot(c0.mac, '#ffd35a', 5)}${dot(c.mac, inB ? '#fff' : '#ff5a62', 7.5)}<text x="${X(lim.fwd)}" y="20" text-anchor="middle" class="ldx">${nf(lim.fwd * 100)}%</text><text x="${X(lim.aft)}" y="20" text-anchor="middle" class="ldx">${nf(lim.aft * 100)}%</text><text x="20" y="62" class="ldx">Nose</text><text x="320" y="62" text-anchor="end" class="ldx">Tail</text><text x="${Math.max(60, Math.min(280, X(c.mac)))}" y="62" text-anchor="middle" class="ldx" style="font-weight:600">${nf(c.mac * 100)}%</text></svg>`;
    const nl = noseLift(Math.min(S.w, X5.lb), Math.max(lim.fwd, Math.min(lim.aft, c.mac))), to = takeoff(Math.min(S.w, X5.lb), 0, 1, { mac: Math.max(lim.fwd, Math.min(lim.aft, c.mac)) });
    $('ldT').innerHTML = [['Empty aircraft, ' + X5.pack + ' kWh pack', lbkg(S.e)], [`People, ${S.n}`, lbkg(S.n * L.each)], ['Bags in the hold', lbkg(L.bags)], ...(B ? [] : [['Fuel', lbkg(S.fuel)]]), ['Loaded', `<b>${lbkg(S.w)}</b>`], [ok ? 'Room left' : 'Over the limit by', `<span class="${ok ? '' : 'ldOv'}">${lbkg(Math.abs(S.over))}</span>`], ['Balance point at takeoff', `${nf(c.mac * 100)}% of the mean wing chord`], ...(B ? [] : [['Balance point, tanks nearly dry', `${nf(c0.mac * 100)}%`]]), ['Nose lifts at', `${nf(nl)} kt (${nf(nl * 1.852)} km/h)`], ['Takeoff roll, sea level', `${nf(Math.round(to.roll / 10) * 10)} ft (${nf(to.roll * .3048)} m)`]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    $('ldSay').innerHTML = good ? `<b>It balances.</b> ${B ? 'The battery never moves, so the balance point stays put for the whole flight.' : 'The fuel sits in the wing, close to the balance point, so burning it moves the point very little.'}` : !ok ? `<b>Too heavy.</b> ${B ? `Leave ${lbkg(S.over)} behind.` : `Fuel that fits with this load: ${nf(Math.round(S.fits / GAL))} gal, ${lbkg(S.fits)}.`}` : `<b>Out of balance.</b> The point is too far ${c.mac > lim.aft || c0.mac > lim.aft ? 'back. Move people forward or take bags out of the hold.' : 'forward. Move people back or put bags in the hold.'}`;
    $('ldSay').dataset.ok = good ? 1 : 0; L.out = { S, good };
  }
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; L.on[i] = L.on[i] ? 0 : 1; draw(); }));
  for (const [id, k] of [['ldP', 'each'], ['ldB', 'bags'], ['ldF', 'fuel']]) $(id)?.addEventListener('input', e => { L[k] = +e.target.value; draw(); });
  $('ldFill')?.addEventListener('click', () => { const S = sum(); L.fuel = Math.floor(S.fits / tank * 100); $('ldF').value = L.fuel; draw(); });
  $('ldAll')?.addEventListener('click', () => { L.on = L.on.every(Boolean) ? [1, 0, 0, 0, 0, 0, 0] : [1, 1, 1, 1, 1, 1, 1]; draw(); });
  draw();
  return { refresh() { if (L.key !== [X5.ver, X5.pack, X5.lb].join()) draw(); }, state: () => L.out, draw };
}

// ---------- fit it in a hangar ----------
export function makeHangar() {
  const el = $('hgS'); if (!el) return; const H = { w: 70, h: 18 }, span = X5.b * FT, len = LEN * FT, tall = TAIL.tip * FT;
  function draw() {
    const side = (H.w - span) / 2, top = H.h - tall, okW = side >= 1.5, okH = top >= 1, k = 300 / Math.max(H.w, span + 6), cx = 170, W = H.w * k, S = span * k, Ln = len * k, y0 = 26;
    el.innerHTML = `<svg viewBox="0 0 340 ${Math.round(Ln + 62)}" role="img" aria-label="Pegasus seen from above in a hangar door ${nf(H.w)} ft wide."><rect x="${cx - W / 2}" y="8" width="${W}" height="${Ln + 44}" rx="4" fill="currentColor" fill-opacity=".07" stroke="${okW ? '#1fa45c' : '#ff5a62'}" stroke-width="2"/><line x1="${cx - W / 2}" y1="${Ln + 52}" x2="${cx + W / 2}" y2="${Ln + 52}" stroke="${okW ? '#1fa45c' : '#ff5a62'}" stroke-width="5"/>
<path d="M${cx} ${y0}c${Ln * .05} ${Ln * .09} ${Ln * .055} ${Ln * .2} ${Ln * .055} ${Ln * .34}v${Ln * .42}c0 ${Ln * .1}-${Ln * .02} ${Ln * .18}-${Ln * .055} ${Ln * .24}c-${Ln * .035}-${Ln * .06}-${Ln * .055}-${Ln * .14}-${Ln * .055}-${Ln * .24}v-${Ln * .42}c0-${Ln * .14} ${Ln * .005}-${Ln * .25} ${Ln * .055}-${Ln * .34}Z" fill="currentColor" fill-opacity=".55"/>
<path d="M${cx - S / 2} ${y0 + Ln * .56}l${S / 2 - Ln * .05}-${Ln * .1}h${Ln * .1}l${S / 2 - Ln * .05} ${Ln * .1}v${Ln * .035}l-${S / 2 - Ln * .05} ${Ln * .03}h-${Ln * .1}l-${S / 2 - Ln * .05}-${Ln * .03}Z" fill="currentColor" fill-opacity=".55"/>
<path d="M${cx - Ln * .2} ${y0 + Ln * .96}l${Ln * .2}-${Ln * .1}l${Ln * .2} ${Ln * .1}v${Ln * .04}h-${Ln * .4}Z" fill="currentColor" fill-opacity=".55"/><circle cx="${cx}" cy="${y0 + Ln * .93}" r="${Ln * .065}" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/>
<text x="${cx}" y="${y0 + Ln * .47}" text-anchor="middle" class="ldx">${nf(span, 1)} ft wing</text></svg>`;
    $('hgWO').textContent = `${nf(H.w)} ft (${nf(H.w / FT, 1)} m)`; $('hgHO').textContent = `${nf(H.h)} ft (${nf(H.h / FT, 1)} m)`;
    $('hgT').innerHTML = (okW ? `<b>It fits the door,</b> with ${nf(side, 1)} ft (${nf(side / FT, 1)} m) to spare at each wingtip.` : side >= 0 ? `<b>Too tight.</b> Only ${nf(side, 1)} ft (${nf(side / FT, 1)} m) at each wingtip.` : `<b>Too wide by ${nf(-side * 2, 1)} ft (${nf(-side * 2 / FT, 1)} m).</b> The wing does not fold.`) + ' ' + (okH ? `The tail clears the top by ${nf(top, 1)} ft (${nf(top / FT, 1)} m).` : `<b>The tail is ${nf(-top + 1, 1)} ft (${nf((-top + 1) / FT, 1)} m) too tall</b> for this door with a safe gap.`) + ` Pegasus is ${nf(span, 1)} ft (${nf(X5.b, 1)} m) across, ${nf(len, 1)} ft (${nf(LEN, 1)} m) long and ${nf(tall, 1)} ft (${nf(TAIL.tip, 1)} m) high at the tail tips.`;
  }
  for (const [id, k] of [['hgW', 'w'], ['hgH', 'h']]) $(id)?.addEventListener('input', e => { H[k] = +e.target.value; draw(); }); draw();
}

// ---------- 3D: balance marks on the floor, and effects for the newer scenes ----------
export function makeFx(root, tailP, X) {
  const G = new THREE.Group(); root.add(G); const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, fog: false }), add = (g, m, p) => { const x = new THREE.Mesh(g, m); if (p) x.position.set(...p); x.castShadow = false; x.visible = false; G.add(x); return x; };
  const spot = ctex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), spr = (col, s, p) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot, color: col, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); m.scale.setScalar(s); m.position.set(...p); m.visible = false; G.add(m); return m; };
  // balance: a green band on the floor between the limits, a line and a ball where the loaded aircraft balances
  const band = add(new THREE.PlaneGeometry(1, 3.2).rotateX(-Math.PI / 2), glow(0x1fa45c, .5)), lim = [0, 1].map(() => add(new THREE.BoxGeometry(.035, .012, 3.5), glow(0x7dffb0, .95))), line = add(new THREE.BoxGeometry(.06, .014, 4.4), glow(0xffffff, .95)), post = add(new THREE.CylinderGeometry(.012, .012, 1, 8), glow(0xffffff, .7)), ball = add(new THREE.SphereGeometry(.13, 24, 16), glow(0xffd35a, 1)), ball0 = add(new THREE.SphereGeometry(.09, 20, 12), glow(0xffd35a, .7));
  for (const m of [band, ...lim, line, post, ball, ball0]) m.renderOrder = 4; ball.material.depthTest = ball0.material.depthTest = post.material.depthTest = false;
  // lightning: three jagged paths in to the nose and out of a tail tip, drawn one at a time so it flickers
  const jag = (a, b, n, amp, seed) => { let r = seed; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 - .5; }, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), P = []; for (let i = 0; i <= n; i++) { const u = i / n, k = Math.sin(u * Math.PI) * amp, p = A.clone().lerp(B, u); if (i && i < n) p.add(new THREE.Vector3(rnd() * k, rnd() * k * .5, rnd() * k)); P.push(p); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'catmullrom', .05), n * 3, .028, 5); };
  const NOSE = [6.86, 1.36, 0], TIP = [-6.86, TAIL.tip - .03, 2.72], boltM = glow(0xe6f0ff, 1); boltM.blending = THREE.AdditiveBlending;
  const bolts = [11, 29, 47].map(sd => [add(jag([10.5, 15, 2.5], NOSE, 14, 3.2, sd), boltM), add(jag(TIP, [-13, -2, 6.5], 10, 2.2, sd + 5), boltM)]), fl = [spr(0xbfd4ff, 5, NOSE), spr(0xbfd4ff, 4, TIP)];
  // the path the strike takes through the copper mesh in the skin
  const meshM = glow(0xffb24a, 1); meshM.blending = THREE.AdditiveBlending; const way = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([NOSE, [5.2, 2.2, 0], [3.3, 2.92, 0], [.5, 3.08, 0], [-2.6, 2.86, 0], [-5.2, 2.9, .25], [-6.05, 3.05, .95], [-6.4, 3.75, 1.75], TIP].map(p => new THREE.Vector3(...p))), 90, .03, 6), meshM); way.renderOrder = 5; way.material.depthTest = false;
  // turbine bay: fire, then the white cloud from the bottles
  const fire = [0, 1, 2].map(i => spr(i ? 0xff7a1a : 0xffd24a, 1.5 - i * .3, [-3.55 - i * .25, 2.38 + i * .06, (i - 1) * .14])), puff = [0, 1].map(i => spr(0xdfe8f5, 2.4, [-3.5 - i * .5, 2.4, 0])); for (const m of puff) m.material.blending = THREE.NormalBlending;
  // a bird, and the ring where it lands
  const bird = add(new THREE.SphereGeometry(.11, 12, 8).scale(2.1, .7, 1), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: .9 })), wg = add(new THREE.BoxGeometry(.12, .02, .62), bird.material), hit = spr(0xffffff, 1, [.42, 1.5, 4.2]);
  const strike = makeStrike(add);
  // satellites: four lines down to the roof antenna
  const SAT = [[9, 16, 6], [-7, 17, -8], [2, 18, -4], [-3, 15, 9]], ANT = [.13, 3.06, 0], satM = [0, 1, 2, 3].map(() => new THREE.LineDashedMaterial({ color: 0x7dffb0, dashSize: .35, gapSize: .25, transparent: true, depthWrite: false, toneMapped: false, fog: false })), sats = SAT.map((p, i) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p), new THREE.Vector3(...ANT)]), satM[i]); l.computeLineDistances(); l.visible = false; G.add(l); return l; }), jam = spr(0xff4a55, 6, [8, 6, -10]);
  // parked: yellow chocks ahead of and behind each main wheel, off as soon as the gear or a scene moves
  const chockM = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: .7 }), wedge = new THREE.Shape(), CX = GEAR.r * .55, CR = GEAR.r + .004, cy = x => GEAR.r - Math.sqrt(CR * CR - x * x); { const x1 = GEAR.r * .8; wedge.moveTo(CX + .0, 0); wedge.lineTo(CX + .225, 0); wedge.quadraticCurveTo(CX + .222, .018, CX + .21, .024); wedge.lineTo(x1 + .02, cy(x1)); wedge.lineTo(x1, cy(x1)); for (let i = 1; i <= 10; i++) { const x = x1 + (CX - x1) * i / 10; wedge.lineTo(x, Math.max(0, cy(x))); } wedge.closePath(); } const wg3 = new THREE.ExtrudeGeometry(wedge, { depth: .26, bevelEnabled: false }).translate(0, 0, -.13), chocks = new THREE.Group(); chocks.visible = false; G.add(chocks);
  for (const z of [GEAR.z, -GEAR.z]) for (const f of [1, -1]) { const m = new THREE.Mesh(wg3, chockM); m.position.set(GEAR.x - GEAR.trail, 0, z); m.scale.x = f; m.castShadow = true; chocks.add(m); const r = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, GEAR.r * 1.74, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8dde4, roughness: .8 })); if (f > 0) { r.position.set(GEAR.x - GEAR.trail, .096, z + Math.sign(z) * .132); chocks.add(r); } }
  // a white position light on each tail tip, turning with its half
  const tipM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.4, roughness: .3 }); (tailP || []).forEach((P, i) => { const s2 = i ? -1 : 1, v = 3.755, a = 44 * Math.PI / 180, m = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8).scale(1.6, 1, 1), tipM); m.position.set(-.85, Math.sin(a) * v, Math.cos(a) * v * s2); m.castShadow = false; m.userData.kind = 'mech'; P.add(m); });
  let was = '';
  return {
    park(on, t = 0) { chocks.visible = !!on; if (X?.coverG) { X.coverG.visible = !!on; X.rib.forEach((r, i) => { r.rotation.z = .05 * Math.sin(t * 1.1 + i * 2); r.rotation.x = .07 * Math.sin(t * .8 + i); }); } }, tip(k) { tipM.emissiveIntensity = k; },
    // lo: { fwd, aft, mac, mac0 } in parts of the mean wing chord, or null
    load(lo) { const on = !!lo; for (const m of [band, ...lim, line, post, ball]) m.visible = on; ball0.visible = on && lo.mac0 != null; if (!on) return; const xa = xOf(lo.fwd), xb = xOf(lo.aft), x = xOf(lo.mac); band.scale.x = Math.abs(xa - xb); band.position.set((xa + xb) / 2, .02, 0); lim[0].position.set(xa, .03, 0); lim[1].position.set(xb, .03, 0); line.position.set(x, .035, 0); line.material.color.set(lo.ok ? 0xffffff : 0xff5a62); ball.material.color.set(lo.ok ? 0xffd35a : 0xff5a62); post.position.set(x, HCG / 2, 0); post.scale.y = HCG; ball.position.set(x, HCG, 0); if (lo.mac0 != null) ball0.position.set(xOf(lo.mac0), HCG, 0); },
    step(a, t) {
      const key = a ? ['bolt', 'way', 'fire', 'puff', 'bird', 'sats', 'hitOn'].map(k => a[k] ? 1 : 0).join('') : ''; if (!key.includes('1') && !was.includes('1')) return; was = key;
      const b = a?.bolt || 0, pick = b > 0 ? Math.floor(t * 22) % 4 : -1; bolts.forEach((p, i) => p.forEach(m => { m.visible = pick === i; })); boltM.opacity = b; fl.forEach(m => { m.visible = b > 0; m.material.opacity = b * (.55 + .45 * Math.sin(t * 70)); });
      way.visible = !!a?.way; meshM.opacity = (a?.way || 0) * (.55 + .45 * Math.sin(t * 9) ** 2);
      const f = a?.fire || 0; fire.forEach((m, i) => { m.visible = f > 0; m.material.opacity = f * (.6 + .4 * Math.sin(t * (17 + i * 6) + i)); m.scale.setScalar((1.5 - i * .3) * (.85 + .2 * Math.sin(t * (11 + i * 5)))); });
      const p = a?.puff || 0; puff.forEach((m, i) => { m.visible = p > 0; m.material.opacity = .5 * p; m.scale.setScalar(1.4 + 1.6 * p + i * .4); });
      const u = a?.bird; bird.visible = wg.visible = u != null && u < 1; if (bird.visible) { bird.position.set(.42 + 14 * (1 - u), 1.5 + 1.2 * (1 - u), 4.2 - 1.5 * (1 - u)); wg.position.copy(bird.position); wg.rotation.x = Math.sin(t * 26) * .7; } hit.visible = u != null && u >= 1 && u < 1.6; if (hit.visible) { hit.material.opacity = 1 - (u - 1) / .6; hit.scale.setScalar(.6 + 3 * (u - 1)); }
      strike.step(a?.hitOn ? a.hit : null, a?.hitK ?? 1, a?.hitX ?? 3);
      const s = a?.sats || 0, bad = a?.satBad || 0; sats.forEach((l, i) => { l.visible = s > 0; const lost = bad > (i + .5) / 4; satM[i].color.set(lost ? 0xff4a55 : 0x7dffb0); satM[i].opacity = s * (lost ? .25 + .35 * (Math.sin(t * 16 + i) > 0 ? 1 : 0) : .85); }); jam.visible = bad > 0; jam.material.opacity = bad * (.4 + .3 * Math.sin(t * 8));
    }
  };
}
export const HANGAR = () => ({ span: X5.b * FT, len: LEN * FT, tall: TAIL.tip * FT }); void VERS; void XF;
