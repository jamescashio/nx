// The live 3D flight line for the NX Cashio Aeronautics Lab. Seven aircraft, drawn from the labs' own models, on a wet ramp under a sky that moves through one night.
// The page reads the same without this file: it only starts when the browser has a graphics card and motion is on.
import * as T from './talos/three.module.min.js';

const { sin, cos, min, max, abs, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const V3 = (x, y, z) => new T.Vector3(x, y, z), hex = h => new T.Color(h);

// ---------- models ----------
// Each file holds packed numbers: positions, normals, light, colours and triangles, stored as differences and squeezed.
async function unpack(b64) { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
const PAL = 512;
function decode(d, raw) {
  const n = d.nv; let o = 0; const un = (by, bits) => { const a = new Int32Array(n), m = 1 << bits; let v = 0; for (let i = 0; i < n; i++) { let z = 0; for (let k = 0; k < by; k++) z |= raw[o + k * n + i] << 8 * k; v += z & 1 ? -(z + 1) / 2 : z / 2; v = ((v % m) + m) % m; a[i] = v; } o += by * n; return a; };
  const sg = v => (v > 127 ? v - 256 : v) / 127, x = un(2, 16), y = un(2, 16), z = un(2, 16), ox = un(1, 8), oy = un(1, 8), ao = un(1, 8), mi = un(2, 16), cr = un(1, 8), cg = un(1, 8), cb = un(1, 8), u = un(2, 16), v = un(2, 16);
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), ex = new Float32Array(n * 2), col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { pos[i * 3] = d.lo[0] + x[i] * d.sc; pos[i * 3 + 1] = d.lo[1] + y[i] * d.sc; pos[i * 3 + 2] = d.lo[2] + z[i] * d.sc; let a = sg(ox[i]), b = sg(oy[i]), c = 1 - abs(a) - abs(b); if (c < 0) { const t = a; a = (1 - abs(b)) * (a >= 0 ? 1 : -1); b = (1 - abs(t)) * (b >= 0 ? 1 : -1); } const l = 127 / Math.hypot(a, b, c); nor[i * 4] = a * l; nor[i * 4 + 1] = b * l; nor[i * 4 + 2] = c * l; uv[i * 2] = u[i]; uv[i * 2 + 1] = v[i]; ex[i * 2] = ao[i] / 255; ex[i * 2 + 1] = mi[i]; col[i * 4] = cr[i]; col[i * 4 + 1] = cg[i]; col[i * 4 + 2] = cb[i]; }
  const ni = d.ni, ix = new Uint32Array(ni); let hi = -1; for (let i = 0; i < ni; i++) { const q = raw[o + i] | raw[o + ni + i] << 8 | raw[o + 2 * ni + i] << 16; ix[i] = hi + 1 - q; if (ix[i] > hi) hi = ix[i]; }
  return { pos, nor, uv, ex, col, ix };
}
const sRGB = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
function palette(p) { const w = 256, a = new Uint8Array(w * 4 * 4); p.forEach((m, i) => { const [er, eg, eb, ro, me, op, ba, cc] = m; a.set([0, 0, 0, op * 255], i * 4); a.set([ro * 255, me * 255, cc * 255, ba * 255], (w + i) * 4); a.set([sRGB(min(1, er)) * 255, sRGB(min(1, eg)) * 255, sRGB(min(1, eb)) * 255, 255], (w * 2 + i) * 4); }); const t = new T.DataTexture(a, w, 4); t.needsUpdate = true; return t; }
const U = { t: { value: 0 }, glow: { value: 1 }, nite: { value: 0 } };
function material(kind, pal, atlas) {
  const SO = kind === 'solid' || kind === 'sheet';
  const m = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 1, metalness: 1, clearcoat: SO ? 1 : 0, clearcoatRoughness: .06, transparent: !SO, depthWrite: SO, side: kind === 'solid' || kind === 'glass' ? T.FrontSide : T.DoubleSide, envMapIntensity: kind === 'glass' ? 1.5 : 1 });
  if (kind === 'decal') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  m.onBeforeCompile = s => {
    s.uniforms.uPal = { value: pal }; s.uniforms.uAt = { value: atlas }; s.uniforms.uGlow = U.glow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ex;attribute vec2 at;attribute vec3 tint;varying vec3 vT;flat varying float vM;varying float vAo;varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=ex.y;vAo=ex.x;vAt=at;vT=tint;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPal,uAt;uniform float uGlow;varying vec3 vT;flat varying float vM;varying float vAo;varying vec2 vAt;vec4 pR,pE;')
      .replace('#include <map_fragment>', `int mI=int(vM+.5);vec4 pC=texelFetch(uPal,ivec2(mI,0),0);pR=texelFetch(uPal,ivec2(mI,1),0);pE=texelFetch(uPal,ivec2(mI,2),0);vec4 tx=texture2D(uAt,vAt);diffuseColor.rgb*=pow(vT,vec3(2.2))*tx.rgb;pE.rgb=pow(pE.rgb,vec3(2.2))+diffuseColor.rgb*pR.a;${kind === 'decal' ? 'diffuseColor.a*=tx.a*pC.a;if(diffuseColor.a<.02)discard;' : kind === 'glass' ? 'diffuseColor.a*=pC.a*tx.a;' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(.045,pR.r);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pR.g;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pE.rgb*uGlow;')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n'+(SO?'material.clearcoat*=pR.b;':''))
      .replace('#include <aomap_fragment>', `float ao=mix(.10,1.,vAo);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=smoothstep(.0,.62,vAo);reflectedLight.directSpecular*=smoothstep(.1,.6,vAo);float sO=clamp(pow(saturate(dot(normal,normalize(vViewPosition)))+ao,1.6)-1.+ao,0.,1.);reflectedLight.indirectSpecular*=${kind === 'glass' ? '1.' : 'mix(.06,1.,sO*ao)'};\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=ao*ao;clearcoatSpecularDirect*=smoothstep(.1,.6,vAo);\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor=clamp(gl_FragColor,vec4(0.),vec4(24.));');
    if (kind === 'glass') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);diffuseColor.a=clamp(diffuseColor.a*.7+.05+fz*.55+.35*max(max(reflectedLight.indirectSpecular.r,reflectedLight.indirectSpecular.g),reflectedLight.indirectSpecular.b),0.,.92);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fleet-' + kind; return m;
}
const SPIN = { helios: [['x', 26, 'prop'], ['x', -26, 'prop'], ['x', 34, 'fan']], tyto: Array.from({ length: 6 }, (_, i) => ['x', i % 2 ? 24 : -24, 'fan']), talos: [['y', 9, 'rotor'], ['y', -9, 'rotor']], chiron: [['y', 9, 'rotor'], ['x', 26, 'prop'], ['x', -26, 'prop']], zephyr: [['x', 30, 'fan'], ['x', -30, 'fan']], orion: [['x', 14, 'prop'], ['x', 14, 'prop'], ['x', -14, 'prop']], truck: [] };
const FILE = { chiron: 'chiron-four-4' };
if (window.NX7) SPIN[NX7.k] = NX7.spin;
let blurTex; const blur = () => { if (blurTex) return blurTex; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const cg = g.createConicGradient(0, 128, 128); for (let i = 0; i <= 48; i++) cg.addColorStop(i / 48, `rgba(210,220,235,${.10 + .10 * (.5 + .5 * sin(i * 2.1)) * (.6 + .4 * cos(i * .9))})`); g.fillStyle = cg; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; const r = g.createRadialGradient(128, 128, 0, 128, 128, 126); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.2, 'rgba(0,0,0,.6)'); r.addColorStop(.7, 'rgba(0,0,0,.15)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return blurTex = new T.CanvasTexture(c); };
let half = false; export const lite = v => { half = v; };
const loadTex = u => new Promise((ok, no) => new T.TextureLoader().load(u, t => { if (half) { const i = t.image, c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c; } ok(t); }, undefined, no));
export async function craft(name, scale = 1) {
  const [d, atlas] = await (window.NX7?.k === name ? NX7.model().then(async ([d, w]) => [d, await loadTex(w)]) : Promise.all([fetch(`m/${FILE[name] || name}.json`).then(r => { if (!r.ok) throw new Error(name); return r.json(); }), loadTex(`m/${FILE[name] || name}.webp`)])), D = decode(d, await unpack(d.z)); d.z = null;
  atlas.flipY = false; atlas.colorSpace = T.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true; atlas.minFilter = T.LinearMipmapLinearFilter;
  const pal = palette(d.pal), M = { 0: material('solid', pal, atlas), 1: material('decal', pal, atlas), 2: material('glass', pal, atlas), 3: material('sheet', pal, atlas) }, root = new T.Group(), body = new T.Group(); root.add(body); body.scale.setScalar(scale); body.position.y = -d.box[0][1] * scale; root.name = name;
  const base = new T.BufferGeometry(); base.setAttribute('position', new T.BufferAttribute(D.pos, 3)); base.setAttribute('normal', new T.BufferAttribute(D.nor, 4, true)); base.setAttribute('at', new T.BufferAttribute(D.uv, 2, true)); base.setAttribute('tint', new T.BufferAttribute(D.col, 4, true)); base.setAttribute('ex', new T.BufferAttribute(D.ex, 2));
  const spins = SPIN[name].map((s, i) => { const m = new T.Matrix4().fromArray(d.spin[i]), p = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(); m.decompose(p, q, sc); const ax = V3(s[0] === 'x' ? 1 : 0, s[0] === 'y' ? 1 : 0, 0).applyQuaternion(q).normalize(), g = new T.Group(); g.position.copy(p); body.add(g); return { g, ax, w: s[1], kind: s[2], p, r: 0 }; });
  const bb = new T.Box3(V3(...d.box[0]), V3(...d.box[1])), sph = bb.getBoundingSphere(new T.Sphere());
  for (const [s, g, a, c] of d.groups) { const q = new T.BufferGeometry(); for (const k in base.attributes) q.setAttribute(k, base.attributes[k]); q.setIndex(new T.BufferAttribute(D.ix.subarray(a, a + c), 1)); q.boundingSphere = sph.clone(); q.boundingBox = bb; const m = new T.Mesh(q, M[g]); m.renderOrder = g === 2 ? 3 : g === 1 ? 1 : 0; if (s >= 0) { m.position.copy(spins[s].p).negate(); spins[s].g.add(m); for (let i = a; i < a + c; i += 7) { const v = D.ix[i], e = V3(D.pos[v * 3], D.pos[v * 3 + 1], D.pos[v * 3 + 2]).sub(spins[s].p); e.addScaledVector(spins[s].ax, -e.dot(spins[s].ax)); spins[s].r = max(spins[s].r, e.length()); } } else body.add(m); }
  for (const s of spins) { s.disc = new T.Mesh(new T.CircleGeometry(s.r * .99, 48), new T.MeshBasicMaterial({ map: blur(), transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0, toneMapped: true })); s.disc.quaternion.setFromUnitVectors(V3(0, 0, 1), s.ax); s.disc.renderOrder = 4; s.g.add(s.disc); }
  // wingtip lights sit on the outermost points of what does not turn
  let L = 0, R = 0, Tp = 0; const still = new Uint8Array(d.nv); for (const [s, , a, c] of d.groups) if (s < 0) for (let i = a; i < a + c; i++) still[D.ix[i]] = 1; L = R = Tp = still.indexOf(1); for (let i = 0; i < d.nv; i++) { if (!still[i]) continue; const z = D.pos[i * 3 + 2]; if (z < D.pos[L * 3 + 2]) L = i; if (z > D.pos[R * 3 + 2]) R = i; if (D.pos[i * 3 + 1] > D.pos[Tp * 3 + 1]) Tp = i; } const at = i => V3(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]);
  return { name, root, body, spins, box: bb, size: bb.getSize(V3()).multiplyScalar(scale), tips: [at(L), at(R), at(Tp)], power: 0, ang: 0, d };
}

