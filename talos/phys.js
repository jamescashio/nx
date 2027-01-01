// Talos physics. SI units inside, imperial first on the page. No stored answers: every number is worked out from these rules each time.
// sizing.js holds what takes a longer sum: blade losses, burning cells, landings. science/talos_sizing.py writes it, and checks this file against its own copy of these rules.
import { S } from './sizing.js';
export { S };
export const G0 = 9.80665, LB = .45359237, FT = .3048, KT = .514444, NM = 1852, HP = .745699872;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- the weight list from the brief, kg ----------
export const PARTS = [
  ['blades', 'Four rotor blades', 24.50, 'Two counter turning 31.5 ft (9.6 m) rotors, T1100G carbon over foam'],
  ['mast', 'Titanium mast and hubs', 21.00, 'Hollow tension post, ceramic bearings, eight blade pitch actuators'],
  ['drive', 'Two lift motors and inverters', 15.20, 'Stacked ring motors, one per rotor, through a single planetary gear'],
  ['tail', 'V tail', 2.40, 'Two slim fins on a short boom, each with a rudder that bends and a motor of its own'],
  ['spine', 'Spine, four legs, stub wings', 19.80, 'Tension column, faired struts, removable wing kit'],
  ['winch', 'Two winches and the load beam', 14.50, '6 mm Dyneema lines, four corner locks, turning spreader'],
  ['avio', 'Computers, lidar, power bus', 6.00, 'Three flight computers, sway sensor, 800 volt bars'],
  ['pack', 'Battery', 72.04, '800 volt silicon anode packs']
];
export const DRY = PARTS.slice(0, 7).reduce((a, p) => a + p[2], 0);
// The whole pack, case and cooling included, in watt hours a kilogram. The best fast cell on sale gives 400 at 10C, and a fifth of the weight for the case, cooling and wiring is an assumption. WHX is the cautious figure: NASA's X-57 made 225 Wh/kg cells into a 149 Wh/kg pack, 66 percent, and the same share of 400 is 265
export const WH = 320, WHX = 265;
export const MODES = {
  A: { n: 'Sprint', sub: 'all electric, the lightest', pack: 87, wh: WH, cargo0: 1000, body: .62, cRate: 8, sig: 1 },
  // The brief holds the Long pack at 250 kg, so the two saddle fairings, six hangers, cables and coolant lines (hw, an estimate) come out of the battery: 140.60 kg less 6.5 kg
  B: { n: 'Long pack', sub: 'all electric, nearly twice the battery', pack: 134.10, hw: 6.5, wh: WH, cargo0: 1000, body: .66, cRate: 8, sig: 1 },
  // Turbine, generator and tank weights: PBS TS100 at 61.3 kg and 160 kW all day, a 160 kW class generator, then mounts, filter, exhaust and firewall. tank: two 20 US gal (75 L) aluminium tanks at about 4 kg each, with straps, pump, lines and hangers. hw: the tray, door and cable of the battery in the nose floor. Both are estimates
  T: { n: 'Turbo generator', sub: 'battery, turbine and fuel', pack: 60, wh: WH, cargo0: 1000, body: .70, cRate: 8, sig: 1, gen: 150.4, genTO: 169.2, eng: 61.3, genKg: 22, inst: 9, tank: 11, hw: 2.5, fuel: 45, ff: e => e > .5 ? 20.7 + .40 * e / .94 : 0 }
};
// What round two adds. Kilograms are estimates except the Starlink Mini, 1.10 kg from its data sheet.
export const KIT = {
  halo: ['Halo radiator', 8.0, 'A radiator wheel under the rotors with two loops, one for the batteries and one for the motors, each with its own pump'],
  link: ['Starlink and backup radios', 1.8, 'A Starlink Mini on the crown, plus cellular and a direct radio on the nose deck'],
  sight: ['Sight cameras', .9, 'Eight small cameras that let a controller see straight through the aircraft'],
  // 1.6 kg for the wire and traffic sensors, then the gust laser: 4.1 for the laser, .9 for two vanes, 1.0 for wiring and .5 for two hook cameras. All estimates
  guard: ['Gust, wire and traffic sensors', 8.1, 'A laser that feels gusts ahead, with two small vanes on the nose and two cameras at the hook, 14 lb (6.5 kg) of it. Then two small lidars and a radar that look for wires, birds and other aircraft'],
  // Canopy and rocket from Magnum's soft pack list, rated for 300 and 450 kg: 6.8 and 9.95 kg, plus half a kilogram of mount and line, which is an estimate
  chute: ['Parachute in the crown', 7.3, 'One canopy for the empty aircraft, fired up and clear of both rotors. The Sprint carries a smaller one than the two heavier versions.']
};
// Mark II. Weights and drag savings are estimates. The pod only fits loads of pallet size.
export const UP = {
  mods: ['Six fast motors', 22.8, 'Six H3X 33 kW motors at 9 lb (4.1 kg) each, with their inverters, stand in a ring over two big gears. Each motor turns both gears at once: a toothed wheel for the lower rotor, and a ring with teeth inside for the upper one, which makes them turn opposite ways. The motors run at about 18,000 rpm in the hover while the rotors turn at 306. If one quits, its one way clutch lets go and the other five still hold the ton for as long as the battery lasts, in every version. This is what they weigh over the 33.5 lb (15.2 kg) the brief gave the drive: motors 24.6 kg, gears 11.0, clutches 1.2 and mounts 1.2. The last three are worked out, not weighed.'],
  hub: ['Hub caps', 1.4, 'A cap turns with each hub, domed on top and flat underneath. It hides the bolts, blade arms and pitch motors from the wind. The weight and the drag it saves are estimates.'],
  laser: ['Ground laser', 1.2, 'Two projectors under the body write words and shapes on the ground, so a crew can see where to stand and where the load goes. The weight is an estimate.'],
  pod: ['Cargo pod with steering fins', 15.45, 'A one piece shell that drops over a loaded tray like a lid, with smooth fairings between it and the belly. It cuts the drag. Four fins at the tail turn to stop it swinging and spinning.'],
  disc: ['Bigger rotors', 11, '35.4 ft (10.8 m) across, so it hovers on less power'],
  legs: ['Folding legs', 9.3, 'On the Long pack and the Turbo Generator. The Sprint has the same slim legs, but they stay down. Slim legs on a tilted hinge. A motor and worm gear at each shoulder swings them back 81°, until they lie flat along the body. The foot stays level all the way.'],
  swap: ['Battery swap', 2, 'Robots on the ground slide out both packs and fit fresh ones. One takes about 4 minutes, two should take about 2'],
  blade: ['Wider blades and tip weights', 4.63, 'Blades 6.5 in (16.5 cm) wide, with 1 lb (0.44 kg) in each tip. More lift in hand before the blades stall, and rotors that keep turning longer if power is lost.'],
  crew: ['Crew lights and charge port', .7, 'A light bar on the nose, red strips on the tail, and a plug on the left side. The weight is an estimate.'],
  wire: ['Full wiring and cooled computers', 4.1, 'About 135 ft (41 m) of power and data lines, slip rings for both rotors, and a cold plate under the three computers on the halo’s battery loop, with outside air as the backup.'],
  // Round three, December 31, 2026. The sums are in science/talos_sizing.py. The weights are estimates
  taper: ['Tapered blades', S.m.taper, `Each blade narrows from ${(S.blade.root / .0254).toFixed(1)} in (${(S.blade.root * 100).toFixed(0)} cm) at the root to ${(S.blade.tip / .0254).toFixed(1)} in (${(S.blade.tip * 100).toFixed(0)} cm) at the tip, with 12° of twist. The lift spreads more evenly along it, so hovering takes ${(S.blade.saves * 100).toFixed(1)}% less rotor power. The wider root makes the set heavier, which gives a little of that back.`],
  bus: ['Two power buses and a tie', S.m.bus, 'The supply is split in two halves that share nothing, with three lift motors on each. If one half dies, a fuse cuts it off and a switch joins all six motors to the half that is left.'],
  walls: ['Fire walls between the cells', S.walls.per * 72.04, `A sheet of ceramic wool ${(S.walls.mm / 25.4).toFixed(2)} in (${S.walls.mm} mm) thick stands between every two battery cells. If one cell burns, its neighbors stay under ${Math.round(S.walls.near * 1.8 + 32)}°F (${S.walls.near}°C), below the ${Math.round(S.walls.trig * 1.8 + 32)}°F (${S.walls.trig}°C) that would set them off, as long as the coolant runs.`],
  look: ['Long look lidar', S.m.look, `A stronger lidar in the chin turret. It is counted on to see a thin wire ${Math.round(S.look.see / .3048 / 10) * 10} ft (${S.look.see} m) ahead, twice as far as before. That figure is an assumption.`],
  strut: ['Crush struts in the legs', S.m.strut, `A core in each lower leg that crushes once in a hard landing, over ${(S.strut.stroke / .0254).toFixed(1)} in (${S.strut.stroke * 100} cm). It raises the hardest landing it can take from ${Math.round(S.strut.old / .3048)} to ${Math.round(S.strut.new / .3048)} ft a second (${S.strut.old.toFixed(1)} to ${S.strut.new.toFixed(1)} m/s).`],
  // Winch plates, rings, blocks and line guides 3.3 kg (aluminium, titanium bolts); the shell's own ribs, edges and rims 2.0 kg (carbon, 0.4 to 0.5 mm); leg flanges and end plates 2.5 kg; foot arms and ribs .5 kg
  fit: ['Mounts, ribs and small fittings', 8.3, 'The plates that hold both winches, 7.3 lb (3.3 kg). The ribs and rims inside the shell, 4.4 lb (2.0 kg). The flanges at the top of each leg, 5.5 lb (2.5 kg). The arms at each foot, 1.1 lb (0.5 kg). Worked out from the drawing, so these are estimates.']
};
// Round four, December 31, 2026: the Sprint's battery grows from 158.8 lb (72.04 kg) to 191.8 lb (87 kg). Half of it can then just hold a ton in the hover on a standard day at sea level, and the empty aircraft still weighs no more than the 661 lb (300 kg) its parachute is rated for. Both limits meet here, so it cannot grow further without a bigger canopy.
// The Long pack keeps the smaller body battery, so that its two halves stay close to equal.
export const BODYB = 72.04, packOf = c => MODES[c.mode].pack, bodyPack = c => c.mode === 'B' ? BODYB : MODES.A.pack;
// The wider blade set weighs a tenth more on the 35.4 ft (10.8 m) rotor, 2.87 kg, and the four tip weights 1.76 kg. 
export const BLADE = { wide: .165, tip: .44 };
// Three ways to load the pod. Every load stands on the same tray, which counts as part of the load, not of the aircraft. Weights are estimates.
export const TRAY = 20.4;
export const LOADING = {
  park: { n: 'Drop over', kg: 0, tray: 1, d: 'A forklift sets the load on a flat tray, from any side. Talos hovers above and lowers the pod over it like a lid. The four posts on the tray guide it down and four latches close. Nobody has to stand under the aircraft.' },
  hand: { n: 'By hand', kg: 0, tray: 1, d: 'The empty pod is light enough for two people to lift over the load before Talos arrives. Talos then only has to pick up the hook.' },
  swap: { n: 'Swap pods', kg: 1.5, spare: 1, tray: 1, d: 'Loaded pods wait on the ground, each on its own tray. Talos sets one down, steps over the next and locks on.' }
};
// the fire walls grow with the battery they stand in
export const upW = (c, k) => k === 'walls' ? S.walls.per * (c.pack ?? packOf(c)) : UP[k][1];
export const DISC = [9.6, 10.8], upAll = v => Object.fromEntries(Object.keys(UP).map(k => [k, v])), upOn = (c, k) => !!c.up?.[k] && !(k === 'legs' && c.mode === 'A'), podFits = c => !!CARGO[c.cargo]?.fits, podOn = c => upOn(c, 'pod') && podFits(c), upKg = c => Object.keys(UP).reduce((a, k) => a + (upOn(c, k) && (k !== 'pod' || podFits(c)) ? upW(c, k) : 0), 0) + (podOn(c) ? LOADING[c.way]?.kg || 0 : 0);
export const kitOn = (c, k) => !!c.kit?.[k], CHUTE = { A: 7.3, B: 10.45, T: 10.45 }, kitW = (c, k) => k === 'chute' ? CHUTE[c.mode] : KIT[k][1], kitKg = c => Object.keys(KIT).reduce((a, k) => a + (kitOn(c, k) ? kitW(c, k) : 0), 0), kitAll = v => Object.fromEntries(Object.keys(KIT).map(k => [k, v]));
export const CARGO = {
  pallet: { n: 'Pallet', full: 'One ton pallet', kg: 1000, cda: 1.15, dim: [2.4, 1.15, 1.8], iz: 750, plan: 4.3, fits: 1, d: 'Dense crates under a net. The load the one ton claim is checked with.' },
  truss: { n: 'Bridge span', full: 'Pier 07 bridge span', kg: 735, cda: 2.65, dim: [14.8, 1.35, 1.7], iz: 13600, plan: 7, extra: 25, d: 'A 48.6 ft (14.8 m) truss, longer than the rotors are wide. It needs the turning spreader to line up with its bearings.' },
  lab: { n: 'Field lab', full: 'Expeditionary field lab', kg: 735, cda: 2.90, cdaNose: 1.85, dim: [12.4, 1.5, 1.7], iz: 9700, plan: 12, d: 'A 40.7 ft (12.4 m) ribbed shelter. A folding nose smooths the air ahead of it.' },
  plates: { n: 'Gym plates', full: 'Iron plates, DARPA style', kg: 1000, cda: .75, dim: [1.5, .95, 1.5], iz: 420, plan: 2.2, fits: 1, d: 'Olympic barbell plates, the same thing DARPA hands its teams. 48 plates of 45 lb on a 45 lb tray.' },
  // Pod loads. Drag areas follow the pallet: 0.55 times the face that meets the wind. Weights and drag are estimates.
  relief: { n: 'Relief', full: 'Relief supplies', kg: 800, cda: 1.15, dim: [2.4, 1.15, 1.8], iz: 600, plan: 4.3, fits: 1, d: 'Water cans, ration boxes and tarps strapped to a pallet, for a town that is cut off.' },
  cold: { n: 'Cold chain', full: 'Cold chain boxes', kg: 400, cda: .77, dim: [2.0, 1.0, 1.4], iz: 200, plan: 2.8, fits: 1, draw: 300, d: 'Insulated medical boxes held at 36 to 46 °F (2 to 8 °C). The cooler takes about 300 watts from the aircraft.' },
  water: { n: 'Water', full: 'Water bladder', kg: 1000, cda: .58, dim: [2.1, .7, 1.5], iz: 555, plan: 3.2, fits: 1, d: 'A baffled bladder in a cradle. 258 gal (975 L) of water plus 55 lb (25 kg) of bladder and cradle makes the ton.' },
  power: { n: 'Power', full: 'Field power pack', kg: 700, cda: .66, dim: [1.8, 1.0, 1.2], iz: 275, plan: 2.2, fits: 1, d: 'A battery bank with an inverter, about 105 kWh at 150 Wh/kg (an estimate). Set it down and a work site plugs in.' }
};
export const BLD = { D: 9.6, n: 4, chord: .15, cd0: .0085, kap: 1.15, cts: .095, ctsMax: .12, tipLo: 105 };
export const WING = { span: 4.2, S: 1.89, kg: 4.8, cd0: .022, e: .8 };
// From battery to rotor. The brief's figure is .863. The best published motor with its inverter and a gear down to 3,000 rpm peaks at 94.6% (H3X HPDM-180R). Two points off for running below its best, one and a half for the last gear, one for the cables: .90
// peak, cont: the brief's pair. peak6, cont6: six H3X HPDM-30 motors, 33 kW and 15.8 N m each all day from the maker's page. A tenth more for a few minutes is an assumption. 60 turns of the motor for one of the rotor
export const DRIVE = { eta: .863, eta6: .90, peak: 220e3, cont: 170e3, peak6: 217.8e3, cont6: 198e3, Nm: 15.8, hotel: 900, n: 6, big: 10, red: 6 }, peakOf = c => upOn(c, 'mods') ? DRIVE.peak6 : DRIVE.peak, contOf = c => upOn(c, 'mods') ? DRIVE.cont6 : DRIVE.cont, etaOf = c => upOn(c, 'mods') ? DRIVE.eta6 : DRIVE.eta, motorRpm = rpm => rpm * DRIVE.big * DRIVE.red;
export const LEG = 17220, RESERVE = .15, ACCEL = { climb: 2.6 };

