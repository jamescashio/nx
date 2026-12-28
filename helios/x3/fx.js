// HDR buffer, bloom and filmic curve, plus the mission maths, from the NX Cashio Flight Studio
import { THREE, TAU, clamp, lerp, sstep } from './kit.js';
export const makePost = renderer => { try { if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return null;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), mk = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), A = mk(), B = mk();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const bright = sm('uniform sampler2D t; uniform float th; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, vec3(24.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .9, l), 1.); }', { t: { value: null }, th: { value: 1.85 } });
  const blur = sm('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
  const fin = sm(`uniform sampler2D t; uniform sampler2D bl; uniform float ex; uniform float st; uniform float vg; varying vec2 vUv;
vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float d = .24; float np = 1. - d * d / (p + d - .76); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), g); }
void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(bl, vUv).rgb * st; vec2 q = vUv - .5; c *= 1. - vg * dot(q, q); c = neutral(c * ex * .82);
 c = clamp(c, 0., 1.); float l = dot(c, vec3(.2126, .7152, .0722)); c = clamp(mix(vec3(l), c, 1.06), 0., 1.); c = mix(c, c * c * (3. - 2. * c), .28);
 c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, bl: { value: null }, ex: { value: 1 }, st: { value: .42 }, vg: { value: .62 } });
  return { size(w, h) { rt.setSize(w, h); A.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); B.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); },
    fin, bright, render(sc, cm, ex) { const R = renderer; R.setRenderTarget(rt); R.render(sc, cm); quad.material = bright; bright.uniforms.t.value = rt.texture; R.setRenderTarget(A); R.render(qs, qc);
      for (const r of [1, 2.3, 4]) { quad.material = blur; blur.uniforms.t.value = A.texture; blur.uniforms.d.value.set(r / A.width, 0); R.setRenderTarget(B); R.render(qs, qc); blur.uniforms.t.value = B.texture; blur.uniforms.d.value.set(0, r / A.height); R.setRenderTarget(A); R.render(qs, qc); }
      quad.material = fin; fin.uniforms.t.value = rt.texture; fin.uniforms.bl.value = A.texture; fin.uniforms.ex.value = ex; R.setRenderTarget(null); R.render(qs, qc); } };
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
