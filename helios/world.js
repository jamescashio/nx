// NX Cashio Flight Studio · the coast: airfield, bay, launch pier, bridge, city, islands, sky
import { THREE, TAU, D2R, clamp, lerp, sstep, rng, ctex } from './kit.js';

export const SPOT = {
  yard: [-660, 0, 0], padA: [-150, 0, -170], padB: [-60, 0, -170], padC: [30, 0, -170],
  towerA: [650, 0, 640], towerB: [880, 0, 640], arm: 40.5, sea: -1,
  bay: [-500, -1, 760], slip: [-640, 0, 285], isleE: [2350, 0, 1250], isleE2: [2290, 0, 1370], site: [-2150, 0, 1380], fire: [-2480, 92, 1650], roof: [300, 62, 2480]
};
export const CAMS = [[262, 26, -205], [-720, 5, 70], [760, 7, -60], [640, 22, 430], [0, 30, 1000], [1670, 36, 1250], [330, 92, 2390], [2260, 20, 1160], [-2080, 26, 1250], [-1500, 12, 120], [1300, 60, -300]];

export const LAND = {
  main: [[-2700, 330], [-2000, 290], [-1300, 320], [-600, 280], [100, 300], [700, 270], [1300, 300], [1900, 280], [2700, 340], [3400, -400], [3200, -2600], [0, -3200], [-3200, -2600], [-3400, -400]],
  far: [[-3600, 2380], [-2200, 2330], [-900, 2300], [300, 2290], [1500, 2310], [2600, 2350], [3800, 2400], [4200, 4600], [0, 5200], [-4200, 4600]],
  isles: [[2400, 1300, 330], [-2300, 1500, 420], [3600, 900, 180], [-900, 1250, 90]]
};
const SCENES = {
  day: { n: 'Daylight', top: '#2a67bd', mid: '#79b3ea', hor: '#dcebf7', gnd: '#5f8291', sun: [128, 46], sunCol: '#fff6e6', sunI: 3.1, hemi: [0xdfeeff, 0x6f8a78, 1.0], fog: '#bfd6ec', fogD: [260, 11000], exp: 1.0, cloud: 1, lit: 0, env: .95, cc: [1.22, 1.22, 1.24], cs: [.6, .67, .8], sk: 7 },
  sunset: { n: 'Sunset', top: '#18295c', mid: '#5c5aa0', hor: '#ff9d5e', gnd: '#2a3350', sun: [208, 6.5], sunCol: '#ffb070', sunI: 2.5, hemi: [0xd4c2ee, 0x5a566a, 1.5], fog: '#c98f7c', fogD: [260, 10200], exp: 1.12, cloud: .9, lit: .45, env: .85, cc: [1.55, .86, .52], cs: [.36, .3, .46], sk: 9 },
  night: { n: 'Night', top: '#02050d', mid: '#08122a', hor: '#182a52', gnd: '#04070d', sun: [62, 38], sunCol: '#a9bfff', sunI: 1.25, hemi: [0x7890c8, 0x141c30, .7], fog: '#0a1326', fogD: [500, 9600], exp: 1.3, cloud: .25, lit: 1, env: .8, cc: [.2, .25, .36], cs: [.05, .07, .13], sk: 1.6 }
};
export const SCENE_NAMES = Object.entries(SCENES).map(([k, v]) => [k, v.n]);

function drawSky(c, W, H, P) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, P.top); g.addColorStop(.3, P.mid); g.addColorStop(.488, P.hor); g.addColorStop(.4985, P.fog); g.addColorStop(.507, P.fog); g.addColorStop(.525, P.gnd); g.addColorStop(1, P.gnd);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const su = (P.sun[0] / 360 + .5) % 1 * W, sv = (1 - (P.sun[1] / 180 + .5)) * H;
  for (const dx of [-W, 0, W]) {
    let r = c.createRadialGradient(su + dx, sv, 0, su + dx, sv, H * .42); r.addColorStop(0, P.sunCol); r.addColorStop(.03, P.sunCol); r.addColorStop(.09, hexA(P.sunCol, .45)); r.addColorStop(.4, hexA(P.sunCol, .1)); r.addColorStop(1, hexA(P.sunCol, 0));
    c.globalCompositeOperation = 'lighter'; c.fillStyle = r; c.fillRect(0, 0, W, H * .5); c.globalCompositeOperation = 'source-over';
  }
  const R = rng(11);
  if (P.lit === 1) { c.fillStyle = '#fff'; for (let i = 0; i < 900; i++) { const y = R() * H * .47; c.globalAlpha = .25 + R() * .7; c.fillRect(R() * W, y, R() < .1 ? 2 : 1, 1); } c.globalAlpha = 1; }
  const cloud = (x, y, w, h, a) => { for (const dx of [-W, 0, W]) { const r = c.createRadialGradient(x + dx, y, 0, x + dx, y, w); r.addColorStop(0, `rgba(255,255,255,${a})`); r.addColorStop(.5, `rgba(255,255,255,${a * .5})`); r.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.translate(0, y); c.scale(1, h / w); c.translate(0, -y); c.fillStyle = r; c.fillRect(x + dx - w, y - w, w * 2, w * 2); c.restore(); } };
  const tint = P.lit ? .55 : 1;
  for (let i = 0; i < 150; i++) { const x = R() * W, band = R(), y = H * (.47 - band * band * .3), w = 30 + R() * 110 * (1 - band * .5), h = w * (.14 + R() * .12); for (let k = 0; k < 5; k++) cloud(x + (R() - .5) * w * 1.6, y + (R() - .5) * h, w * (.5 + R() * .6), h * (.6 + R() * .7), .16 * P.cloud * tint); }
  for (let i = 0; i < 26; i++) { const x = R() * W, y = H * (.08 + R() * .26), w = 90 + R() * 200; cloud(x, y, w, w * .1, .07 * P.cloud * tint); }
}
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