export const air = (h = 0, dT = 0) => { const T0 = 288.15 - .0065 * h, p = 101325 * (T0 / 288.15) ** 5.25588, T = T0 + dT; return { rho: p / (287.053 * T), T: T - 273.15, a: Math.sqrt(1.4 * 287.053 * T) }; };
// everything that can be changed on the page lives in one plain object
export const base = (mode = 'A') => ({ mode, cargo: 'pallet', kg: MODES[mode].cargo0, D: 9.6, tip: 185, chord: .15, wing: true, push: 0, owl: true, nose: true, idx: false, alt: 0, oat: 15, wh: WH, addDrive: 0, addRotor: 0, addOther: 0, cable: .5, way: 'park', kt: 58, ktBack: 60, fuel: MODES[mode].fuel ?? 45, kit: kitAll(false), up: upAll(false) });
export function aircraft(c) {
  const M = MODES[c.mode];
  const dry = DRY + (c.addDrive || 0) + (c.addRotor || 0) + (c.addOther || 0) - (c.wing ? 0 : WING.kg) + kitKg(c) + upKg(c) + (M.eng ? M.eng + M.genKg + M.inst + M.tank : 0) + (M.hw || 0), pack = c.pack ?? packOf(c), fuel = M.eng ? c.fuel ?? M.fuel : 0, kwh = pack * c.wh / 1000; return { kg: dry + pack + fuel, dry, pack, fuel, kwh, use: kwh * (1 - RESERVE), cMax: kwh * 1e3 * M.cRate, cBurst: kwh * 1e3 * 11 };
}
// Balance. Where each weight sits, in metres ahead of the mast line (behind it is negative), read off the drawn model. The rotors, mast, lift motors, winches, halo, parachute, the pod and the load on the hook all sit on the mast line.
// The body battery sits 4.3 in (11 cm) ahead of the mast line, between the front and rear leg roots, to balance the tail. The Turbo generator keeps its battery flat in the nose floor, so that it balances the turbine and generator behind the mast.
export const GLZ = { kg: 6.5, x: 1.29 }; // the laser and vanes sit in the nose, the two cameras at the hook
export const STA = { tail: -3.55, frame: -.15, avio: 1.37, eyes: .38, legs: .10, link: .37, pack: .13, nosePack: 1.03, saddle: .13, tanks: .01, gen: -.63, eng: -1.15, inst: -1.2 };
// How far the balance point may sit from the mast line: 3 percent of the rotor radius. This limit is an assumption for the study, not a tested figure.
export const CGLIM = .03;
export function balance(c) {
  const M = MODES[c.mode], a = aircraft(c), W = Object.fromEntries(PARTS.map(p => [p[0], p[2]])), px = M.eng ? STA.nosePack : STA.pack;
  let m = W.tail * STA.tail + (W.spine - (c.wing ? 0 : WING.kg)) * STA.frame + W.avio * STA.avio + ((kitOn(c, 'sight') ? KIT.sight[1] : 0) + (kitOn(c, 'guard') ? KIT.guard[1] - GLZ.kg : 0)) * STA.eyes + (kitOn(c, 'guard') ? GLZ.kg * GLZ.x : 0) + (kitOn(c, 'link') ? 1.1 * STA.link : 0) + (upOn(c, 'legs') ? UP.legs[1] * STA.legs : 0) + (upOn(c, 'swap') ? UP.swap[1] * px : 0) + (upOn(c, 'crew') ? UP.crew[1] * STA.frame : 0) + (upOn(c, 'fit') ? UP.fit[1] * STA.frame : 0) + (upOn(c, 'wire') ? UP.wire[1] * .55 : 0) + (upOn(c, 'bus') ? upW(c, 'bus') * px : 0) + (upOn(c, 'walls') ? upW(c, 'walls') * px : 0) + (upOn(c, 'look') ? upW(c, 'look') * GLZ.x : 0) + (upOn(c, 'strut') ? upW(c, 'strut') * STA.legs : 0);
  if (M.eng) m += (a.pack + M.hw) * px + M.eng * STA.eng + M.genKg * STA.gen + M.inst * STA.inst + (M.tank + a.fuel) * STA.tanks;
  else m += Math.min(a.pack, bodyPack(c)) * STA.pack + (Math.max(0, a.pack - bodyPack(c)) + (M.hw || 0)) * STA.saddle;
  const x = m / a.kg, lim = CGLIM * (c.D || DISC[0]) / 2; return { x, lim, ok: Math.abs(x) <= lim, m, kg: a.kg, xLoad: m / (a.kg + (c.kg || 0)) };
}
export const rig = c => c.cargo === 'truss' || c.idx ? 25 : 0;
export const cargoArea = c => { const k = CARGO[c.cargo]; return podOn(c) ? .453 : c.cargo === 'lab' && c.nose ? k.cdaNose : k.cda; };
export const chordA = c => upOn(c, 'blade') ? BLADE.wide : c.chord, chordOf = c => chordA(c);
// Blade cone angle and spin energy. A uniform blade whose set weight is the brief's, grown with rotor size and blade width, with lift centred at 72% of the radius.
export const bladeKg = c => PARTS[0][2] * (c.D / 9.6) ** 1.34 * chordA(c) / .15 / 4, bladeI = c => (bladeKg(c) / 3 + (upOn(c, 'blade') ? BLADE.tip : 0)) * (c.D / 2) ** 2;
// Talos has no rear fan. An earlier version did, but once the pod had cut the drag, the rotors could pull the load along with a few degrees of tilt, on less power and with less weight.

