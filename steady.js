// cAshIo AI, steady loading. A browser shows "page unresponsive" when one piece of work keeps it busy for many seconds.
// In a 3D page that is almost always the graphics card preparing its programs while the page stands still and waits for it.
// This renderer never waits. It asks for the programs a few at a time, keeps the last picture up while the card works, and draws again
// when everything is ready. wait.js shows how far it is. Nothing else about three.js changes; the import map in index.html loads this file in its place.
// Switch it off for one picture that must be right now (a photo, a thumbnail): renderer.steady = false
import * as THREE from './talos/three.module.min.js';
export * from './talos/three.module.min.js';
const note = globalThis.__steady ||= {}, now = () => performance.now();
// automatic tests want every picture at once
const quiet = !!navigator.webdriver && !globalThis.__steadyTest;
// pages that draw only when their frame changes size are woken by watching that frame anew
const watch = []; if (!quiet && globalThis.ResizeObserver) { const P = ResizeObserver.prototype, was = P.observe; P.observe = function (el, o) { if (!watch.some(w => w[0] === this && w[1] === el)) watch.push([this, el, o]); return was.call(this, el, o); }; for (const k of ['unobserve', 'disconnect']) { const f = P[k]; P[k] = function (el) { if (!this.__again) for (let i = watch.length; i--;) if (watch[i][0] === this && (k === 'disconnect' || watch[i][1] === el)) watch.splice(i, 1); return f.call(this, el); }; } }
const drawn = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
const maps = m => { const T = []; for (const k in m) { const t = m[k]; if (t?.isTexture) T.push(t); } if (m.uniforms) for (const k in m.uniforms) { const t = m.uniforms[k]?.value; if (t?.isTexture) T.push(t); } return T; };
// glass seen from both sides changes its own version on every frame, so there the version means nothing
const ver = m => m.transparent && m.side === THREE.DoubleSide && m.forceSinglePass === false ? -1 : m.version;
// which version of a material a mesh needs: everything about the mesh that changes the program. Shapes that bend (morphs) count by how many they have
const code = (o, i) => { const g = o.geometry, A = g?.attributes, M = g?.morphAttributes, n = M ? (M.position || M.normal || M.color)?.length || 0 : 0; return i * 65536 + Math.min(n, 63) * 1024 + (o.isInstancedMesh ? 1 : 0) + (o.isSkinnedMesh ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (A?.color ? 8 : 0) + (o.instanceColor ? 16 : 0) + (o.isPoints || o.isLine || o.isSprite ? 32 : 0) + (M?.normal ? 64 : 0) + (A?.color?.itemSize === 4 ? 128 : 0) + (A?.tangent ? 256 : 0) + (o.morphTexture ? 512 : 0); };
export class WebGLRenderer extends THREE.WebGLRenderer {
  constructor(p) {
    super(p); this.debug.checkShaderErrors = false; this.steady = true;
    const R = this, raw = this.render, P = this.properties, can = !!this.getContext().getExtension('KHR_parallel_shader_compile');
    // a material is asked for once for each kind of mesh, set of lights and target. 1: asked, 2: ready
    const seen = new WeakMap(), keys = new Map(), pics = new WeakSet(), done = new WeakSet(), open = new Map(); let first = true, last = 0, total = 0, made = 0, busy = false; const owe = new Set();
    note.R = R; note.open = open; note.up = quiet;
    // learning a program's inputs is a question to the card. Asked one by one and early, it never adds up to a pause in the middle of a picture
    const know = q => { if (done.has(q)) return; done.add(q); try { q.getUniforms(); q.getAttributes(); } catch { } };
    const of = m => { const v = ver(m); let S = seen.get(m); if (!S || S.v !== v) { S = new Map(); S.v = v; seen.set(m, S); } return S; };
    let cast = false; const lit = {}, look = (s, c) => { const L = []; for (const k in lit) lit[k] = 0; cast = false; s.traverseVisible(o => { if (o.isLight) { if (o.layers.test(c.layers)) { if (o.castShadow && o.shadow && !o.shadow.map) cast = true; const k = o.type + (o.castShadow ? '+' : '') + (o.map ? 'm' : ''); lit[k] = (lit[k] || 0) + 1; } } else if (o.material && drawn(o) && o.layers.test(c.layers)) L.push(o); }); let k = ''; for (const q in lit) if (lit[q]) k += q + lit[q];
      const t = R.getRenderTarget(); k += `|${t ? t.texture.type + ':' + t.samples + ':' + (t.textures?.length || 1) : 'screen'}|${R.toneMapping}|${s.fog ? s.fog.isFogExp2 ? 2 : 1 : 0}|${s.environment ? 1 : 0}|${R.shadowMap.enabled ? R.shadowMap.type + 1 : 0}|${R.clippingPlanes?.length || 0}`; let i = keys.get(k); if (i === undefined) keys.set(k, i = keys.size); return [L, i]; };
    const sort = (L, i) => { let ask = null, wait = 0, held = null; const one = (o, m, id) => { if (!m || m.visible === false) return; const q = of(m).get(id); if (q === 2) return; (held ||= new Set()).add(o); if (q === 1) wait++; else (ask ||= []).push([o, m, id]); }; for (const o of L) { const id = code(o, i), M = o.material; if (Array.isArray(M)) for (const m of M) one(o, m, id); else one(o, M, id); } return [ask, wait, held]; };
    const feed = o => ({ traverse(f) { f(o); }, traverseVisible() { } });
    const say = () => note.tell?.(made, Math.max(total, made + open.size));
    // ask for as many as fit in a short moment. It happens inside the lab's own draw call, so lights, fog and target are exactly right
    const order = (Q, s, c, limit) => { const a = now(); for (const [o, m, id] of Q) { const S = of(m); if (S.has(id)) continue; try { R.compile(feed(o), c, s); } catch (e) { console.warn('steady', e); } of(m).set(id, 1); open.set(m.uuid + id, [m, id, 0]); if (now() - a > limit) return false; } return true; };
    // look every now and then whether the card is done, and send pictures up one by one
    async function follow() {
      if (busy) return; busy = true;
      while (open.size) {
        let a = now(); for (const [k, e] of open) { const [m, id] = e, g = P.get(m).programs; let ok = true;
          if (g) for (const q of g.values()) { if (can) { if (!q.isReady()) { ok = false; break; } if (!done.has(q)) { know(q); if (now() - a > 12) { await rest(); a = now(); } } } else if (!done.has(q)) { done.add(q); try { q.getUniforms(); } catch { } if (now() - a > 12) { await rest(); a = now(); } } }
          e[2] ||= now(); if (!ok && now() - e[2] < 60000) continue;
          for (const x of maps(m)) { if (pics.has(x) || x.isRenderTargetTexture || x.isDepthTexture || !x.image || !x.version) continue; pics.add(x); try { R.initTexture(x); } catch { } if (now() - a > 12) { await rest(); a = now(); } }
          of(m).set(id, 2); open.delete(k); made++; if (now() - a > 12) { say(); await rest(); a = now(); } }
        say(); if (open.size) await new Promise(r => setTimeout(r, 25));
        // a page that only draws when something changes needs a nudge
        if (owe.size && now() - last > 260) nudge();
      }
      busy = false; total = made = 0; setTimeout(() => { if (owe.size && now() - last > 120) nudge(); owe.clear(); setTimeout(() => { if (!open.size) note.done?.(); }, 500); }, 140);
    }
    const rest = () => new Promise(r => setTimeout(r, 0)), nudge = () => { last = now(); try { dispatchEvent(new Event('resize')); for (const [r, el, o] of [...watch]) if (el.contains?.(R.domElement)) { r.__again = 1; r.unobserve(el); r.__again = 0; r.observe(el, o); } } catch { } };
    // labs like to prepare every view they have before they open. Here that waits: the first picture comes first, and the rest is made behind it,
    // a few programs at a time, and never while the page is waiting for something you asked for
    const raw2 = this.compileAsync, todo = []; let going = false; const nap = ms => new Promise(r => setTimeout(r, ms));
    async function later() {
      if (going || first) return; going = true; await nap(1500); const met = new Set(), out = [], full = () => { for (let i = out.length; i--;) { const g = P.get(out[i][0]).programs; if (!g || now() - out[i][1] > 20000) out.splice(i, 1); else if ([...g.values()].every(q => q.isReady())) { for (const q of g.values()) know(q); out.splice(i, 1); } } return out.length; };
      while (todo.length) { const J = todo[0]; let rt = null; try { if (J.t) rt = new THREE.WebGLRenderTarget(4, 4, J.t); } catch { }
        for (let a = now(); J.L.length;) { const [o, m] = J.L.pop(), id = m.uuid + code(o, 0) + '|' + J.s.id + '|' + (J.t ? J.t.type + ':' + J.t.samples : 's') + '|' + ver(m); if (met.has(id)) continue; met.add(id);
          while (document.hidden || open.size || full() >= 2) { await nap(40); a = now(); }
          const n = R.info.programs.length, was = R.getRenderTarget(); try { R.setRenderTarget(rt); R.compile(feed(o), J.c, J.s); } catch { } finally { R.setRenderTarget(was); }
          if (R.info.programs.length > n) { out.push([m, now()]); await nap(30); a = now(); } else if (now() - a > 6) { await nap(16); a = now(); } }
        while (full()) await nap(60); rt?.dispose(); todo.shift(); J.ok(); }
      going = false;
    }
    this.compileAsync = function (s, c, target = null) {
      if (!R.steady || quiet) return raw2.call(R, s, c, target);
      const L = [], t = R.getRenderTarget(), x = t?.texture; s.traverse(o => { if (o.material && drawn(o)) for (const m of [].concat(o.material)) if (m) L.push([o, m]); }); L.reverse();
      const early = first, p = new Promise(ok => todo.push({ s: target || s, c, L, ok: () => ok(s), t: t && { type: x.type, format: x.format, colorSpace: x.colorSpace, samples: t.samples, depthBuffer: true } })); later();
      return early ? Promise.resolve(s) : p;
    };
    this.render = function (s, c) {
      const t = R.getRenderTarget(), once = t && (t.isWebGLCubeRenderTarget || t.texture?.mapping === THREE.CubeUVReflectionMapping);
      if (!R.steady || quiet || once || c.isArrayCamera || R.xr.isPresenting) return raw.call(R, s, c);
      const [L, i] = look(s, c), [ask, wait, held] = sort(L, i), at = s.id + '|' + i;
      // a picture that borrows the shadows of another one must not come before them
      const draw = () => { const H = R.shadowMap; if (cast && H.enabled && !H.autoUpdate && !H.needsUpdate) H.needsUpdate = true; return raw.call(R, s, c); };
      if (!held) { owe.delete(at); if (L.length > 1) { if (first) { first = false; note.up = true; note.first?.(); later(); } if (!open.size) note.done?.(); } return draw(); }
      last = now(); note.held = (note.held || 0) + 1; owe.add(at);
      if (ask) { if (s.isScene && s.matrixWorldAutoUpdate) s.updateMatrixWorld(); total = Math.max(total, made + open.size + new Set(ask.map(q => q[1].uuid + q[2])).size); order(ask, s, c, first ? 40 : 14); say(); follow(); }
      // a picture is already up and only a few parts are new: draw without them, they come in when they are ready
      if (!first && held.size < L.length * .5) { const K = [...held].map(o => [o.layers, o.layers.mask]); for (const k of K) k[0].mask = 0; try { return draw(); } finally { for (const k of K) k[0].mask = k[1]; } }
    };
  }
}