function noiseTex(size, cols, rep, seed = 3, extra) {
  return ctex(size, size, (c, W) => { const R = rng(seed); c.fillStyle = cols[0]; c.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { c.fillStyle = cols[1 + (R() * (cols.length - 1) | 0)]; c.globalAlpha = .05 + R() * .16; const s = 2 + R() * 16; c.fillRect(R() * W, R() * W, s, s * (.5 + R())); } c.globalAlpha = 1; extra && extra(c, W, R); }, { repeat: rep, flipY: true });
}
function waveNormal() {
  const S = 256, t = ctex(S, S, (c) => {
    const im = c.createImageData(S, S), h = (x, y) => { let v = 0; for (const [fx, fy, a, p] of [[1, 2, .4, 0], [3, 1, .3, 1.3], [2, -5, .22, 3.3], [5, 4, .16, 2.1], [7, -3, .13, .7], [6, 7, .1, 5.1], [11, 6, .07, 4], [9, -8, .06, 1.9], [13, 3, .05, 2.6]]) v += a * Math.sin((x * fx + y * fy) / S * TAU + p); return v; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), i = (y * S + x) * 4; im.data[i] = 128 + dx * 300; im.data[i + 1] = 128 + dy * 300; im.data[i + 2] = 255; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0);
  }, { repeat: [700, 700], linear: true, flipY: true });
  return t;
}
const flat = (geo) => geo.rotateX(-Math.PI / 2);
function blob(cx, cz, r, n, R, wob = .18) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (1 - wob + R() * wob * 2); p.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr * .8]); } return p; }
function land(pts, mat, y, grow = 0) {
  let cx = 0, cz = 0; pts.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= pts.length; cz /= pts.length;
  const sh = new THREE.Shape(); const q = pts.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return new THREE.Vector2(x + dx / l * grow, -(z + dz / l * grow)); });
  sh.setFromPoints(new THREE.SplineCurve([...q, q[0]]).getPoints(q.length * 6));
  const g = flat(new THREE.ShapeGeometry(sh)); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 60, uv.getY(i) / 60);
  const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; return m;
}