// Hub caps take .045 m2 (0.5 sq ft) off the drag, 8% of the body's. NASA's tunnel tests of a hub cap and a shaped pylon together cut a model helicopter's drag by up to 20.8% (TM 4540), so this is on the careful side.
// One flight condition. V in m/s, load true or false, climb in m/s.
export function power(c, { V = 0, load = true, climb = 0, guard = false } = {}) {
  const A = Math.PI * c.D * c.D / 4, at = air(c.alt, c.oat - (15 - .0065 * c.alt)), rho = at.rho, ac = aircraft(c), kg = ac.kg + (load ? c.kg + rig(c) : 0), W = kg * G0, q = .5 * rho * V * V, sig = BLD.n * chordOf(c) / (Math.PI * c.D / 2), tp = upOn(c, 'taper'), kap = tp ? S.blade.kap : BLD.kap, cd0 = (tp ? S.blade.cd0 : BLD.cd0) * (c.owl ? 1.018 : 1);
  const push = guard ? 0 : 0; void push; // the rotors do all the pulling
  // stub wings carry up to 14% at 62 kt and 22% at 95 kt, as long as they do not stall
  let Lw = 0, Dw = 0; if (c.wing && V > 4) { const kt = V / KT, want = W * clamp(.14 + .08 * (kt - 62) / 33, .05, .22), cl = Math.min(1.4, want / (q * WING.S)), ar = WING.span ** 2 / WING.S; Lw = cl * q * WING.S; Dw = (WING.cd0 + cl * cl / (Math.PI * WING.e * ar)) * q * WING.S; }
  const body = MODES[c.mode].body - .03 - (upOn(c, 'legs') ? .08 : c.up?.legs ? .04 : 0) - (upOn(c, 'hub') ? .045 : 0) + (kitOn(c, 'halo') ? .04 : 0) + (kitOn(c, 'link') || kitOn(c, 'chute') ? .02 : 0), sling = load ? .11 : podOn(c) ? .08 : .02, cda = body + sling + (load ? cargoArea(c) * (c.kg > 0 ? 1 : 0) : 0), drag = q * cda + Dw, res = drag;
  const alpha = Math.atan2(res, Math.max(1, W - Lw));
  let T = Math.hypot(W - Lw, res), vi = 0, vh = 0;
  // rotor wash pressing down on a load tucked close under the rotors. A long line moves it out of the fastest air.
  const close = load && c.kg > 0 ? 1 - .6 * clamp((c.cable - .5) / 17.5) : 0, slow = 1 - sstep(6, 18, V);
  // The wash also presses on Talos itself: the back of the body, the stub wings and the legs. The page left this out until December 31, 2026. It costs about 1% more power in the hover
  const own = S.wash.cda - (c.wing ? 0 : S.wash.wing * .9 * (1.2 / 1.45) ** 2);
  let dl = 0; for (let k = 0; k < 3; k++) { vh = Math.sqrt((T + dl) / (2 * rho * A)); vi = vi || vh; for (let i = 0; i < 12; i++) { const a = V * Math.cos(alpha), b = V * Math.sin(alpha) + vi; vi = .5 * vi + .5 * vh * vh / Math.max(.01, Math.hypot(a, b)); } dl = slow * .5 * rho * (1.45 * vi) ** 2 * (close * 1.1 * CARGO[c.cargo].plan * .42 + own); }
  T += dl;
  // electric motors can turn slower when there is less to lift, which keeps the blades at their best angle
  const need = Math.sqrt(T / (rho * A * sig * BLD.cts)), tip = clamp(need, BLD.tipLo, c.tip), mu = V / tip, cts = T / (rho * A * tip * tip * sig);
  const ind = kap * T * vi, prof = rho * A * tip ** 3 * sig * cd0 / 8 * (1 + 4.65 * mu * mu), par = res * V, up = W * climb, pus = 0, rotor = ind + prof + par + up, shaft = rotor + pus, hotel = DRIVE.hotel + (kitOn(c, 'halo') ? 250 : 0) + (kitOn(c, 'link') ? 60 : 0) + (kitOn(c, 'sight') ? 90 : 0) + (kitOn(c, 'guard') ? 60 : 0) + (load && c.kg > 0 ? CARGO[c.cargo].draw || 0 : 0), elec = shaft / etaOf(c) + hotel;
  const rpm = tip / (c.D / 2) * 60 / (2 * Math.PI), crate = elec / (ac.kwh * 1e3);
  return { kg, W, ac, rho, at, A, sig, Lw, Dw, drag, cda, res, alpha, T, dl, vh, vi, tip, mu, cts, ind, prof, par, up, pus, rotor, shaft, elec, hotel, V, rpm, crate, fm: T * vh / (ind + prof), DL: kg / A, torque: (ind + prof + par + up) / 2 / (tip / (c.D / 2)), Tpush: 0, cone: T / 4 * .72 * (c.D / 2) / (bladeI(c) * (tip / (c.D / 2)) ** 2),
    lim: { blades: cts > BLD.ctsMax, motors: rotor > peakOf(c), warm: rotor > contOf(c), pack: elec > ac.cMax + (MODES[c.mode].genTO || 0) * 1e3 } };
}
export const ratio = c => c.kg / aircraft(c).kg;

