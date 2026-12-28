// HDR buffer, bloom and filmic curve, plus the mission maths, from the NX Cashio Flight Studio
import { THREE, TAU, clamp, lerp, sstep } from './kit.js';
// on while the main picture is drawn: lit screen skin marks itself in alpha so the corner shading skips it
export const GLOWA = { value: 0 };
export const makePost = renderer => { try { if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return null;
  const HF = THREE.HalfFloatType, dt = () => { const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; return d; }, rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4, depthTexture: dt() }), mk = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o }), A = mk(), B = mk(), O = mk(), O2 = mk(); let V = null;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const bright = sm('uniform sampler2D t; uniform float th; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, vec3(24.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .9, l), 1.); }', { t: { value: null }, th: { value: 1.85 } });
  const blur = sm('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
  // contact shading: how much nearby surface blocks the light, from the depth picture
  const DW = 'uniform sampler2D tD; uniform float lf; uniform vec4 pj; uniform vec2 px; float W(vec2 u){ return exp2(texture2D(tD, u).r * lf) - 1.; } vec3 P(vec2 q){ vec2 u = (floor(q / px + .01) + .5) * px; float w = W(u); vec2 n = u * 2. - 1.; return vec3((n + pj.zw) / pj.xy * w, -w); }';
  const pU = { tD: { value: null }, lf: { value: 15.87 }, pj: { value: new THREE.Vector4(1, 1, 0, 0) }, px: { value: new THREE.Vector2() } };
  // corner shading. Angles under about 11 degrees do not count, or the flat facets of a round knee leave dark cuts
  const aoM = sm(DW + `uniform float R; varying vec2 vUv;
void main(){ vec3 p = P(vUv); float w = -p.z; if (w > 90.) { gl_FragColor = vec4(1., w, 0., 1.); return; } vec3 l = p - P(vUv - vec2(px.x, 0.)), r = P(vUv + vec2(px.x, 0.)) - p, d = p - P(vUv - vec2(0., px.y)), u = P(vUv + vec2(0., px.y)) - p; vec3 dx = abs(l.z) < abs(r.z) ? l : r, dy = abs(d.z) < abs(u.z) ? d : u, n = normalize(cross(dx, dy));
 float rr = min(R * pj.y * .5 / w, .16), s = 0., a0 = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) * 6.2832; vec2 asp = vec2(px.x / px.y, 1.); float R2 = R * R;
 for (int i = 0; i < 14; i++) { float k = (float(i) + .6) / 14.; float a = a0 + float(i) * 2.39996; vec3 v = P(vUv + vec2(cos(a), sin(a)) * asp * rr * k * k) - p; float q = dot(v, v), f = max(R2 - q, 0.); s += f * f * f * max((dot(v, n) - .002 - .0012 * w - .2 * sqrt(q)) / (q + .0004), 0.); }
 float ao = exp(-s * 7.5 / (R2 * R2 * R2) * R / 14.); gl_FragColor = vec4(mix(ao, 1., smoothstep(45., 90., w)), w, 0., 1.); }`, { ...pU, R: { value: .55 } });
  const aoB = sm('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); float s = c.r, n = 1.; for (int i = 1; i < 4; i++) for (int j = -1; j < 2; j += 2) { vec4 q = texture2D(t, vUv + d * float(i * j)); float k = max(0., 1. - abs(q.g - c.g) / (.006 * c.g + .012)) * (1. - float(i) * .2); s += q.r * k; n += k; } gl_FragColor = vec4(s / n, c.g, 0., 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
  // autopilot vision: the world as clean shapes and lines
  const vis = sm(DW + `uniform sampler2D t; uniform float dk; varying vec2 vUv;
void main(){ vec3 c = texture2D(t, vUv).rgb; float w = W(vUv), l = dot(c, vec3(.3, .6, .1)); l = l / (l + .55); float wl = W(vUv - vec2(px.x, 0.)), wr = W(vUv + vec2(px.x, 0.)), wd = W(vUv - vec2(0., px.y)), wu = W(vUv + vec2(0., px.y)); float e = abs(wl + wr - 2. * w) + abs(wd + wu - 2. * w); e = smoothstep(.006, .03, e / max(w, 1.)); float l2 = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? px.x : 0., i < 2 ? 0. : px.y) * (i % 2 == 0 ? 1.3 : -1.3); vec3 q = texture2D(t, vUv + o).rgb; float m = dot(q, vec3(.3, .6, .1)); l2 += abs(m / (m + .55) - l); } float f = 1. - exp(-w / 1500.); l2 = smoothstep(.1, .32, l2) * (1. - f);
 vec3 lo = mix(vec3(.5, .525, .56), vec3(.018, .024, .034), dk), hi = mix(vec3(.93, .94, .955), vec3(.085, .1, .125), dk), fg = mix(vec3(.8, .82, .845), vec3(.03, .038, .052), dk), ln = mix(vec3(.2, .23, .28), vec3(.42, .56, .74), dk); vec3 o = mix(lo, hi, smoothstep(.12, .62, l)); o = mix(o, ln, max(e * .75, l2 * .6)); o = mix(o, fg, w > 40000. ? 1. : f); gl_FragColor = vec4(o, 1.); }`, { ...pU, t: { value: null }, dk: { value: 1 } });
  // lens blur: things off the focus distance spread into soft discs
  const dofM = sm(DW + `uniform sampler2D t; uniform float fd, ap, as; varying vec2 vUv; float co(float w){ return min(ap * abs(w - fd) / w, ap * 1.25) * (1. - smoothstep(14., 21., w)); }
void main(){ float w0 = W(vUv), c0 = co(w0), mx = ap * 1.25; vec3 s = min(texture2D(t, vUv).rgb, vec3(10.)); float n = 1.; for (int i = 0; i < 36; i++) { float k = (float(i) + .5) / 36., r = sqrt(k) * mx, a = float(i) * 2.39996; vec2 u = vUv + vec2(cos(a) * r / as, sin(a) * r); float w = W(u), c = co(w); if (w > w0) c = min(c, c0 * 2.); float m = smoothstep(r - mx * .12, r + mx * .12, c); s += mix(s / n, min(texture2D(t, u).rgb, vec3(10.)), m); n += 1.; } gl_FragColor = vec4(s / n, c0 / mx); }`, { ...pU, t: { value: null }, fd: { value: 8 }, ap: { value: 0 }, as: { value: 1 } }); let DF = null;
  const fin = sm(DW + `uniform sampler2D t, bl, ao, df; uniform vec2 as2; uniform float ex, st, vg, ak, gr, dk; varying vec2 vUv;
vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float d = .24; float np = 1. - d * d / (p + d - .76); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), g); }
// the corner shading is worked out at half size. Each pixel takes it from the neighbors that lie at its own distance, so no bright line is left along the edge of a near thing
float aoU(){ float w = W(vUv), s = 0., n = 0.; vec2 p = vUv / as2 - .5, f = fract(p), b = (floor(p) + .5) * as2; for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 1 || i == 3 ? 1. : 0., i > 1 ? 1. : 0.), g = mix(1. - f, f, o); vec4 q = texture2D(ao, b + o * as2); float k = (g.x * g.y + .004) * exp2(-min(24., abs(q.g - w) / max(w, 1e-3) * 260.)) + 1e-9; s += q.r * k; n += k; } return s / n; }
void main(){ vec4 t4 = texture2D(t, vUv); vec3 c = t4.rgb; if (dk > 0.) { vec4 d = texture2D(df, vUv); c = mix(c, d.rgb, smoothstep(.1, .42, d.a) * dk); } float a = ak > 0. ? mix(1., aoU(), ak * clamp(t4.a, 0., 1.)) : 1.; float lum = dot(c, vec3(.2126, .7152, .0722)); vec3 al = max(c, vec3(0.)) * .8; al *= min(1., .6 / max(max(al.r, max(al.g, al.b)), 1e-4)); vec3 ab = max(vec3(a), ((a * (2.0404 * al - .3324) + (-4.7951 * al + .6417)) * a + (2.7552 * al + .6903)) * a); c *= mix(ab, vec3(1.), smoothstep(1.6, 3.5, lum)); c += texture2D(bl, vUv).rgb * st; vec2 q = vUv - .5; c *= 1. - vg * dot(q, q); c = neutral(c * ex * .82);
 c = clamp(c, 0., 1.); float l = dot(c, vec3(.2126, .7152, .0722)); c = clamp(mix(vec3(l), c, 1.07), 0., 1.); c = mix(c, c * c * (3. - 2. * c), .3);
 c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * gr; gl_FragColor = vec4(c, 1.); }`, { ...pU, as2: { value: new THREE.Vector2(1, 1) }, t: { value: null }, bl: { value: null }, ao: { value: null }, df: { value: null }, dk: { value: 0 }, ak: { value: 1 }, gr: { value: .012 }, ex: { value: 1 }, st: { value: .42 }, vg: { value: .62 } });
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
  return { ao: true, rt, size(w, h) { for (const r of [rt, V]) r?.setSize(w, h); for (const r of [A, B]) r.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); DF?.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); for (const r of [O, O2]) r.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); },
    fin, bright, render(sc, cm, ex, v) { const R = renderer; R.setRenderTarget(rt); GLOWA.value = 1; R.render(sc, cm); GLOWA.value = 0; let src = rt; pU.tD.value = rt.depthTexture; pU.lf.value = Math.log2(cm.far + 1); const e = cm.projectionMatrix.elements; pU.pj.value.set(e[0], e[5], e[8], e[9]); pU.px.value.set(1 / rt.width, 1 / rt.height);
      if (v) { V ??= new THREE.WebGLRenderTarget(rt.width, rt.height, { type: HF, samples: 4, depthTexture: dt() }); vis.uniforms.t.value = rt.texture; vis.uniforms.dk.value = v.dark; const ac = R.autoClear; R.setRenderTarget(V); R.clear(); pass(vis, V); R.autoClear = false; const bg = sc.background; sc.background = null; v.on(); R.render(sc, cm); v.off(); sc.background = bg; R.autoClear = ac; src = V; pU.tD.value = V.depthTexture; }
      aoM.uniforms.R.value = this.aoR || .55; const ak = this.ao && !v ? fin.uniforms.ak.value = this.k ?? 1 : fin.uniforms.ak.value = 0; if (ak) { pass(aoM, O); aoB.uniforms.t.value = O.texture; aoB.uniforms.d.value.set(1.2 / O.width, 0); pass(aoB, O2); aoB.uniforms.t.value = O2.texture; aoB.uniforms.d.value.set(0, 1.2 / O.height); pass(aoB, O); } fin.uniforms.ao.value = O.texture; fin.uniforms.as2.value.set(1 / O.width, 1 / O.height);
      const dk = v ? 0 : this.dof || 0; fin.uniforms.dk.value = dk > 1e-4 ? 1 : 0; if (dk > 1e-4) { DF ??= mk(); if (DF.width !== rt.width >> 1 || DF.height !== rt.height >> 1) DF.setSize(Math.max(2, rt.width >> 1), Math.max(2, rt.height >> 1)); const u = dofM.uniforms; u.t.value = src.texture; u.fd.value = this.focus || 8; u.ap.value = dk; u.as.value = rt.width / rt.height; pass(dofM, DF); fin.uniforms.df.value = DF.texture; }
      bright.uniforms.t.value = src.texture; pass(bright, A);
      for (const r of [1, 2.3, 4]) { blur.uniforms.t.value = A.texture; blur.uniforms.d.value.set(r / A.width, 0); pass(blur, B); blur.uniforms.t.value = B.texture; blur.uniforms.d.value.set(0, r / A.height); pass(blur, A); }
      fin.uniforms.t.value = src.texture; fin.uniforms.bl.value = A.texture; fin.uniforms.ex.value = ex; pass(fin, null); } };
} catch (e) { return null; } };
function pchip(pts) {
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]); if (n === 1) return () => y[0];
  const h = [], dl = []; for (let i = 0; i < n - 1; i++) { h[i] = (x[i + 1] - x[i]) || 1e-6; dl[i] = (y[i + 1] - y[i]) / h[i]; }
  const m = new Array(n).fill(0); for (let i = 1; i < n - 1; i++) if (dl[i - 1] * dl[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]); }
  return t => { if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; let i = 0; while (x[i + 1] < t) i++; const s = (t - x[i]) / h[i], s2 = s * s, s3 = s2 * s; return y[i] * (2 * s3 - 3 * s2 + 1) + h[i] * m[i] * (s3 - 2 * s2 + s) + y[i + 1] * (3 * s2 - 2 * s3) + h[i] * m[i + 1] * (s3 - s2); };
}
export function compile(keys) {
  const ch = {}, ph = [];
  for (const k of keys) { if (k.ph) ph.push({ t: k.t, n: k.ph, say: k.say || '' }); for (const n in k) { if (n === 't' || n === 'ph' || n === 'say') continue; if (n === 'p') ['px', 'py', 'pz'].forEach((c, i) => (ch[c] ??= []).push([k.t, k.p[i]])); else (ch[n] ??= []).push([k.t, k[n]]); } }
  const S = {}; for (const n in ch) { ch[n].sort((a, b) => a[0] - b[0]); S[n] = pchip(ch[n]); }
  ph.sort((a, b) => a.t - b.t); return { ph, get: (n, t, d = 0) => S[n] ? S[n](t) : d };
}
export function headings(C, T) {
  const dt = .1, n = Math.ceil(T / dt) + 2, h = new Float64Array(n).fill(NaN); let last = null;
  for (let i = 0; i < n; i++) { const t = i * dt, vx = C.get('px', t + .05) - C.get('px', t - .05), vz = C.get('pz', t + .05) - C.get('pz', t - .05); if (Math.hypot(vx, vz) > .12) { let a = Math.atan2(-vz, vx); if (last !== null) { while (a - last > Math.PI) a -= TAU; while (a - last < -Math.PI) a += TAU; } h[i] = last = a; } }
  let i = 0; while (i < n) { if (!isNaN(h[i])) { i++; continue; } let j = i; while (j < n && isNaN(h[j])) j++; const a = i > 0 ? h[i - 1] : (j < n ? h[j] : 0), b = j < n ? h[j] : a; for (let k = i; k < j; k++) h[k] = lerp(a, b, sstep(.55, 1, (k - i + 1) / (j - i + 1))); i = j; }
  for (let pass = 0; pass < 2; pass++) { const c = h.slice(); for (let k = 0; k < n; k++) { let s = 0, w = 0; for (let d = -5; d <= 5; d++) { const q = c[clamp(k + d, 0, n - 1)]; s += q; w++; } h[k] = s / w; } }
  return t => { const f = clamp(t / dt, 0, n - 1.001), k = Math.floor(f); return lerp(h[k], h[k + 1], f - k); };
}
export function hop(o) {
  const T = s => o.t0 + s, f = o.from, d = o.to, H = o.hov || 24, k = [], n = o.via.length, D = o.dur;
  k.push({ t: T(0), p: f, th: 0, kt: 0, ft: f[1] * 3.28, pw: .1, lift: .15, cfg: 0, g: 0, ph: o.n1 || 'Lift off', say: o.sUp });
  k.push({ t: T(3), lift: 1, pw: 1 }, { t: T(3.5), p: f, ft: f[1] * 3.28 }, { t: T(10), p: [f[0], f[1] + H, f[2]], ft: (f[1] + H) * 3.28, kt: 0, th: 0 }, { t: T(11), lift: 1, pw: 1 });
  k.push({ t: T(10.5), ph: 'Transition', say: o.sTrans, cfg: 0 }, { t: T(13), g: 1, th: -4 }, { t: T(17), cfg: 1, lift: o.liftCruise ?? 0, th: 1, pw: .8 });
  o.via.forEach((v, i) => k.push({ t: T(12 + (i + 1) * D / (n + 1)), p: v }));
  k.push({ t: T(18), kt: o.kt * .7 }, { t: T(22), kt: o.kt, ft: o.ft, ph: 'Cruise', say: o.sCruise, pw: .7 }, { t: T(D + 2), kt: o.kt, ft: o.ft, pw: .7, cfg: 1, lift: o.liftCruise ?? 0 });
  k.push({ t: T(D + 4), ph: 'Transition back', say: o.sBack, th: 5, g: 1 }, { t: T(D + 9), lift: 1, cfg: 0, g: 0, pw: .9 });
  k.push({ t: T(D + 12), p: [d[0], d[1] + H, d[2]], kt: 0, ft: (d[1] + H) * 3.28, th: 0, ph: 'Vertical landing', say: o.sDown });
  k.push({ t: T(D + 20), p: d, ft: d[1] * 3.28, pw: .8, lift: 1 }, { t: T(D + 23), lift: .12, pw: .08 });
  k.fx = [{ t: T(2), p: [f[0], f[1] + .4, f[2]], dur: 7, r: 13, rise: 3, size: 9 }, { t: T(D + 15), p: [d[0], d[1] + .4, d[2]], dur: 6, r: 13, rise: 3, size: 9 }];
  return [k, o.t0 + D + 23];
}
export function circuit(o) {
  const T = s => o.t0 + s, xl = o.x0 + o.roll, A = o.alt, L = o.tr, k = [];
  k.push({ t: T(0), p: [o.x0, 0, 0], th: 0, kt: 0, ft: 0, pw: .12, g: 0, ph: 'Takeoff roll', say: o.sRoll });
  k.push({ t: T(1.2), pw: 1 }, { t: T(L), p: [xl, 0, 0], th: 0, kt: o.vr, ft: 0 });
  k.push({ t: T(L + 2.2), th: o.rot, ph: 'Climb', say: o.sClimb }, { t: T(L + 5), p: [xl + 300, 42, 0], g: 0 }, { t: T(L + 8), g: 1 });
  k.push({ t: T(L + 13), p: [Math.max(xl + 900, 1500), A * .5, 160] }, { t: T(L + 21), p: [2350, A * .85, 950], th: o.rot * .7, pw: 1 });
  k.push({ t: T(L + 29), p: [1750, A, 1880], th: 2, kt: o.kt, ft: o.ft, pw: .72, ph: 'Cruise', say: o.sCruise });
  k.push({ t: T(L + 39), p: [0, A, 2150] }, { t: T(L + 47), kt: o.kt, ft: o.ft, th: 2, pw: .72 });
  k.push({ t: T(L + 49), p: [-1700, A * .9, 1780], th: -3, pw: .3, ph: 'Descent', say: o.sDesc });
  k.push({ t: T(L + 57), p: [-2550, A * .55, 850] }, { t: T(L + 64), p: [-2100, A * .27, 70], g: 1 });
  k.push({ t: T(L + 66), g: 0, ph: 'Approach', say: o.sApp }, { t: T(L + 70), p: [-1400, A * .11, 0], kt: o.vapp, th: 1, pw: .42 });
  k.push({ t: T(L + 76), p: [o.xtd - 270, 15, 0], th: 3 }, { t: T(L + 80), p: [o.xtd, 0, 0], th: o.flare ?? 5, kt: o.vtd, ft: 0, pw: .1, ph: 'Landing', say: o.sLand });
  k.push({ t: T(L + 82), th: 0 }, { t: T(L + 80 + o.ts), p: [o.xtd + o.lroll, 0, 0], kt: 0, pw: .05 });
  k.fx = [{ t: T(L + 80), p: [o.xtd + 6, .5, 0], dur: 1.4, r: 7, rise: 5, size: 8, snd: 'chirp' }];
  return [k, o.t0 + L + 80 + o.ts];
}
