// joins small pieces that share a parent and a material into one, so the graphics card gets fewer orders each frame
import { THREE } from './kit.js';
const flat = o => Object.entries(o).every(([, v]) => v == null || typeof v !== 'object' && typeof v !== 'function');
const same = L => L.every(m => m.position.equals(L[0].position) && m.quaternion.equals(L[0].quaternion) && m.scale.equals(L[0].scale));
function join(L, bake) {
  const g0 = L[0].geometry, names = Object.keys(g0.attributes), out = new THREE.BufferGeometry(); let nv = 0, ni = 0;
  for (const m of L) { const g = m.geometry, n = g.attributes.position.count; nv += n; ni += g.index ? g.index.count : n; }
  const A = names.map(k => new Float32Array(nv * g0.attributes[k].itemSize)), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0; const N = new THREE.Matrix3(), p = new THREE.Vector3();
  for (const m of L) {
    m.updateMatrix(); const g = m.geometry, n = g.attributes.position.count, flip = bake && m.matrix.determinant() < 0; N.getNormalMatrix(m.matrix);
    names.forEach((k, j) => { const q = g.attributes[k], s = q.itemSize, a = A[j], o = v0 * s; if (q.array instanceof Float32Array && !q.isInterleavedBufferAttribute) a.set(q.array.subarray(0, n * s), o); else for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) a[o + i * s + c] = q.getComponent(i, c); if (!bake) return; if (k === 'position') for (let i = o; i < o + n * 3; i += 3) p.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(m.matrix).toArray(a, i); else if (k === 'normal') for (let i = o; i < o + n * 3; i += 3) p.set(a[i], a[i + 1], a[i + 2]).applyMatrix3(N).normalize().toArray(a, i); });
    const c = g.index ? g.index.count : n; for (let i = 0; i < c; i += 3) { 
      const index = g.index;
      I[i0++] = v0 + (index ? index.getX(i) : i);
      I[i0++] = v0 + (index ? index.getX(i + (flip ? 2 : 1)) : i + (flip ? 2 : 1));
      I[i0++] = v0 + (index ? index.getX(i + (flip ? 1 : 2)) : i + (flip ? 1 : 2));
    } v0 += n;
  }
  names.forEach((k, j) => out.setAttribute(k, new THREE.BufferAttribute(A[j], g0.attributes[k].itemSize))); out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}
// skins are painted by where they sit on the aircraft, so their own coordinates are never changed
// keep: pieces something else moves or hides. lists: arrays where a joined piece takes the place of the old ones
export function batch(root, { keep = new Set(), lists = [] } = {}) {
  const ids = new Map(), id = o => { if (!o) return 0; if (!ids.has(o)) ids.set(o, ids.size + 1); return ids.get(o); }, own = new Map(), gone = new Map(); let a = 0, b = 0;
  lists.forEach((l, i) => { for (const m of l) own.set(m, (own.get(m) || '') + i + ','); });
  const ok = m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !m.isBatchedMesh && !m.children.length && !keep.has(m) && !Array.isArray(m.material) && !m.material.transparent && m.matrixAutoUpdate && !Object.keys(m.geometry.morphAttributes).length && m.geometry.drawRange.count === Infinity && m.geometry.drawRange.start === 0 && m.geometry.attributes.position && !m.geometry.attributes.tangent && flat(m.userData) && !Object.hasOwn(m, 'onBeforeRender') && !Object.hasOwn(m, 'onAfterRender');
  const key = m => [id(m.material), m.visible, m.castShadow, m.receiveShadow, m.renderOrder, m.frustumCulled, m.layers.mask, id(m.customDepthMaterial), m.userData.kind === 'skin' || m.geometry.attributes.pn ? [...m.position, ...m.quaternion, ...m.scale].join() : '', JSON.stringify(m.userData), own.get(m) || '', Object.entries(m.geometry.attributes).map(([k, q]) => k + q.itemSize).join()].join('|');
  const walk = o => { for (const c of [...o.children]) walk(c); const K = new Map(); for (const c of o.children) if (c.isMesh) { a++; if (ok(c)) { const k = key(c); K.has(k) ? K.get(k).push(c) : K.set(k, [c]); } else b++; }
    for (const L of K.values()) { b++; if (L.length < 2) continue; const s = L[0], one = same(L), m = new THREE.Mesh(join(L, !one), s.material); if (one) { m.position.copy(s.position); m.quaternion.copy(s.quaternion); m.scale.copy(s.scale); } for (const k of ['visible', 'castShadow', 'receiveShadow', 'renderOrder', 'frustumCulled']) m[k] = s[k]; m.layers.mask = s.layers.mask; if (s.customDepthMaterial) m.customDepthMaterial = s.customDepthMaterial; Object.assign(m.userData, s.userData); m.name = s.name; for (const q of L) { o.remove(q); gone.set(q, m); } o.add(m); } };
  walk(root); for (const l of lists) { const n = [...new Set([...l].map(m => gone.get(m) || m))]; l.length = 0; l.push(...n); } return { from: a, to: b, gone };
}