// The round trip: Pier 07 to Tiger Point East Link and back, second by second in real time.
export function mission(c, o = {}) {
  const vO = outKt(c) * KT, vB = c.ktBack * KT, rows = [], ac = aircraft(c), Md = MODES[c.mode], hy = !!Md.gen, full = hy && Md.buf ? Md.buf : ac.kwh; let t = 0, e = 0, x = 0, temp = o.t0 ?? 25, fuel = 0, buf = Md.buf ? Md.buf * Md.soc0 : ac.kwh, peak = 0, gk = 0; const start = buf, marks = [];
  const mCell = Math.max(20, (ac.pack || 350) * .78), run = (ph, dur, f, dx = 0) => { marks.push({ ph, t, e }); const n = Math.max(1, Math.round(dur / 2)), dt = dur / n; for (let i = 0; i < n; i++) { const p = f((i + .5) / n), kw = p.elec / 1e3; peak = Math.max(peak, kw); e += kw * dt / 3600; let pk = kw; gk = 0; if (hy) { const room = Math.min(35, (full * .97 - buf) * 60), off = c.mode === 'T' && ph >= 4 && buf > full * .4, g = off ? 0 : Math.min(Md.gen, kw + Math.max(0, room)); // empty and light, it flies home quietly on the battery
        fuel += Md.ff(g) * dt / 3600; pk = kw - g; gk = g; } buf -= (pk < 0 ? pk * .95 : pk) * dt / 3600; { const cr = Math.abs(pk) / ac.kwh, G = kitOn(c, 'halo') && p.vi ? cooling(c, p, pk).G2 : 260 * (ac.pack / 72), Ta = o.Ta ?? 18; temp += (Math.abs(pk) * 1e3 * .0135 * cr - (temp - Ta) * G) * dt / (mCell * 1000); } t += dt; x += dx * dt / dur; rows.push({ t, kw, gen: gk, fuel, e, buf, soc: buf / full, temp, ph, x }); } };
  // Each flight condition is worked out once, the way it is really flown (see flown below)
  const seen = new Map(), P = o2 => { const k = JSON.stringify(o2); let p = seen.get(k); if (!p) seen.set(k, p = flown(c, o2)); return p; };
  run(0, 8, () => ({ elec: P({ guard: true }).elec * .55 }));
  run(1, 22, () => P({ climb: 50 / 22 * .95, guard: true }));
  run(2, 12, u => P({ V: vO * u })); run(2, LEG / vO, () => P({ V: vO }), LEG); run(2, 14, u => P({ V: vO * (1 - u) }));
  run(3, 45, () => P({ guard: true }));
  run(4, 16, () => P({ load: false, climb: 1.5, guard: true }));
  run(5, 8, u => P({ V: vB * u, load: false })); run(5, LEG / vB, () => P({ V: vB, load: false }), LEG); run(5, 10, u => P({ V: vB * (1 - u), load: false })); run(5, 20, () => P({ load: false }));
  const use = Md.buf ? start - Md.buf * RESERVE : ac.use, fuelUse = hy ? ac.fuel * (1 - RESERVE) : 0, low = Math.min(...rows.map(r => r.buf));
  return { kt: outKt(c), held: outKt(c) < c.kt, rows, marks, t, e, left: buf, start, soc: buf / full, ok: start - low <= use + 1e-9 && fuel <= fuelUse + 1e-9, used: start - buf, use, peak, fuel, fuelUse, temp: Math.max(...rows.map(r => r.temp)) };
}
// ---------- cooling ----------
// Two rings side by side. The wide outer one cools batteries and computers, which have to stay cool. The narrow inner one cools motors, inverters and generator, which can run hot.
export const HALO = { A1: .42, A2: .48, lim1: 80, lim2: 45, packLim: 60 };
export function cooling(c, s, pk = null) {
  const M = MODES[c.mode], kw = s.elec / 1e3, g = M.gen ? Math.min(M.gen, kw) : 0, batt = pk === null ? kw - g : pk, ac = s.ac, Ta = s.at.T;
  const on = kitOn(c, 'halo'), q1 = s.elec - s.shaft - s.hotel + g * 1e3 * .06, q2 = Math.abs(batt) * 1e3 * .0135 * Math.abs(batt) / Math.max(1, ac.kwh) + 700;
  // near the hub the wash is weaker than average, and the fins take a share of it. From 10 to 50 knots the slats lie down until the wheel's top is nearly closed: that halves the wash that gets in and leaves a slot worth 5% of the flight speed. Cruise needs no more than that, and closed air makes no drag.
  const shut = sstep(10, 50, s.V / KT), v = .62 * s.vi * .7 * (1 - .5 * shut) + .05 * s.V * shut, cf = s.rho * 1005 * v, e1 = 1 - Math.exp(-1.35 * Math.sqrt(4 / Math.max(.5, v))), G1 = cf * HALO.A1 * e1, G2 = cf * HALO.A2 * e1;
  const P1 = M.eng ? 330 : 190, P2 = 260 * ((ac.pack || 350) / 72);
  return { on, q1, q2, q: q1 + q2, v, G1: on ? G1 : P1, G2: on ? G2 : P2, t1: Ta + q1 / (on ? G1 : P1), t2: Ta + q2 / (on ? G2 : P2), Ta, batt, g };
}
// minutes until something is too hot while hovering, from a start at the temperature of the day
export function heatTime(c, o = {}) { const s = power(c, { guard: true, ...o }), k = cooling(c, s), m1 = (MODES[c.mode].eng ? 49e3 : 34e3) * .9, m2 = Math.max(20, (s.ac.pack || 350) * .78) * 1000, f = (q, G, m, lim) => { const te = k.Ta + q / G; if (te <= lim) return Infinity; return -m / G * Math.log(1 - (lim - k.Ta) / (te - k.Ta)) / 60; }; return { motors: f(k.q1, k.G1, m1, 120), pack: f(k.q2, k.G2, m2, HALO.packLim) }; }