// ---------- sky ----------
// five moments of one night; the scroll moves between them
const TIMES = [
  { hor: '#ff8f45', mid: '#66779a', zen: '#173a70', glow: '#ff9440', lit: '#c3a3a6', shd: '#465b8c', sun: [.16, .012, -1], sc: '#ffb070', si: 2.2, amb: .82, star: 0, gnd: '#101a2c', ex: 1.0, gk: 1.55 },
  { hor: '#d4694b', mid: '#5b4d78', zen: '#101f47', glow: '#ff7f45', lit: '#c4708a', shd: '#2b2f55', sun: [.2, -.03, -1], sc: '#ff9166', si: 1.1, amb: .62, star: .35, gnd: '#0c1424', ex: 1.12, gk: 1 },
  { hor: '#2f5f92', mid: '#17335f', zen: '#081329', glow: '#3d6fae', lit: '#2f5184', shd: '#0d1b3a', sun: [-.55, .42, -.72], sc: '#bcd2ff', si: 2.6, amb: .7, star: 1, gnd: '#0a1322', ex: 1.4, gk: 1 },
  { hor: '#ffb06a', mid: '#8fa0c4', zen: '#35619c', glow: '#ffd08a', lit: '#ffd9bd', shd: '#7e8db0', sun: [-.75, .07, -.7], sc: '#ffc48a', si: 2.6, amb: .95, star: 0, gnd: '#1a2538', ex: .98, gk: 1 },
  { hor: '#ffe2bd', mid: '#a9c6e8', zen: '#3f7cc4', glow: '#fff0cf', lit: '#ffffff', shd: '#b3c3dc', sun: [-.6, .32, -.75], sc: '#fff0da', si: 3.1, amb: 1.05, star: 0, gnd: '#26354c', ex: .92, gk: 1 } ].map(o => { for (const k of ['hor', 'mid', 'zen', 'glow', 'lit', 'shd', 'sc', 'gnd']) o[k] = hex(o[k]); o.sun = V3(...o.sun).normalize(); return o; });