export const HILLS = [[-2480, 1650, 230, 95], [2560, 1420, 150, 60], [-1400, -1500, 900, 260], [600, -1900, 1100, 340], [2300, -1500, 800, 280], [-2800, -1400, 700, 300]];
// lowest safe height in metres over a point: hills, the city, then flat ground
export const safeOver = (x, z) => { let h = 120; for (const [X, Z, r, t] of HILLS) { const u = Math.hypot(x - X, (z - Z) / .85) / (r * 1.28); if (u < 1) h = Math.max(h, t * 1.5 * (1 - u * u) + 90); } if (x > -960 && x < 1660 && z > 2360 && z < 3420) h = Math.max(h, 470); if (z > 3700 || z < -3500) h = Math.max(h, 800); return h; };
export function buildWorld(scene, renderer) {
  const W = new THREE.Group(); scene.add(W);
  const R = rng(42), M = o => new THREE.MeshStandardMaterial(o);
  const lit = []; // materials that glow at dusk and night
  const glow = (o, k = 1) => { const m = M({ ...o, emissiveIntensity: 0 }); m.userData.k = k; lit.push(m); return m; };
  // sea
  const seaN = waveNormal();
  const sea = new THREE.Mesh(flat(new THREE.PlaneGeometry(60000, 60000)), new THREE.MeshPhysicalMaterial({ color: 0x0c4a70, roughness: .16, metalness: .2, normalMap: seaN, normalScale: new THREE.Vector2(.36, .36), envMapIntensity: 1.25 }));
  const seaU = { value: 0 };
  sea.material.onBeforeCompile = sh => { sh.uniforms.uT = seaU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSeaP;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvSeaP = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSeaP; uniform float uT;').replace('#include <normal_fragment_maps>', `
    vec2 sp = vSeaP + 7.0 * vec2( sin( vSeaP.y * 0.013 + uT * 0.11 ), cos( vSeaP.x * 0.011 - uT * 0.07 ) );
    float px = max( length( dFdx( vSeaP ) ), length( dFdy( vSeaP ) ) );
    vec2 slope = vec2( 0.0 );
    #define SW( dx, dz, L, A, S ) { float k = 6.2832 / L; slope += vec2( dx, dz ) * ( A * k * ( 1.0 - smoothstep( 0.07, 0.24, px / L ) ) ) * cos( dot( vec2( dx, dz ), sp ) * k + uT * S ); }
    SW( 0.86, 0.51, 143.0, 1.0, 0.36 ) SW( -0.35, 0.94, 91.0, 0.75, 0.44 ) SW( 0.57, -0.82, 57.0, 0.52, 0.56 ) SW( 0.97, 0.24, 33.0, 0.34, 0.72 ) SW( -0.71, 0.70, 19.0, 0.21, 0.95 )
    SW( 0.26, 0.97, 11.3, 0.135, 1.25 ) SW( 0.90, -0.44, 6.7, 0.085, 1.6 ) SW( -0.50, -0.87, 3.9, 0.052, 2.0 ) SW( 0.71, 0.71, 2.3, 0.031, 2.5 ) SW( -0.96, 0.28, 1.37, 0.019, 3.1 )
    float nearK = 1.0 - smoothstep( 0.012, 0.07, px );
    vec3 n1 = texture2D( normalMap, vSeaP * 0.19 + uT * vec2( 0.021, 0.013 ) ).xyz * 2.0 - 1.0;
    vec3 n2 = texture2D( normalMap, mat2( 0.8, 0.6, -0.6, 0.8 ) * vSeaP * 0.071 - uT * vec2( 0.012, 0.017 ) ).xyz * 2.0 - 1.0;
    slope += ( n1.xy * 0.5 + n2.xy * 0.6 ) * 0.2 * nearK;
    normal = normalize( ( viewMatrix * vec4( normalize( vec3( -slope.x, 1.0, -slope.y ) ), 0.0 ) ).xyz );
    roughnessFactor = mix( roughnessFactor, 0.36, smoothstep( 0.05, 1.2, px ) );`); };
  sea.position.y = SPOT.sea; W.add(sea);
  // land
  // ground cover: meadow, forest with a bumpy canopy, and bare rock where it is steep
  const vary = (m, hill = 0) => { m.defines = { HILL: hill }; m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;varying vec3 vWn;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;vWn=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWq;varying vec3 vWn;float hv(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float nv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hv(i),hv(i+vec2(1,0)),f.x),mix(hv(i+vec2(0,1)),hv(i+1.),f.x),f.y);}float cnp(vec2 p){return nv(p*.15)*.62+nv(p*.43+9.)*.38;}float fm=0.,rk=0.,gpx=0.;`).replace('#include <map_fragment>', `
    { vec2 p = vWq.xz; gpx = max( length( dFdx( p ) ), length( dFdy( p ) ) ); float a = nv( p * .0042 ) * .5 + nv( p * .011 + 7. ) * .3 + nv( p * .041 + 3. ) * .2, b = nv( p * .0031 + 40. ) * .55 + nv( p * .017 + 11. ) * .3 + nv( p * .06 ) * .15, sl = 1. - normalize( vWn ).y, d = nv( p * .33 ) * .6 + nv( p * 1.3 ) * .4;
    vec3 mead = mix( vec3( .062, .112, .03 ), vec3( .185, .17, .062 ), smoothstep( .42, .7, a ) ) * mix( 1., .72 + .56 * d, 1. - smoothstep( .6, 3., gpx ) );
    #if HILL
     fm = smoothstep( .3, .52, b + .24 ) * ( 1. - smoothstep( .34, .56, sl + ( nv( p * .03 ) - .5 ) * .3 ) ); rk = smoothstep( .4, .62, sl + ( nv( p * .022 + 5. ) - .5 ) * .34 + smoothstep( 190., 420., vWq.y ) * .2 );
    #else
     fm = smoothstep( .52, .575, b );
    #endif
    float cn = cnp( p ), fk = 1. - smoothstep( 4., 16., gpx ); vec3 fo = mix( vec3( .012, .036, .014 ), vec3( .05, .082, .022 ), mix( .4, cn, fk ) ) * ( .8 + .5 * nv( p * .008 + 70. ) );
    vec3 ro = mix( vec3( .105, .095, .085 ), vec3( .25, .23, .2 ), nv( vec2( p.x * .05 + p.y * .035, vWq.y * .09 ) ) * .6 + nv( p * .12 ) * .4 );
    diffuseColor.rgb = mix( mix( mead, fo, fm ), ro, rk ); }`).replace('#include <normal_fragment_maps>', `
    { vec2 p = vWq.xz; float k = fm * ( 1. - rk ) * ( 1. - smoothstep( 2.5, 10., gpx ) ), e = 1.2; vec2 g = vec2( cnp( p + vec2( e, 0. ) ) - cnp( p - vec2( e, 0. ) ), cnp( p + vec2( 0., e ) ) - cnp( p - vec2( 0., e ) ) ) * 2.6 * k; g += ( vec2( nv( p * .09 + 3. ), nv( p * .09 + 31. ) ) - .5 ) * rk * 1.1; normal = normalize( normal + ( viewMatrix * vec4( -g.x, 0., -g.y, 0. ) ).xyz ); }`); }; m.customProgramCacheKey = () => 'terra' + hill; return m; };
  const grassT = noiseTex(512, ['#4c7b45', '#58864b', '#3a653a', '#688c54', '#7a8c55', '#426b3f'], [1, 1], 5, (c, w, R) => { for (let i = 0; i < 70; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, R() < .5 ? 'rgba(30,70,30,.22)' : 'rgba(150,170,90,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(R() * w, R() * w); c.scale(20 + R() * 60, 14 + R() * 40); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } });
  const grass = vary(M({ map: grassT, roughness: .95 }));
  const sand = M({ color: 0xd9c9a0, roughness: 1 });
  const main = LAND.main;
  W.add(land(main, sand, -.5, 16), land(main, grass, 0));
  const far = LAND.far;
  W.add(land(far, sand, -.5, 16), land(far, grass, 0));
  for (const [x, z, r] of LAND.isles) { const b = blob(x, z, r, 12, R); W.add(land(b, sand, -.45, 14), land(b, grass, .02)); }
  // hills: ridged, warped noise over a rounded footprint
  const hillM = vary(M({ map: grassT, roughness: 1 }), 1), rockM = hillM, hh = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hh(i, j), hh(i + 1, j), f), lerp(hh(i, j + 1), hh(i + 1, j + 1), f), g); };
  const hill = (x, z, r, h, m = hillM) => { const far2 = h > 250 && Math.abs(z) > 3000, nr = far2 ? 34 : 52, na = far2 ? 110 : 160, P = [], T = [], I = [], q = 2.6 / r; for (let i = 0; i <= nr; i++) { const u = (i / nr) ** .9; for (let j = 0; j <= na; j++) { const a = j / na * TAU, wob = 1 + .16 * Math.sin(a * 3 + x) + .1 * Math.sin(a * 7 + z), X = Math.cos(a) * u * r * wob, Z = Math.sin(a) * u * r * .85 * wob; let s = 0, w = .55, f = q, wx = (x + X) + r * .22 * vn((x + X) * q * .7, (z + Z) * q * .7), wz = (z + Z) + r * .22 * vn((x + X) * q * .7 + 9, (z + Z) * q * .7 + 4), pr = 1; for (let o = 0; o < 6; o++) { let n = 1 - Math.abs(vn(wx * f + o * 17.3, wz * f + o * 9.1) * 2 - 1); n *= n; s += n * w * pr; pr = clamp(n * 1.5); w *= .52; f *= 2.07; } const e = (1 - u * u) ** 1.5; P.push(X, h * e * (.34 + s * 1.05) - 1.2 * u, Z); T.push(0, 0); } } for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= nr; i++) { const a = i * (na + 1), b = a + na; const x1 = N.getX(a) + N.getX(b), y1 = N.getY(a) + N.getY(b), z1 = N.getZ(a) + N.getZ(b), l = Math.hypot(x1, y1, z1) || 1; N.setXYZ(a, x1 / l, y1 / l, z1 / l); N.setXYZ(b, x1 / l, y1 / l, z1 / l); } for (let j = 0; j <= na; j++) N.setXYZ(j, 0, 1, 0); const o = new THREE.Mesh(g, m); o.position.set(x, 0, z); o.receiveShadow = true; W.add(o); };
  for (const h of HILLS) hill(...h);
  for (let i = 0; i < 9; i++) hill(-5000 + i * 1300 + R() * 300, 4700 + R() * 600, 900 + R() * 500, 260 + R() * 260, rockM);
  for (let i = 0; i < 7; i++) hill(-4500 + i * 1500, -4300 - R() * 500, 1100 + R() * 500, 380 + R() * 300, rockM);
  // runway, taxiway, apron
  const rw = ctex(4096, 128, (c, w, h) => {
    const Rr = rng(9); c.fillStyle = '#2b2e35'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = Rr() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; c.fillRect(Rr() * w, Rr() * h, 3 + Rr() * 9, 1.5); }
    c.fillStyle = 'rgba(8,8,10,.35)'; for (const x of [500, 3596]) for (let i = 0; i < 60; i++) c.fillRect(x - 220 + Rr() * 500, h * (.3 + Rr() * .4), 60 + Rr() * 120, 2);
    c.fillStyle = '#eef0f2'; c.fillRect(0, 4, w, 3); c.fillRect(0, h - 7, w, 3);
    for (let x = 330; x < w - 330; x += 96) c.fillRect(x, h / 2 - 2, 52, 4);
    for (const x0 of [40, w - 150]) for (let i = 0; i < 8; i++) c.fillRect(x0, 14 + i * 12.6, 110, 7);
    for (const x0 of [520, w - 590]) { c.fillRect(x0, 26, 70, 22); c.fillRect(x0, h - 48, 70, 22); }
    c.font = '700 30px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(230, h / 2); c.rotate(Math.PI / 2); c.fillText('09', 0, 0); c.restore(); c.save(); c.translate(w - 230, h / 2); c.rotate(-Math.PI / 2); c.fillText('27', 0, 0); c.restore();
  }, { flipY: true, aniso: 16 });
  const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(flat(new THREE.PlaneGeometry(w, d)), mat); m.position.set(x, y, z); m.receiveShadow = true; W.add(m); return m; };
  plane(1500, 46, M({ map: rw, roughness: .9 }), 0, .05, 0);
  const conc = M({ map: noiseTex(512, ['#8b9199', '#969ca4', '#7f858d', '#a0a6ad'], [14, 4], 8, (c, w) => { c.strokeStyle = 'rgba(40,44,52,.5)'; c.lineWidth = 2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, w); c.moveTo(0, i * w / 4); c.lineTo(w, i * w / 4); c.stroke(); } }), roughness: .95 });
  const tarm = M({ color: 0x3a3e46, roughness: .95 });
  plane(940, 210, conc, 0, .03, -195); plane(1500, 18, tarm, 0, .035, -64); for (const x of [-700, -150, 400, 700]) plane(18, 48, tarm, x, .035, -44);
  const yel = M({ color: 0xf2c230, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3 });
  plane(1500, .45, yel, 0, .06, -64); for (const x of [-700, -150, 400, 700]) plane(.45, 48, yel, x, .06, -44); for (const x of [-150, -60, 30]) plane(.45, 80, yel, x, .06, -113); plane(900, .45, yel, 0, .06, -100);
  for (let i = 0; i < 9; i++) { plane(.4, 46, yel, -330 + i * 75, .06, -262); plane(16, .4, yel, -330 + i * 75, .06, -240); }
  const padT = (col, txt) => ctex(256, 256, (c, w) => { c.clearRect(0, 0, w, w); c.strokeStyle = col; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, w / 2, w * .44, 0, TAU); c.stroke(); c.fillStyle = col; c.font = '800 130px Inter,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, w / 2 + 6); }, { flipY: true });
  const pad = (p, r, col = '#f4f6f8', txt = 'H') => { const m = new THREE.Mesh(flat(new THREE.CircleGeometry(r, 40)), new THREE.MeshStandardMaterial({ map: padT(col, txt), transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(p[0], p[1] + .07, p[2]); m.receiveShadow = true; W.add(m); };
  pad(SPOT.padA, 16); pad(SPOT.padB, 16, '#ffd23a'); pad(SPOT.padC, 16);
  // seaplane slipway: concrete ramp from the bay up onto the shore, with a painted center line
  { const L = 136, th = Math.atan2(2.8, 130), m = new THREE.Mesh(new THREE.BoxGeometry(28, .4, L), conc); m.rotation.x = th; m.position.set(SPOT.slip[0], -1.4 - .2 * Math.cos(th), SPOT.slip[2] + 65); m.receiveShadow = true; W.add(m);
    const ln = new THREE.Mesh(new THREE.BoxGeometry(.5, .02, L), yel); ln.rotation.x = th; ln.position.set(SPOT.slip[0], -1.39, SPOT.slip[2] + 65); W.add(ln); plane(40, 30, conc, SPOT.slip[0], .03, SPOT.slip[2] - 15); }
  // buildings
  const box = (w, h, d, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; W.add(m); return m; };
  const wall = M({ color: 0xdfe5ec, roughness: .8 }), roof = M({ color: 0x2462b8, roughness: .5, metalness: .3 }), steel = M({ color: 0x3b4656, metalness: .7, roughness: .45 }), white = M({ color: 0xf2f4f6, roughness: .7 });
  const door = M({ map: ctex(256, 128, (c, w, h) => { c.fillStyle = '#243a5c'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9d6e6'; for (let i = 0; i < 9; i++) c.fillRect(8 + i * 28, 10, 4, h - 20); c.fillStyle = '#5fb0ff'; c.fillRect(0, 0, w, 6); }, { flipY: true }), roughness: .6 });
  for (let i = 0; i < 5; i++) { const x = -360 + i * 150, z = -330; box(110, 26, 70, wall, x, 0, z); box(116, 3, 76, roof, x, 26, z); box(92, 21, 1, door, x, 0, z + 35.4); }
  box(260, 14, 40, white, 330, 0, -335); box(260, 5, 41, glow({ color: 0x18365c, emissive: 0xffd9a0, roughness: .2, metalness: .5 }, 1.2), 330, 5, -335);
  const cyl = (r1, r2, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24), mat); m.position.set(x, y + h / 2, z); m.castShadow = true; W.add(m); return m; };
  cyl(4.2, 5.5, 36, white, 262, 0, -232); cyl(8, 6, 6, glow({ color: 0x12324f, emissive: 0x9fe0ff, roughness: .1, metalness: .6 }, .8), 262, 36, -232); cyl(8.6, 8.6, 1.2, roof, 262, 42, -232); cyl(.3, .3, 9, steel, 262, 43, -232);
  // container yard and trucks beside the Gantry spot
  const cc = [0xc0462f, 0x2f6fc0, 0x2e9c6a, 0xd9a441, 0x6b6f78];
  for (let i = 0; i < 16; i++) box(12.2, 2.6, 2.44, M({ color: cc[i % 5], roughness: .7, metalness: .2 }), -812 + (i % 4) * 13, (i / 8 | 0) * 2.62, -104 - ((i / 4 | 0) % 2) * 3.2);
  for (const z of [27, -27]) { box(12.6, .5, 2.5, steel, -662, 1.0, z); box(2.4, 2.5, 2.4, white, -654.2, .5, z); for (const x of [-667, -664, -654]) box(1, 1, 2.7, M({ color: 0x0c0c0e, roughness: .9 }), x, 0, z); }
  // launch pier, two catch towers
  box(14, 2, 380, conc, 765, -1, 455);
  const lattice = M({ map: ctex(128, 512, (c, w, h) => { c.fillStyle = '#28303c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8f9bb0'; c.lineWidth = 7; for (let y = 0; y < h; y += 64) { c.strokeRect(4, y, w - 8, 64); c.beginPath(); c.moveTo(4, y); c.lineTo(w - 4, y + 64); c.moveTo(w - 4, y); c.lineTo(4, y + 64); c.stroke(); } }, { flipY: true }), metalness: .6, roughness: .5 });
  const towers = [];
  for (const T of [SPOT.towerA, SPOT.towerB]) {
    cyl(46, 48, 3, conc, T[0], -1.2, T[2]); box(120, 1.6, 12, conc, (T[0] + 765) / 2, .2, T[2] - 20).scale.x = Math.abs(T[0] - 765) / 120 + .2;
    const tx = T[0], tz = T[2] - 15; box(8, 66, 8, lattice, tx, 2, tz); cyl(.4, .4, 14, steel, tx, 68, tz);
    const arms = new THREE.Group(); arms.position.set(tx, SPOT.arm + 1.2, tz + 4); W.add(arms);
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.x = s * 3.4; const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 20).translate(0, 0, 10), steel); m.castShadow = true; a.add(m); arms.add(a); a.userData.s = s; }
    towers.push(arms);
    cyl(5, 5, 9, white, tx - 24, 1.8, tz + 2); cyl(4, 4, 7, white, tx - 34, 1.8, tz + 6); const mast = cyl(.5, .5, 3, glow({ color: 0xff3b3b, emissive: 0xff2222 }, 6), tx, 82, tz);
  }
  // bridge
  box(16, 2.4, 2010, conc, 1700, 27, 1300); for (let z = 420; z < 2300; z += 190) box(5, 29, 9, conc, 1700, -1, z);
  for (const z of [1000, 1600]) { for (const s of [-1, 1]) box(3.2, 112, 4.2, white, 1700 + s * 9.5, -1, z); box(22, 3, 4.2, white, 1700, 96, z);
    const pts = []; for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) for (const d of [-1, 1]) pts.push(1700 + s * 8, 108 - k * 5, z, 1700 + s * 8, 29.5, z + d * k * 46);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); W.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe8eef6, transparent: true, opacity: .7 }))); }
  // city across the bay
  // towers are drawn window by window in the shader, so every floor is the right height and each pane catches the sky on its own
  const CX = -880, CZ = 2436, PX = 98, PZ = 90, NX = 25, NZ = 10, SW2 = 21, dm = new THREE.Object3D(), bg = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0).toNonIndexed(), facade = m => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS;varying vec3 vLp,vFn;varying vec4 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFn=normal;vS=aS;vLp=position;\n#ifdef USE_INSTANCING\nvLp*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\nvLp.y+=aS.w;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp,vFn;varying vec4 vS;float hb(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float fgl=0.,frn=0.,flod=1.;vec2 fid=vec2(0.);').replace('#include <map_fragment>', `
     { vec3 an = abs( vFn ); vec3 wl = mix( vec3( .56, .54, .5 ), vec3( .3, .33, .37 ), vS.z ); if ( an.y > .5 ) { diffuseColor.rgb = vec3( .19, .19, .188 ) * ( .88 + .24 * hb( floor( vLp.xz * .7 ) ) ); } else { vec2 f = vec2( an.x > .5 ? vLp.z : vLp.x, vLp.y ), cs = vec2( vS.y < .5 ? 1.6 : vS.y < .78 ? 6.4 : 3.1, 3.7 ), c = f / cs + vec2( .5, 0. ), q = fract( c ), w = fwidth( c ) + 1e-4; fid = floor( c ) + vS.x * 91.; flod = smoothstep( .3, .9, max( w.x, w.y ) );
      vec2 m0 = vS.y < .5 ? vec2( .035, .13 ) : vS.y < .78 ? vec2( .01, .3 ) : vec2( .2, .22 ); vec2 g = smoothstep( m0 - w, m0 + w, q ) * smoothstep( m0 * vec2( 1., .35 ) - w, m0 * vec2( 1., .35 ) + w, 1. - q ); fgl = mix( g.x * g.y, ( 1. - 2. * m0.x ) * ( 1. - 1.35 * m0.y ), flod ); if ( vLp.y < 5.5 ) fgl *= .5; frn = hb( fid );
      vec3 gc = mix( vec3( .22, .31, .37 ), vec3( .42, .5, .54 ), vS.z ) * ( .72 + .5 * mix( frn, .5, flod ) ); diffuseColor.rgb = mix( wl, gc, fgl ) * mix( .5, 1., smoothstep( 0., 22., vLp.y ) ); } }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.85,.07+.1*frn,fgl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.86*fgl;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(vec3(hb(fid+3.),hb(fid+5.),hb(fid+8.))-.5)*.035*fgl*(1.-flod));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=fgl*mix(step(.72,hb(floor(fid*vec2(.34,1.))+17.))*(.5+.7*frn),.2,flod);'); }; m.customProgramCacheKey = () => 'facade'; return m; };
  const B = [], lot = (x, z, w, d, h) => { const sd = R(), st = h > 70 ? R() * .7 : R(), tn = R(), add = (k, y, hh2, kz = k) => B.push([x, y, z, w * k, hh2, d * kz, sd, st, tn]); if (h > 95) { const p = 14 + R() * 10, t1 = h * (.55 + R() * .2); add(1, 0, p); add(.8, p, t1 - p, .84); add(.6, t1, h - t1, .66); add(.3, h, 5 + R() * 9, .3); } else if (h > 48) { add(1, 0, 9 + R() * 6); add(.84, 9, h - 9, .84); add(.4, h, 4, .34); } else { add(1, 0, h); add(.3, h, 2.6, .22); } }, parks = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x0 = CX + i * PX + PX / 2, z0 = CZ + j * PZ + PZ / 2, w = PX - SW2 - 8, d = PZ - SW2 - 8, c = 1 - Math.min(1, Math.hypot((x0 - 350) * .85, z0 - 2830) / 1000); if (Math.hypot(x0 - 300, z0 - 2480) < 95) continue; if (hh(i + 3, j + 8) < .13) { parks.push([x0, z0, w, d]); continue; } const H = () => 12 + R() * 22 + c * c * (30 + 235 * R() ** 1.7), k = R(); if (c > .5 && k < .45) lot(x0, z0, w * (.6 + R() * .25), d * (.6 + R() * .25), H() * 1.25); else if (k < .7) for (const s of [-1, 1]) lot(x0 + s * w * .26, z0, w * .44, d * (.7 + R() * .28), H()); else for (const s of [-1, 1]) for (const t of [-1, 1]) lot(x0 + s * w * .26, z0 + t * d * .26, w * .44, d * .43, H() * .75); }
  { const im = new THREE.InstancedMesh(bg, facade(glow({ color: 0xffffff, emissive: 0xffd9a0 }, 2.2)), B.length), S = new Float32Array(B.length * 4); B.forEach((b, i) => { dm.position.set(b[0], b[1], b[2]); dm.scale.set(b[3], b[4], b[5]); dm.rotation.y = 0; dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); S.set([b[6], b[7], b[8], b[1]], i * 4); }); bg.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; W.add(im);
    // streets, sidewalks and crossings
    const gm2 = M({ color: 0xffffff, roughness: .9 }); gm2.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCp=position.xz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCp;float hb(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}').replace('#include <map_fragment>', `{ vec2 P = vec2( ${PX}., ${PZ}. ), p = vCp, id = floor( p / P ), q = ( fract( p / P ) - .5 ) * P, e = P * .5 - abs( q ), w = fwidth( p ) + .01; float hs = ${SW2}. * .5, rd = 1. - min( smoothstep( hs - w.x, hs + w.x, e.x ), smoothstep( hs - w.y, hs + w.y, e.y ) ), sw = 1. - min( smoothstep( hs + 4. - w.x, hs + 4. + w.x, e.x ), smoothstep( hs + 4. - w.y, hs + 4. + w.y, e.y ) ); bool onX = e.x < hs, onZ = e.y < hs;
      vec3 blk = mix( vec3( .2, .2, .195 ), vec3( .3, .29, .27 ), hb( id ) ) * ( .8 + .3 * hb( floor( p * .25 ) ) ), c = mix( blk, vec3( .23, .23, .225 ), sw ); vec3 as = vec3( .05, .052, .056 ) * ( .85 + .3 * hb( floor( p * .8 ) ) ); float ln = 0.; if ( onX && !onZ ) ln = ( 1. - smoothstep( .12, .12 + w.x, abs( e.x - .35 ) ) ) + ( 1. - smoothstep( .1, .1 + w.x, abs( e.x - 5.2 ) ) ) * step( .55, fract( p.y / 9. ) ); if ( onZ && !onX ) ln = ( 1. - smoothstep( .12, .12 + w.y, abs( e.y - .35 ) ) ) + ( 1. - smoothstep( .1, .1 + w.y, abs( e.y - 5.2 ) ) ) * step( .55, fract( p.x / 9. ) ); if ( onX && !onZ && e.y < hs + 5. ) ln = step( .5, fract( p.x / 1.4 ) ); if ( onZ && !onX && e.x < hs + 5. ) ln = step( .5, fract( p.y / 1.4 ) ); as = mix( as, vec3( .36 ), ln * .75 * ( 1. - smoothstep( .5, 2.4, max( w.x, w.y ) ) ) ); diffuseColor.rgb = mix( c, as, rd ); }`); };
    const g = new THREE.BoxGeometry(NX * PX, .3, NZ * PZ).translate(NX * PX / 2, 0, NZ * PZ / 2), o = new THREE.Mesh(g, gm2); o.position.set(CX, .12, CZ); o.receiveShadow = true; W.add(o); for (const [x, z, w, d] of parks) { const k = new THREE.Mesh(new THREE.BoxGeometry(w + 2, .5, d + 2), grass); k.position.set(x, .2, z); k.receiveShadow = true; W.add(k); } }
  const solo = (w, h, d, x, z) => { const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0); const n = g.attributes.position.count, S = new Float32Array(n * 4); for (let i = 0; i < n; i++) S.set([.37, .3, .4, 0], i * 4); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); const m = new THREE.Mesh(g, facade(glow({ color: 0xffffff, emissive: 0xffd9a0 }, 2.2))); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; W.add(m); }; solo(46, 60.6, 34, 300, 2480);
  box(48, 1.4, 36, conc, 300, 60.6, 2480); box(10, 5, 2, glow({ color: 0xffffff, emissive: 0xff3040 }, 3), 300, 50, 2462.8);
  pad([300, 62, 2480], 13, '#2ee08a');
  pad(SPOT.isleE, 15); pad(SPOT.isleE2, 13, '#ffd23a'); pad(SPOT.site, 14, '#ff8a3c', '+');
  box(26, 7, 14, wall, 2420, 0, 1215); box(27, 1, 15, roof, 2420, 7, 1215);
  // trees
  const tg = (() => { const P = [], C = [], rr = rng(9), tr = 10; [[1.02, .35, 1.5], [.84, 1.0, 2.1], [.62, 1.65, 2.7], [.4, 2.3, 3.35]].forEach(([r, y, t], l) => { for (let i = 0; i < tr; i++) { const a = (j, k) => [Math.cos((j + l * .5) / tr * TAU) * r * k, Math.sin((j + l * .5) / tr * TAU) * r * k], ki = j => .78 + .34 * ((j % tr) % 2) + .1 * Math.sin((j % tr) * 5.1 + l), [x0, z0] = a(i, ki(i)), [x1, z1] = a(i + 1, ki(i + 1)); P.push(0, t, 0, x1, y, z1, x0, y, z0); C.push(1.25, 1.25, 1.2, .42, .42, .46, .42, .42, .46); P.push(0, y + .25, 0, x0, y, z0, x1, y, z1); C.push(.14, .14, .16, .3, .3, .32, .3, .3, .32); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; })(), tm = M({ color: 0x2f6b3a, roughness: 1, vertexColors: true }), NT = 1700, trees = new THREE.InstancedMesh(tg, tm, NT);
  const pg = (() => { const P = [], C = []; for (let f = 0; f < 9; f++) { const a = f / 9 * TAU + (f % 2) * .2, ca = Math.cos(a), sa = Math.sin(a), up = f % 3 === 0 ? .5 : .12; let p0 = null; for (let i = 0; i <= 5; i++) { const u = i / 5, r = u * 1.75, y = 2.45 + up * Math.sin(u * 2.4) - u * u * 1.15, w = .3 * Math.sin(Math.PI * (.12 + .88 * u)) + .02, q = [[ca * r - sa * w, y - .1 * w, sa * r + ca * w], [ca * r, y + .07, sa * r], [ca * r + sa * w, y - .1 * w, sa * r - ca * w]], k = .55 + .6 * u; if (p0) for (const [m, n] of [[0, 1], [1, 2]]) { P.push(...p0[m], ...p0[n], ...q[m], ...p0[n], ...q[n], ...q[m]); for (let c = 0; c < 6; c++) C.push(k, k, k * .9); } p0 = q; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; })(), palms = new THREE.InstancedMesh(pg, M({ color: 0x3f8a45, roughness: 1, vertexColors: true, side: THREE.DoubleSide }), 320), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .18, 2.4, 6).translate(0, 1.2, 0), M({ color: 0x7a6248, roughness: 1 }), 320);
  let ti = 0, pi = 0; const put = (im, i, x, y, z, s) => { dm.position.set(x, y, z); dm.scale.set(s, s * (1 + R() * .5), s); dm.rotation.y = R() * 6; dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); };
  while (ti < 900) { const x = -2600 + R() * 5200, z = -2300 + R() * 2400; if (Math.abs(z) < 110 && Math.abs(x) < 900) continue; if (Math.abs(x + 585) < 60 && z < -60 && z > -190) continue; if (z < -80 && z > -390 && Math.abs(x) < 520) continue; put(trees, ti++, x, 0, z, 4 + R() * 5); }
  while (ti < NT) { if (R() < .35 && parks.length) { const [x, z, w, d] = parks[R() * parks.length | 0]; put(trees, ti++, x + (R() - .5) * w, .3, z + (R() - .5) * d, 3 + R() * 3.4); } else { const al = R() < .5, i = R() * NX | 0, j = R() * NZ | 0, u = (R() * 8 | 0) / 8 * .62 + .2, sd = R() < .5 ? -1 : 1; put(trees, ti++, al ? CX + (i + u) * PX : CX + i * PX + sd * (SW2 / 2 + 1.6), .3, al ? CZ + j * PZ + sd * (SW2 / 2 + 1.6) : CZ + (j + u) * PZ, 2.2 + R() * 1.4); } }
  while (pi < 320) { const k = R(); let x, z; if (k < .3) { x = 2400 + (R() - .5) * 520; z = 1300 + (R() - .5) * 400; if (Math.hypot(x - 2330, z - 1300) < 80) continue; } else if (k < .6) { x = -2300 + (R() - .5) * 650; z = 1500 + (R() - .5) * 500; if (Math.hypot(x + 2150, z - 1380) < 60) continue; } else if (k < .8) { x = -2500 + R() * 5000; z = 200 + R() * 70; if (Math.abs(x - 765) < 40) continue; } else { x = -900 + R() * 2600; z = 2330 + R() * 90; } const s = 2.5 + R() * 2.5; put(palms, pi, x, s * 1.6, z, s); dm.position.set(x, 0, z); dm.scale.set(s, s * 1.7, s); dm.updateMatrix(); trunks.setMatrixAt(pi++, dm.matrix); }
  { const col = new THREE.Color(); for (let i = 0; i < NT; i++) { col.setHSL(.27 + R() * .08, .34 + R() * .2, (.085 + R() * .07) * (i < 900 ? 1 : .8)); trees.setColorAt(i, col); } for (let i = 0; i < 320; i++) { col.setHSL(.26 + R() * .08, .45 + R() * .2, .15 + R() * .1); palms.setColorAt(i, col); } tm.color.set(0xffffff); palms.material.color.set(0xffffff); }
  // One island-wide sphere kept every tree in the sun's 44 m shadow
  // box. Partition the existing instances without resampling their layout.
  for (const im of [trees, palms, trunks]) {
    const cells = new Map(), matrix = new THREE.Matrix4(), color = new THREE.Color();
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, matrix);
      const zone = Math.floor(matrix.elements[12] / 800) + ',' + Math.floor(matrix.elements[14] / 800);
      if (!cells.has(zone)) cells.set(zone, []);
      cells.get(zone).push(i);
    }
    for (const ids of cells.values()) {
      const batch = new THREE.InstancedMesh(im.geometry, im.material, ids.length);
      ids.forEach((id, i) => {
        im.getMatrixAt(id, matrix);
        batch.setMatrixAt(i, matrix);
        if (im.instanceColor) {
          im.getColorAt(id, color);
          batch.setColorAt(i, color);
        }
      });
      batch.castShadow = true;
      batch.computeBoundingSphere();
      W.add(batch);
    }
  }
  // boats in the bay
  for (const [x, z, ry] of [[300, 1150, .4], [-1100, 2050, 2.2], [1350, 1250, 1.1], [2900, 1900, -.6], [-3000, 400, .2], [900, 2180, 3]]) { const h = box(15, 2.2, 4.4, white, x, -1.3, z, ry), c2 = box(5, 2, 3.4, wall, x, .9, z, ry), wk = new THREE.Mesh(flat(new THREE.PlaneGeometry(46, 7)), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: .28, depthWrite: false })); wk.position.set(x - Math.cos(ry) * 28, -.92, z + Math.sin(ry) * 28); wk.rotation.y = ry; W.add(wk); }
  // runway and pad lights
  const lp = []; for (let x = -750; x <= 750; x += 30) lp.push(x, .4, 23.6, x, .4, -23.6); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) lp.push(s * (780 + k * 28), .4, 0);
  for (const p of [SPOT.padA, SPOT.padB, SPOT.padC, SPOT.isleE, SPOT.isleE2, SPOT.site, SPOT.roof]) for (let k = 0; k < 12; k++) lp.push(p[0] + Math.cos(k / 12 * TAU) * 15, p[1] + .4, p[2] + Math.sin(k / 12 * TAU) * 15);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ color: 0xfff1c4, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false })); W.add(lights);
  // fire and smoke on the west island
  const NS = 150, sp = new Float32Array(NS * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const smokeT = ctex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const smoke = new THREE.Points(sg, new THREE.PointsMaterial({ map: smokeT, color: 0x4a4038, size: 90, transparent: true, opacity: .5, depthWrite: false })); smoke.frustumCulled = false; W.add(smoke);
  const flame = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3)), new THREE.PointsMaterial({ map: smokeT, color: 0xff7a22, size: 34, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })); flame.frustumCulled = false; W.add(flame);
  const fireL = new THREE.PointLight(0xff6a22, 0, 900, 1.5); fireL.position.set(SPOT.fire[0], SPOT.fire[1] + 12, SPOT.fire[2]); scene.add(fireL);
  const seeds = Array.from({ length: NS }, () => [R(), R(), R(), R()]);
  // cloud layer: camera facing puffs in one instanced mesh
  const cloudT = ctex(256, 256, (c, w) => { const Rr = rng(77), base = w * .66; for (let i = 0; i < 46; i++) { const u = .16 + Rr() * .68, dome = Math.max(0, 1 - ((u - .5) / .36) ** 2), x = w * u, y = base - Rr() * dome * w * .34, r = w * (.05 + Rr() * .09 + dome * .05), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(.55, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }
    c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, base - w * .02, 0, base + w * .1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, base - w * .02, w, w); c.globalCompositeOperation = 'source-over'; }, { flipY: true });
  const cloudM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: cloudT }, col: { value: new THREE.Color(1.2, 1.2, 1.2) }, shade: { value: new THREE.Color(.6, .67, .8) }, op: { value: 1 } },
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; varying float vD;
void main(){ vUv = uv; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.); c.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vD = -c.z; gl_Position = projectionMatrix * c;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D map; uniform vec3 col; uniform vec3 shade; uniform float op; varying vec2 vUv; varying float vD;
void main(){
#include <logdepthbuf_fragment>
 float a = texture2D(map, vUv).a; vec3 c = mix(shade, col, smoothstep(.3, .72, vUv.y)); float f = smoothstep(80., 520., vD) * (1. - smoothstep(16000., 30000., vD)); gl_FragColor = vec4(c, a * op * f); }` });
  const NC = 330, clouds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), cloudM, NC); clouds.frustumCulled = false; clouds.renderOrder = 1; clouds.name = 'clouds';
  { let i = 0; while (i < NC) { const cx = -9000 + R() * 18000, cz = -6000 + R() * 15000, cy = 560 + R() * 700, n = 4 + (R() * 5 | 0), s = 380 + R() * 520; for (let k = 0; k < n && i < NC; k++, i++) { dm.position.set(cx + (R() - .5) * s * 1.8, cy + (R() - .5) * 90, cz + (R() - .5) * s * 1.2); const w = s * (.6 + R() * .7); dm.scale.set(w, w * (.34 + R() * .16), 1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); clouds.setMatrixAt(i, dm.matrix); } } }
  W.add(clouds);
  const glowT = ctex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.75)'); g.addColorStop(.35, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); sunS.scale.set(3400, 3400, 1); sunS.name = 'sun'; scene.add(sunS);
  // smoke and dust bursts keyed to mission time
  const puffT = smokeT, NBU = 4, PBU = 64, bursts = [];
  for (let i = 0; i < NBU; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PBU * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: puffT, color: 0xcfc8bd, size: 10, transparent: true, opacity: .5, depthWrite: false })); p.frustumCulled = false; p.visible = false; W.add(p); bursts.push(p); }
  const bseed = Array.from({ length: PBU }, () => [R(), R(), R(), R()]);
  // lights and sky
  const hemi = new THREE.HemisphereLight(0xffffff, 0x556655, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  const skies = new Map(); let cur = null; const stars = [];
  scene.fog = new THREE.Fog(0xcfe2f2, 2000, 13000);
  function setScene(k) {
    cur = SCENES[k] || SCENES.day; const P = cur; if (api) api.name = SCENES[k] ? k : 'day';
    // Keep the texture identity so Three can reuse its background cube and filtered reflections.
    let skyT = skies.get(P);
    if (!skyT) {
      skyT = ctex(2048, 1024, (c, w, h) => drawSky(c, w, h, P), { flipY: true, aniso: 1 });
      skyT.mapping = THREE.EquirectangularReflectionMapping;
      skies.set(P, skyT);
    }
    scene.background = skyT; scene.environment = skyT; scene.environmentIntensity = P.env;
    hemi.color.set(P.hemi[0]); hemi.groundColor.set(P.hemi[1]); hemi.intensity = P.hemi[2];
    sun.color.set(P.sunCol); sun.intensity = P.sunI; scene.fog.color.set(P.fog); scene.fog.near = P.fogD[0]; scene.fog.far = P.fogD[1];
    renderer.toneMappingExposure = P.exp; for (const m of lit) m.emissiveIntensity = P.lit * m.userData.k; lights.visible = !!P.lit; lights.material.opacity = P.lit ? .95 : 0;
    sea.material.color.set(P.lit === 1 ? 0x061a2c : P.lit ? 0x1b3d5c : 0x0c4a70); smoke.material.color.set(P.lit === 1 ? 0x2a2420 : 0x4a4038);
    const az = P.sun[0] * D2R, el = P.sun[1] * D2R; api.sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    cloudM.uniforms.col.value.setRGB(...P.cc); cloudM.uniforms.shade.value.setRGB(...P.cs); cloudM.uniforms.op.value = P.lit === 1 ? .7 : 1; sunS.material.color.set(P.sunCol).multiplyScalar(P.sk); sunS.scale.setScalar(P.lit === 1 ? 1500 : 3400);
    api.night = P.lit;
  }
  const api = { sunL: sun, fireL,
    sunDir: new THREE.Vector3(), night: 0, fire: 1, group: W, setScene, towers, fx: [], sun: sunS, name: 'day',
    // t seconds, focus = aircraft position, r = shadow box half size, space 0 to 1 darkens the sky at altitude, arms[i] 0 open to 1 closed
    update(t, focus, r, space = 0, arms = [1, 1], tm = 0, camPos = focus) {
      seaU.value = t; clouds.position.x = (t * 5) % 3000; sunS.position.copy(camPos).addScaledVector(api.sunDir, 30000); cloudM.uniforms.op.value = (cur.lit === 1 ? .7 : 1) * (1 - space * .6);
      for (let i = 0; i < NBU; i++) { const b = api.fx[i], P2 = bursts[i]; if (!b || tm < b.t || tm > b.t + (b.dur || 1) + 9) { P2.visible = false; continue; } P2.visible = true; P2.material.size = b.size || 10; P2.material.color.set(b.col || 0xcfc8bd); const pa = P2.geometry.attributes.position, a = tm - b.t; let live = 0;
        for (let j = 0; j < PBU; j++) { const q = bseed[j], age = a - q[1] * (b.dur || 1), life = 4 + q[0] * 4; if (age < 0 || age > life) { pa.setXYZ(j, 0, -9999, 0); continue; } live++; const k = age / life, rr = (b.r || 8) * (.25 + 1.5 * Math.sqrt(k)) * (.4 + q[3]), an = q[2] * TAU; pa.setXYZ(j, b.p[0] + Math.cos(an) * rr, b.p[1] + k * (b.rise || 6) * (.4 + q[0]), b.p[2] + Math.sin(an) * rr); }
        pa.needsUpdate = true; P2.material.opacity = .72 * Math.min(1, live / 12); }
      sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(api.sunDir, 400);
      const c = sun.shadow.camera; if (c.right !== r) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 50; c.far = 900; c.updateProjectionMatrix(); }
      scene.backgroundIntensity = (1 - space * .38) * (api.bgK || 1); scene.fog.far = cur.fogD[1] * (1 + space * 8); scene.fog.near = cur.fogD[0] * (1 + space * 20);
      towers.forEach((g, i) => g.children.forEach(a => { a.rotation.y = a.userData.s * (1 - (arms[i] ?? 1)) * .55; }));
      const f = api.fire, F = SPOT.fire;
      for (let i = 0; i < NS; i++) { const s = seeds[i], a = (t * (.035 + s[0] * .03) + s[1]) % 1; sp[i * 3] = F[0] + (s[2] - .5) * 60 + a * a * 260 * (.4 + s[3]); sp[i * 3 + 1] = F[1] + a * 420 * (.5 + f * .5); sp[i * 3 + 2] = F[2] + (s[3] - .5) * 60 + a * 60; }
      sg.attributes.position.needsUpdate = true; smoke.material.opacity = .16 + .38 * f; smoke.material.size = 70 + 50 * f;
      const fp = flame.geometry.attributes.position; for (let i = 0; i < 40; i++) { const s = seeds[i], a = (t * (.5 + s[0]) + s[1]) % 1; fp.setXYZ(i, F[0] + (s[2] - .5) * 70, F[1] - 6 + a * 26, F[2] + (s[3] - .5) * 70); } fp.needsUpdate = true; flame.material.opacity = f * .9; flame.visible = f > .03;
      fireL.intensity = f * (9000 + 3000 * Math.sin(t * 9)) * (.3 + api.night);
    }
  };
  // Only the clouds, sun and tower arms change transform in this group.
  W.traverse(o => {
    if (o === clouds || o === sunS || towers.includes(o.parent)) return;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  setScene('day');
  return api;
}