// How a condition is really flown. With no rear fan there is only one way: the rotors tip forward and pull.
export const flown = (c, o = {}) => power(c, o);
// seconds for the rotors to slow to 80% speed after all power is lost in a hover with the load on: 36% of their spin energy over the power the rotors were taking
export function spin(c) { const h = power(c, { guard: true }), Om = h.tip / (c.D / 2), KE = 2 * bladeI(c) * Om * Om; return { cone: h.cone * 180 / Math.PI, t80: .36 * KE / h.rotor, KE, g: BLD.ctsMax * h.rho * h.A * h.sig * c.tip ** 2 / h.T }; }
// the loaded speed that uses the least energy per mile
export function bestSpeed(c, load = true) { let b = 1e9, k = 50; for (let kt = 25; kt <= 100; kt += .5) { const p = power(c, { V: kt * KT, load }), q = p.elec / kt; if (q < b) { b = q; k = kt; } } return k; }
// ---------- speed, range and time for any load ----------
export function topSpeed(c, load = true, dash = false) { const M = MODES[c.mode], ok = kt => { const p = power(c, { V: kt * KT, load }), lim = dash ? p.ac.cMax + (M.genTO || 0) * 1e3 : M.gen ? M.gen * 1e3 : p.ac.cMax; return p.elec <= lim && p.rotor <= (dash ? peakOf(c) : contOf(c)) && p.cts <= BLD.ctsMax * (1 - .55 * p.mu) && p.alpha < 15 / 57.3; }; let best = 0; for (let kt = 20; kt <= 140; kt += 5) if (ok(kt)) best = kt; if (!best) return 0; for (let d = 4; d > .2; d /= 2) if (ok(best + d)) best += d; return Math.min(130, best); }
// ---------- lidar speed pick ----------
// Lidar reads the shape of the load and the corner locks read its weight. Drag on the load is held to the share of its weight that would trail a line back by TRAIL degrees.
// Locked to the frame, the same share is the sideways pull on the locks. The limit is an assumption.
export const TRAIL = 10, hung = c => c.kg + rig(c) + (podOn(c) ? UP.pod[1] : 0);
export const dragKt = c => !(c.kg > 0) ? 999 : Math.sqrt(2 * hung(c) * G0 * Math.tan(TRAIL * Math.PI / 180) / (air(c.alt, c.oat - (15 - .0065 * c.alt)).rho * cargoArea(c) * 1.25)) / KT;
export const hookKt = (c, sling = COST0.sling) => !(c.kg > 0) ? 999 : Math.min(podOn(c) ? 999 : sling, dragKt(c));
export const outKt = c => Math.min(c.kt, hookKt(c));
export function speedPick(c, sling = COST0.sling) { const top = topSpeed(c, c.kg > 0), drag = dragKt(c), cap = hookKt(c, sling) < drag ? sling : 999, kt = Math.min(top, cap, drag); return { kt, top, cap, drag, why: kt === top ? 'power' : kt === drag ? 'drag' : 'cap' }; }
// can it do this list of [condition, seconds] and still land with its reserve?
function can(c, plan) { const M = MODES[c.mode], ac = aircraft(c), use = M.buf ? M.buf * (M.soc0 - RESERVE) : ac.use; let b = 0, f = 0; const seg = []; for (const [s, t] of plan) { const kw = s.elec / 1e3; if (M.gen) { const g = Math.min(M.gen, kw), q = M.ff(g) * t / 3600; f += q; b += (kw - g) * t / 3600; if (kw * 1e3 <= ac.cMax && t > 0) seg.push([q, g * t / 3600]); } else b += kw * t / 3600; } if (b > use) return false; if (!M.gen) return true;
  // spare battery replaces fuel where the turbine is least efficient, which is the light trip home
  let short = f - ac.fuel * (1 - RESERVE), spare = use - b; for (const [q, e] of seg.sort((x, y) => y[0] / y[1] - x[0] / x[1])) { if (short <= 0) break; const k = Math.min(1, spare / e); short -= q * k; spare -= e * k; } return short <= 1e-6; }