const SKYU = { hor: { value: hex('#fff') }, mid: { value: hex('#fff') }, zen: { value: hex('#fff') }, glow: { value: hex('#fff') }, lit: { value: hex('#fff') }, shd: { value: hex('#fff') }, gnd: { value: hex('#000') }, sun: { value: V3(0, 0, -1) }, star: { value: 0 }, t: U.t, high: { value: 0 }, tree: { value: 1 }, gk: { value: 1 } };
const NOISE = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}';
const SKYF = `uniform vec3 hor,mid,zen,glow,lit,shd,gnd,sun;uniform float star,t,high,tree,gk;varying vec3 vD;${NOISE}
vec3 sky(vec3 d){float h=max(d.y,0.)*gk;vec3 c=mix(hor,mid,smoothstep(.0,.072,h));c=mix(c,zen,smoothstep(.045,.215,h));c*=mix(1.,.72,smoothstep(.3,.95,h));float s=max(dot(d,sun),0.);float az=max(dot(normalize(d.xz+1e-5),normalize(sun.xz)),0.);
c+=glow*(pow(s,26.)*.20+pow(s,240.)*.45)+hor*pow(az,5.)*exp(-h*17.)*.30;c+=glow*smoothstep(.99990,.99995,s)*2.2*step(0.,sun.y);
if(d.y>.004){vec2 q=d.xz/(d.y+.10);float w=fb(q*vec2(.42,1.9)+vec2(t*.004,0.)),k=fb(q*vec2(.9,4.4)+w*1.8-vec2(t*.006,0.));float m=smoothstep(.50,.90,k*.62+w*.5)*smoothstep(.012,.06,d.y)*.6;vec3 cl=mix(shd,lit,clamp(pow(az,2.)*.6*exp(-h*2.5)+smoothstep(.4,.9,k)*.55,0.,1.))+glow*pow(s,6.)*.35;c=mix(c,cl,m);
 if(star>.01){vec3 a=abs(d);vec2 g=d.xz/(1.+d.y)*170.;vec2 i=floor(g);float r=h2(i);vec2 f=fract(g)-.5-(vec2(h2(i+7.),h2(i+13.))-.5)*.7;float b=step(.955,r)*smoothstep(.13,.0,length(f))*(.35+.65*h2(i+3.));b*=.75+.25*sin(t*(1.+3.*r)+r*60.);c+=vec3(.85,.92,1.)*b*star*(1.-m)*smoothstep(.02,.25,d.y)*1.7;float mw=fb(q*vec2(1.1,.8)+4.)*smoothstep(.5,.0,abs(d.x*.8+d.y*.5-.25));c+=vec3(.16,.22,.36)*mw*star*.35*(1.-m);}}
return c;}`;
const SKYV = 'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
const skyMat = () => new T.ShaderMaterial({ uniforms: SKYU, vertexShader: SKYV, side: T.BackSide, depthWrite: false, depthTest: true, fragmentShader: SKYF + `
void main(){vec3 d=normalize(vD);vec3 c=sky(vec3(d.x,max(d.y,.0),d.z));float a=atan(d.z,d.x);float th=(.0045+.0040*n2(vec2(a*42.,1.))+.0022*n2(vec2(a*160.,3.))+.0012*n2(vec2(a*520.,8.)))*tree;vec3 tr=mix(gnd*.7,mid*.22,.4);
c=mix(c,tr,smoothstep(th+.0004,th-.0004,d.y)*tree);if(tree<.5&&d.y<0.){vec2 q=d.xz/(-d.y+.05);float w=fb(q*1.1+vec2(t*.05,0.));c=mix(c,mix(shd,lit,smoothstep(.3,.75,w)),smoothstep(.0,.30,-d.y));}
vec2 lc=vec2(a*900.,d.y*1400.);float lg=step(d.y,th*.6)*step(.0004,d.y)*step(.972,h2(floor(lc)))*smoothstep(.45,.1,length(fract(lc)-.5))*tree;c+=vec3(1.,.72,.38)*lg*1.3;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const envMat = () => new T.ShaderMaterial({ uniforms: SKYU, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKYF + `void main(){vec3 d=normalize(vD);vec3 c;if(d.y>0.){c=sky(d);c+=glow*pow(max(dot(d,sun),0.),160.)*5.;float st=smoothstep(.10,.0,abs(d.y-.62-.05*sin(atan(d.z,d.x)*2.)))*smoothstep(.2,.8,.5+.5*sin(atan(d.z,d.x)*3.+.6));c+=mix(vec3(.75,.85,1.),lit,.4)*st*1.15;}else{vec3 r=sky(vec3(d.x,-d.y,d.z));c=mix(r*.55,gnd*1.4,smoothstep(0.,.55,-d.y));}gl_FragColor=vec4(c,1.);}` });

// ---------- ramp ----------
const RAMP = { size: 460 };
function names(list) { const c = document.createElement('canvas'); c.width = 2048; c.height = 512 * Math.ceil(list.length / 2); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; list.forEach((n, i) => { g.save(); g.translate(1024 * (i % 2) + 512, 512 * (i >> 1) + 256); g.font = '600 200px Archivo, Helvetica, Arial, sans-serif'; if ('fontStretch' in g) g.fontStretch = 'expanded'; const w = g.measureText(n).width; g.scale(min(1, 940 / w), 1); g.fillText(n, 0, 0); g.restore(); }); const t = new T.CanvasTexture(c); t.anisotropy = 16; return t; }
function rampMat(refl, tm, ntex, nm) {
  const K = nm.length, fill = f => Array.from({ length: K }, f);
  return new T.ShaderMaterial({ transparent: false, uniforms: { ...SKYU, R: { value: refl }, TM: { value: tm }, N: { value: ntex }, nm: { value: nm }, na: { value: fill(() => 1) }, cs: { value: fill(() => new T.Vector4(0, 0, 1, 1)) }, ch: { value: fill(() => new T.Vector2(1, 0)) }, cam: { value: V3() }, amb: { value: 1 }, q: { value: 1 } },
    vertexShader: 'uniform mat4 TM;varying vec3 w;varying vec4 rp;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;rp=TM*p;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform vec3 hor,mid,zen,glow,lit,shd,gnd,sun,cam;uniform float t,star,high,tree,gk,amb,q;uniform sampler2D R,N;uniform vec4 nm[${K}],cs[${K}];uniform float na[${K}];uniform vec2 ch[${K}];varying vec3 w;varying vec4 rp;${NOISE}
float ln(float d,float e,float k){return smoothstep(e+k,e,abs(d));}
void main(){vec3 vv=cam-w;float D=length(vv);vec3 v=vv/D;float wt=smoothstep(.30,.62,fb(w.xz*.085+3.)*.8+.2*n2(w.xz*.9));float fw=max(fwidth(w.x),fwidth(w.z));
float g1=n2(w.xz*vec2(1.7,5.)+vec2(t*.35,t*.1)),g2=n2(w.xz*vec2(3.1,9.)-vec2(t*.22,t*.3));vec2 rip=(vec2(g1,g2)-.5)*mix(.011,.0042,wt)*(1.+6./(D+4.));
vec2 uv=rp.xy/rp.w+rip*vec2(.55,1.4);float sp=mix(.040,.010,wt);vec3 rf=vec3(0.);float ws=0.;for(int i=0;i<11;i++){float o=(float(i)-4.+g2)/5.5;float k=exp(-o*o*1.5);rf+=min(texture2D(R,clamp(uv+vec2((g2-.5)*.004*o,o*sp),.002,.998)).rgb,vec3(12.))*k;ws+=k;}rf/=ws;
float fr=.045+.955*pow(1.-max(v.y,0.),5.);fr=mix(fr*.50,min(1.,fr*.98+.10),wt);
float gr=n2(w.xz*7.)*.5+n2(w.xz*31.)*.5;vec3 a=mix(gnd*1.5,gnd*.62,wt)*(.78+.44*gr)*(1.+amb*.6)+hor*.012;
float jx=ln(mod(w.x+4.,16.)-8.,.02,fw*1.2+.01),jz=ln(mod(w.z+4.,16.)-8.,.02,fw*1.2+.01);a*=1.-.38*max(jx,jz)*smoothstep(90.,20.,D);
float ed=.75+.25*n2(w.xz*9.);float yl=ln(w.z-11.5-9.*sin(w.x*.021),.075,fw+.01)+ln(w.x+w.z*.55-52.,.075,fw+.01);vec3 pt=vec3(.62,.46,.14)*(.35+.9*amb);a=mix(a,pt*.55,clamp(yl,0.,1.)*ed*.75*smoothstep(150.,40.,D));
float nk=0.;for(int i=0;i<${K};i++){vec2 p=w.xz-nm[i].xy;float c=cos(nm[i].w),s=sin(nm[i].w);p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y)/nm[i].z;p.y/=1.9;if(abs(p.x)<.5&&abs(p.y)<.25){float f=float(i);vec2 u=vec2((p.x+.5)*.5+.5*mod(f,2.),1.-((p.y+.25)*2.+floor(f/2.))/${Math.ceil(K / 2)}.);nk=max(nk,texture2D(N,u).a*na[i]);}}
a=mix(a,vec3(.80,.84,.90)*(.30+.55*amb),nk*(.72+.2*gr));fr*=1.-nk*.45;
float sh=1.;for(int i=0;i<${K};i++){vec2 p=w.xz-cs[i].xy;p=vec2(ch[i].x*p.x-ch[i].y*p.y,ch[i].y*p.x+ch[i].x*p.y);float e=length(p/cs[i].zw);sh*=1.-.62*smoothstep(1.15,.15,e);}a*=sh;
rf=max(rf,vec3(0.));vec3 c=a+rf*fr*mix(.86,1.,wt);float fg=smoothstep(60.,230.,D);c=mix(c,mix(hor,mid,.35)*.62+gnd*.2,fg*.55);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
// ---------- small lights ----------
let gT; const glowTex = () => { if (gT) return gT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.09, 'rgba(255,255,255,.95)'); r.addColorStop(.2, 'rgba(255,255,255,.3)'); r.addColorStop(.5, 'rgba(255,255,255,.07)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return gT = new T.CanvasTexture(c); };
const lamp = (col, s) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.scale.setScalar(s); m.renderOrder = 6; return m; };
export { T, TIMES, SKYU, U, skyMat, envMat, rampMat, names, lamp, clamp, mix, ss, V3, RAMP };