// Bolts, clips and latches. Layer 1 holds parts under 28 mm (1.1 in) across, layer 2 parts under 12 cm (4.7 in). The floor's reflection leaves both out,
// the smallest never cast a shadow, and each layer is skipped once the camera is so far off that its biggest part is under two dots wide. Lamps stay.
export const FINE = [0, .014, .06];
export function fine(root) {
  root.updateMatrixWorld(true); const s = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.kind === 'fx' || o.userData.kind === 'skin' || Array.isArray(o.material) || o.material.transparent) return; const e = o.material.emissive; if (e && o.material.emissiveIntensity > 0 && e.r + e.g + e.b > .02) return;
    const g = o.geometry; if (!g.attributes.position) return; g.boundingSphere || g.computeBoundingSphere(); s.setFromMatrixScale(o.matrixWorld); if (o.matrixWorld.determinant() < 0) s.x = -s.x; const r = g.boundingSphere.radius * Math.max(1, s.x, s.y, s.z), L = r < FINE[1] ? 1 : r < FINE[2] ? 2 : 0; if (L) { o.layers.set(L); if (L === 1) o.castShadow = false; } });
}

// Separate sections slide apart in the exploded view. When they are assembled,
// their fixed fittings can share one draw per material, layer and shadow state.
// Keep the original tree intact for moving joints, cutaways and close views.
export function assembled(root, sections) {
  const copies = new THREE.Group(), sources = new Map(), frames = [];
  function collect(parent, base, ancestor) {
    if (!parent.visible || parent.renderOrder || parent.isMesh) return;
    parent.updateMatrix();
    const matrix = new THREE.Matrix4().multiplyMatrices(base, parent.matrix);
    const frame = {
      parent, ancestor, p: parent.position.clone(), q: parent.quaternion.clone(),
      s: parent.scale.clone(), ready: true
    };
    frames.push(frame);
    for (const o of parent.children) {
      if (o.isGroup) { collect(o, matrix, frame); continue; }
      // build() froze only unreferenced leaves. Do not include effects, skins
      // using local coordinates, internal parts or meshes with private callbacks.
      if (!o.isMesh || o.matrixAutoUpdate || !o.visible || o.isInstancedMesh ||
          o.isSkinnedMesh || o.children.length || o.name || o.customDepthMaterial ||
          Object.keys(o.userData).length || o.geometry.attributes.pn || Array.isArray(o.material) ||
          o.material.transparent || o.material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ||
          Object.hasOwn(o, 'onBeforeRender') || Object.hasOwn(o, 'onAfterRender')) continue;
      const copy = new THREE.Mesh(o.geometry, o.material);
      copy.matrix.multiplyMatrices(matrix, o.matrix);
      copy.matrix.decompose(copy.position, copy.quaternion, copy.scale);
      copy.castShadow = o.castShadow;
      copy.receiveShadow = o.receiveShadow;
      copy.layers.mask = o.layers.mask;
      copy.renderOrder = o.renderOrder;
      copy.frustumCulled = o.frustumCulled;
      sources.set(copy, { o, frame });
      copies.add(copy);
    }
  }
  const identity = new THREE.Matrix4();
  for (const section of sections) collect(section, identity, null);
  const { gone } = batch(copies), sets = new Map();
  for (const [copy, mesh] of gone) {
    if (!sets.has(mesh)) {
      mesh.visible = false;
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      sets.set(mesh, []);
      root.add(mesh);
    }
    sets.get(mesh).push(sources.get(copy));
  }
  const batches = [...sets];
  return function select(use) {
    if (use) for (const f of frames) {
      const p = f.parent;
      f.ready = p.visible && (!f.ancestor || f.ancestor.ready) &&
        p.position.equals(f.p) && p.quaternion.equals(f.q) && p.scale.equals(f.s);
    }
    for (const [mesh, members] of batches) {
      let on = use && !mesh.material.transparent;
      if (on) for (const { frame } of members) {
        if (!frame.ready) { on = false; break; }
      }
      if (mesh.visible === on) continue;
      mesh.visible = on;
      for (const { o } of members) o.visible = !on;
    }
  };
}