const most = (f, hi) => { let lo = 0; if (!f(0)) return 0; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; f(m) ? lo = m : hi = m; } return lo; };
export function reach(c) {
  const L = c.kg > 0, hov = power(c, { guard: true }), hovE = power(c, { load: false }), over = hov.lim.blades || hov.lim.motors || hov.lim.pack; if (over) return { over };
  const hk = L ? hookKt(c) : 999, tp = topSpeed(c, L), kb = Math.min(bestSpeed(c, L), hk), ke = bestSpeed(c, false), out = power(c, { V: kb * KT, load: L }), back = flown(c, { V: ke * KT, load: false }), up = [[power(c, { climb: 2.2, guard: true }), 22], [hov, 45]];
  const one = most(d => can(c, [...up, [out, d / (kb * KT)]]), 1.2e6), rad = most(d => can(c, [...up, [hovE, 36], [out, d / (kb * KT)], [back, d / (ke * KT)]]), 1.2e6); let lo = 1e9, kl = 40; for (let k = 15; k <= 80; k += 2.5) { const p = power(c, { V: k * KT, load: L }); if (p.elec < lo) { lo = p.elec; kl = k; } } const loit = power(c, { V: kl * KT, load: L });
  const hv = most(t => can(c, [[hov, t]]), 1e5), ht = heatTime(c), heat = Math.min(ht.pack, ht.motors) * 60;
  return { kb, ke, one, rad, hover: Math.min(hv, heat), hoverE: hv, heat, air: most(t => can(c, [...up, [loit, t]]), 3e5), kl, top: Math.min(tp, hk), dash: Math.min(Math.max(tp, topSpeed(c, L, true)), hk), why: hk < tp ? (hk === dragKt(c) ? 'drag' : 'cap') : 'power', tOne: one / (kb * KT), hov, out };
}
export function radius(c) { const r = reach(c); return r.over ? NaN : r.rad; }
// heaviest load it can hover with, and heaviest it can take on the round trip
export function maxHover(c) { let lo = 0, hi = 4000; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2, p = power({ ...c, kg: m }, { guard: true }), L = p.lim; L.blades || L.motors || L.pack ? hi = m : lo = m; } return lo; }
export function maxTrip(c) { let lo = 0, hi = 3000; if (!mission({ ...c, kg: 0 }).ok) return 0; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; mission({ ...c, kg: m }).ok ? lo = m : hi = m; } return Math.min(lo, maxHover(c)); }
// everything dead: let go of the load and spin down like a maple seed
export function autorotate(c, load) { const ac = aircraft(c), W = (ac.kg + (load ? c.kg + rig(c) : 0)) * G0, r = air(c.alt, c.oat - (15 - .0065 * c.alt)).rho, vh = Math.sqrt(W / (2 * r * Math.PI * c.D * c.D / 4)); return 1.85 * vh; }

// ---------- swinging load: the aircraft and the cargo pull on each other ----------
// One axis: x is the aircraft, q the line angle. The load is several times heavier than the aircraft, so it leads.
export class Sway {
  constructor() { this.a = { x: 0, v: 0, q: 0, w: 0 }; this.b = { x: 0, v: 0, q: 0, w: 0 }; this.Tn = 0; this.TL = 0; this.TR = 0; this.gust = 0; this.hist = []; }
  kick(ms = 12) { this.gust = ms; this.g0 = ms; }
  step(dt, c, o) {
    const ac = aircraft(c), ma = ac.kg, mc = Math.max(1, c.kg + rig(c)), L = Math.max(.9, o.L), rho = air(c.alt, 0).rho, cd = cargoArea(c) * 1.25, n = Math.max(1, Math.ceil(dt / .004)), h = dt / n, Tmax = (ma + mc) * G0;
    for (let i = 0; i < n; i++) {
      this.gust *= Math.exp(-h / .9);
      for (const [s, wind] of [[this.a, o.head || 0], [this.b, (o.cross || 0) + this.gust]]) {
        const vc = s.v + L * s.w * Math.cos(s.q), rel = wind - vc, Fc = .5 * rho * cd * rel * Math.abs(rel), Fa = .5 * rho * 1.1 * (wind - s.v) * Math.abs(wind - s.v);
        // Lidar off: hold the aircraft still, so the load swings like a clock weight. Lidar on: slide the aircraft with the swing to soak it up.
        const S = Math.sin(s.q), C = Math.cos(s.q), M = ma + mc * S * S, pull = mc * S * (L * s.w * s.w + G0 * C) + Fc * (1 - C * C), om = Math.sqrt(G0 / L);
        const want = (o.damp ? 1.25 * om * L * s.w - .05 * s.x - .30 * s.v : -1.4 * s.x - 2.4 * s.v) + (o.acc || 0), F = clamp(M * want - pull, -.24 * Tmax, .24 * Tmax) + Fa, xdd = (F + pull) / M, wdd = (-xdd * C - G0 * S) / L + Fc * C / (mc * L) - .012 * s.w;
        s.w += wdd * h; s.v += xdd * h; s.q = clamp(s.q + s.w * h, -1.2, 1.2); s.x += s.v * h;
      }
    }
    const q2 = Math.hypot(this.a.q, this.b.q), w2 = Math.hypot(this.a.w, this.b.w); this.ang = q2; this.Tn = mc * (G0 * Math.cos(q2) + L * w2 * w2); const k = clamp(this.b.q * 1.1 + this.b.w * .25, -.95, .95); this.TL = this.Tn / 2 * (1 - k) * (o.bias ? 1 - o.bias : 1); this.TR = this.Tn - this.TL;
  }
  reset() { this.a = { x: 0, v: 0, q: 0, w: 0 }; this.b = { x: 0, v: 0, q: 0, w: 0 }; this.gust = 0; }
}
export const period = (c, L) => { const ma = aircraft(c).kg, mc = Math.max(1, c.kg); return { fixed: 2 * Math.PI * Math.sqrt(L / G0), free: 2 * Math.PI * Math.sqrt(L / (G0 * (1 + mc / ma))) }; };
export const LINE = { mbl: 38e3 };

// What NASA's helicopter sizing code expects blades and hubs of this size to weigh, from 37 real helicopters (AFDD82 equations, in lb and ft)
export function trend(c, nu = 1.03) { const r = c.D / 2 / FT, ch = chordA(c) / FT, vt = c.tip / FT, b = .02606 * 2 * 2 ** .6592 * r ** 1.3371 * ch ** .9959 * vt ** .6682 * nu ** 2.5279, h = .003722 * 2 * 2 ** .2807 * r ** 1.5377 * vt ** .4290 * nu ** 2.1414 * (b / 2) ** .5505; return { blades: b * LB, hubs: h * LB, kg: (b + h) * LB }; }
// battery weight that just finishes the round trip with this load
export function packFor(c) { let lo = 20, hi = 600; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, q = { ...c, pack: m }; mission(q).ok && !power(q, { guard: true }).lim.motors ? hi = m : lo = m; } return hi > 598 ? NaN : hi; }
// minutes the battery alone can hold this load in a hover, and whether it can give the power at all
export function battHover(c) { const s = power(c, { guard: true }), ac = s.ac; return { can: s.elec <= ac.cBurst, min: ac.use / (s.elec / 1e3) * 60, kw: s.elec / 1e3, max: ac.cBurst / 1e3 }; }
// helicopters that lift about the same, from their makers' own pages
export const HELI = {
  // empty weight: Airbus gives 2,250 kg at most on board and 974 kg of useful load, so 1,276 kg empty. The MD 530F line is worked out the same way.
  h125: { n: 'Airbus H125', hook: 1400, empty: 1276, gross: 2800, D: 10.69, len: 12.94, body: 10.93, h: 3.14, hp: 952, blades: 3, seats: 'Pilot and up to 6', gph: 47.6, kt: 136, note: 'The smallest common helicopter whose hook is rated for a full metric ton.' },
  md530: { n: 'MD 530F', hook: 907, empty: 782, gross: 1701, D: 8.38, len: 9.8, body: 7.28, h: 2.64, hp: 650, blades: 5, seats: 'Pilot and up to 4', gph: 35, kt: 113, note: 'The closest in size. Its hook stops at 2,000 lb (907 kg), about 205 lb (93 kg) short of the ton.' }
};
// Lift motors quit while they hold the load. Two motors: that rotor stops, the twist is no longer balanced, and the load has to go. Six motors on tied gears: the rest carry on.
export function motorOut(c, dead = 1) { const s = power(c, { guard: true }), six = upOn(c, 'mods'), n = DRIVE.n - dead, k = n / DRIVE.n, q = 2 * s.torque / (n * DRIVE.big * DRIVE.red), P1 = contOf(c) * k, P2 = peakOf(c) * k; return { six, need: s.rotor / 1e3, have: six ? P2 / 1e3 : 0, long: six ? P1 / 1e3 : 0, all: six && s.rotor <= P1 && q <= DRIVE.Nm, keep: six && s.rotor <= P2 && q <= DRIVE.Nm * 1.1, Nm: q }; }
export const BRIEF = { hover: 135.7, hoverB: 147.6, v62: 87.3, v47: 73.9, back: 49.5, trip: 21.70, fm: .80, r70cruise: 397.44, r70peak: 906 };

// ---------- what it costs to move a ton ----------
// Helicopters: published or estimated hourly figures with the fuel taken out, so today's fuel price can be put back in.
// H125 and Bell 407: flycraft.com class estimates, $1,118 and $1,080 an hour with $383 and $345 of fuel in them. MD 530F: the maker's 2019 sheet, $364.87 an hour before fuel and oil, raised 30% for inflation. K-MAX: a reported $1,200 an hour in 2014, raised 40%, less 85 gallons at today's price.
export const COST = { h125: { n: 'Airbus H125', gph: 47.6, up: 735, load: 1400, vne: 100, back: 136, tank: 143 }, b407: { n: 'Bell 407GXi', gph: 45, up: 735, load: 1406, vne: 100, back: 133, tank: 127.8 }, kmax: { n: 'Kaman K-MAX', gph: 85, up: 969, load: 2721.6, vne: 80, back: 100, tank: 228.5 }, md530: { n: 'MD 530F', gph: 35, up: 474, load: 907, vne: 100, back: 113, tank: 64 } };
// pilot: the H125 figure of $295,831 has its pilot at $123,220 plus 43% for benefits, $176,081. The controller is costed the same way.
// otherC: the H125's own lines for training $9,000, hangar $18,900, management $21,000, data and office $8,500, and liability cover $3,400. Its $58,950 of hull insurance is left out, because Talos has no price yet.
export const COST0 = { hours: 500, jet: 7.77, elec: .1341, cycles: 500, per: 1, pack: 700, crewFix: 295831, pilot: 176081, otherC: 60800, sling: 80, care: 210, d: 10 * 1609.344 };
export const upkeep = (c, o = COST0) => o.care + (c.mode === 'T' ? 120 : 0) + ['mods', 'pod', 'disc', 'legs', 'hub', 'laser'].filter(k => upOn(c, k)).length * 5;
export const GROUND = { swap: 4, charge: 30, fuel: 5, heli: 3 }; // minutes between trips
const tally = (c, plan) => { const M = MODES[c.mode], ac = aircraft(c); let b = 0, f = 0; for (const [s, t] of plan) { const kw = s.elec / 1e3, g = M.gen ? Math.min(M.gen, kw) : 0; if (M.gen) f += M.ff(g) * t / 3600; b += (kw - g) * t / 3600; } if (M.gen) { const cap = ac.fuel * (1 - RESERVE); if (f > cap) { b += (f - cap) / .4255; f = cap; } } return { b, f }; };
// The price at which Talos stops being the cheaper one. Owning is counted as a share of the price each year, plus hull insurance at the H125's rate (3.275%) on Talos's own price. The H125's yearly figure already holds its hull cover. h125 is the average asking price of a used one.
export const OWN = { rate: .10, hull: .03275, h125: 3.7e6 };
export function priceToMatch(me, he, o, w = OWN) { const gap = he.trip - me.trip; return { year: gap * o.hours / me.h, price: (gap + w.rate * w.h125 / o.hours * he.h) * o.hours / ((w.rate + w.hull) * me.h) }; }
// What NASA's sizing code expects the gearbox and rotor shafts to weigh (AFDD83 equation, in lb, hp and rpm): one gearbox, two rotors sharing the torque, motors taken to turn at 2,500 rpm
export function trendDrive(c, kw = DRIVE.cont / 1e3, rpmIn = 2500) { return 57.72 * (kw / HP) ** .8195 * 50 ** .068 * (rpmIn / 1000) ** .0369 / power(c, { guard: true }).rpm ** .6379 * LB; }
const FT1 = new Map(); // speeds and their power, worked out once for each build
function table(c) { const k = JSON.stringify([c.mode, c.D, c.tip, c.wing, c.alt, c.oat, c.owl, c.wh, c.fuel, c.kit, c.up, c.way, c.pack, c.addDrive, c.addRotor, c.addOther, c.kg, c.cargo]); let T = FT1.get(k); if (T) return T; if (FT1.size > 60) FT1.clear(); const hov = power(c, { guard: true }), L = hov.lim, bad = L.blades || L.motors || L.pack, row = load => { const top = topSpeed(c, load), R = []; for (let v = 40; v < top; v += 4) R.push(v); if (top >= 40) R.push(top); return R.map(v => [v, power(c, { V: v * KT, load })]); }; T = { bad, up: [[power(c, { climb: 2.2, guard: true }), 22], [hov, 45], [power(c, { load: false }), 36]], out: bad ? [] : row(true), back: bad ? [] : row(false) }; FT1.set(k, T); return T; }
// the cheapest way for Talos to take one metric ton d meters and come home empty, with its reserve untouched
// w: wind in its face on the way out, in knots, and behind it on the way home
export function haul(c0, o, d, w = 0) {
  const c = { ...c0, kg: o.kg ?? 1000, cargo: o.kg ? c0.cargo : 'pallet' }, T = table(c), ac = aircraft(c), lim = hookKt(c, o.sling), rate = upkeep(c, o) + (o.pilot / o.per + o.otherC) / o.hours; let best = null;
  for (const [v1, p1] of T.out) if (v1 <= lim) for (const [v2, p2] of T.back) { if (v1 - w < 8 || v2 + w < 8) continue; const plan = [...T.up, [p1, d / ((v1 - w) * KT)], [p2, d / ((v2 + w) * KT)]], h = (103 + plan[3][1] + plan[4][1]) / 3600; if (best && rate * h >= best.trip) continue; if (!can(c, plan)) continue; const q = tally(c, plan), e = q.b / .9 * o.elec + q.f / .804 / 3.78541 * o.jet, b = q.b / ac.use * ac.kwh * o.pack / o.cycles, trip = rate * h + e + b; if (!best || trip < best.trip) best = { trip, h, e, b, v1, v2, kwh: q.b, fuel: q.f }; }
  if (!best) return null; const u = upkeep(c, o) * best.h, f = best.trip - best.e - best.b - u; return { ...best, u, f };
}
export function costs(c, o, d = o.d) {
  const L = []; for (const m of ['A', 'B', 'T']) { const q = { ...c, mode: m }, r = haul(q, o, d); L.push({ k: m, n: 'Talos ' + MODES[m].n, cly: 1, ok: !!r, why: r ? '' : 'Too far for this version', ...(r || {}), t: r ? r.trip / r.h : 0, turn: m === 'T' ? GROUND.fuel : upOn(q, 'swap') ? GROUND.swap : GROUND.charge }); }
  const fix = o.crewFix / o.hours; for (const k in COST) { const q = COST[k], v1 = Math.min(o.sling, q.vne), h = (103 + d / (v1 * KT) + d / (q.back * KT)) / 3600, e = q.gph * o.jet * h, u = q.up * h, f = fix * h, ok = q.load >= 1000; L.push({ k, n: q.n, ok, why: ok ? '' : `Its hook stops at ${Math.round(q.load / LB / 10) * 10 === 2000 ? '2,000' : Math.round(q.load / LB)} lb (${q.load} kg)`, trip: e + u + f, h, e, b: 0, u, f, v1, v2: q.back, t: (e + u + f) / h, turn: GROUND.heli }); } return L;
}
// farthest it can take one ton and still come home
export const farthest = (c, o, w = 0) => { let lo = 0, hi = 2e5; if (!haul(c, o, 100, w)) return 0; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; haul(c, o, m, w) ? lo = m : hi = m; } return lo; };
// Gusts, in knots, that the rotors can start and stop in. Worked out with a bending blade model: with the pitch motors holding the blades, the two rotors' tips stay at least 16 in (41 cm) apart in 40 knots. Without them, 20 knots already brings the tips within 5 in (12 cm).
export const GUST = 40;
// One job, checked against every limit
export function job(c0, o) {
  const c = { ...c0, kg: o.kg }, M = MODES[c.mode], q = { ...COST0, kg: o.kg }, s = power(c, { guard: true }), k = cooling(c, s), ac = s.ac, lift = Math.max(s.elec / (ac.cMax + (M.genTO || 0) * 1e3), s.rotor / DRIVE.peak, s.cts / BLD.ctsMax), max = maxHover(c), r = lift > 1 ? null : haul(c, q, o.d, o.w), far = lift > 1 ? 0 : farthest(c, q, o.w);
  const lims = [{ k: 'lift', n: 'Weight it can lift', t: `${Math.round(o.kg / LB).toLocaleString('en-US')} of ${Math.round(max / LB).toLocaleString('en-US')} lb`, v: max ? o.kg / max : 9 }, { k: 'far', n: 'Distance', t: `${(o.d / 1852).toFixed(1)} of ${(far / 1852).toFixed(1)} nm`, v: far ? o.d / far : 9 }, { k: 'gust', n: 'Gusts at start and stop', t: `${o.gust} of ${GUST} kt`, v: o.gust / GUST }, { k: 'heat', n: 'Battery heat in the hover', t: `${Math.round(k.t2 * 1.8 + 32)} of ${Math.round(HALO.packLim * 1.8 + 32)}°F`, v: k.t2 / HALO.packLim }], worst = lims.reduce((a, b) => b.v > a.v ? b : a);
  const ground = c.mode === 'T' ? GROUND.fuel : upOn(c, 'swap') ? GROUND.swap : GROUND.charge, out = r ? o.d / ((r.v1 - o.w) * KT) / 60 : 0, back = r ? o.d / ((r.v2 + o.w) * KT) / 60 : 0, fly = out + back + 103 / 60, cyc = fly + ground, trips = Math.max(1, Math.ceil(o.tons * 1000 / o.kg - 1e-6)); if (r && !r.fuel) r.fuel = 0;
  return { r, far, max, lims, worst, kg: o.kg, t2: k.t2, out, back, fly, ground, cyc, trips, total: trips * cyc - ground, rate: r ? o.kg / 1000 / (cyc / 60) : 0, sets: 1 + Math.ceil(GROUND.charge / cyc) };
}
// ---------- round three: how much is left when something fails ----------
// The two halves of the supply. Sprint: half the body battery each. Long pack: the body battery, or the two saddle packs. Turbo: the turbine, or the battery. A battery gives 11 times its capacity an hour for a few minutes.
export function halves(c) { const M = MODES[c.mode], k = c.wh * 11, body = Math.min(packOf(c), bodyPack(c)); return c.mode === 'T' ? [['the turbine', M.genTO * 1e3], ['the battery', packOf(c) * k]] : c.mode === 'B' ? [['the body battery', body * k], ['the saddle packs', (packOf(c) - body) * k]] : [['half of the battery', packOf(c) / 2 * k], ['half of the battery', packOf(c) / 2 * k]]; }
// One half of the supply is gone. What the rotors can still have, and the speeds at which that carries the load level
export function busOut(c) { const [n, w] = halves(c).reduce((a, b) => b[1] < a[1] ? b : a), tie = upOn(c, 'bus'), h = power(c, { guard: true }), have = Math.min((w - h.hotel) * etaOf(c), peakOf(c) * (tie ? 1 : .5)); let lo = null, hi = null; for (let kt = 0; kt <= 125; kt++) if (power(c, { V: kt * KT }).rotor <= have) { lo ??= kt; hi = kt; } const kg = h.rotor <= have ? c.kg : most(m => power({ ...c, kg: m }, { guard: true }).rotor <= have, 4000); return { name: n, have: have / 1e3, need: h.rotor / 1e3, hover: h.rotor <= have, lo, hi, kg }; }
// The highest it can hover on a standard day, dT degrees warmer, with a tenth of the blades' lift still in hand. dead: how many lift motors are out
export function ceiling(c, { dead = 0, dT = 0, load = true } = {}) { const P1 = contOf(c) * (upOn(c, 'mods') ? (DRIVE.n - dead) / DRIVE.n : 1), ok = h => { const p = power({ ...c, alt: h, oat: 15 - .0065 * h + dT }, { load, guard: true }); return p.rotor <= P1 && p.cts <= BLD.ctsMax / 1.1 && p.elec <= p.ac.cMax + (MODES[c.mode].genTO || 0) * 1e3; }; return most(ok, 6000); }
// what a contest entry leaves at home: the kit but for the halo, and the round three parts that only guard against failures
export const bareOf = q => ({ ...q, kit: { ...kitAll(false), halo: q.kit?.halo }, up: { ...q.up, bus: false, walls: false, look: false, strut: false } });
// how fast it may fly toward wires and still stop short of them
export const wireKt = c => upOn(c, 'look') ? S.look.kt : S.look.ktOld;
