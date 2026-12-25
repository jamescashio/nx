// The link between this page and a real phone. The computer opens a small private room named after a random code and says what the aircraft is doing.
// The phone joins the same room and lists its last few presses. Both sides only ever state how things are, so a lost message repairs itself.
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(7)), v => ABC[v % ABC.length]).join('');
export const codeOf = h => /^#?phone-([a-z0-9]{7})$/.exec(h || '')?.[1] || '';
export async function roomNs(ms = 20000) { const c = globalThis.claude; if (!c?.use) return null; try { return await Promise.race([c.use('room'), new Promise(r => setTimeout(() => r(null), ms))]); } catch (e) { return null; } }
const num = v => typeof v === 'number' && isFinite(v);
// computer side. on(cmd, value) runs a press, state() gives the snapshot, tell(n) says how many phones are here
export async function host(code, { on, state, tell }) {
  const ns = await roomNs(); if (!ns) return null; const r = await ns.join('x5-' + code); let last = '', n = -1; const seen = new Map();
  const off = r.onPeers(({ peers }) => {
    const ph = peers.filter(p => !p.sameTab && p.presence?.role === 'phone'); if (ph.length !== n) { n = ph.length; tell(n); }
    for (const p of ph) { const q = Array.isArray(p.presence.q) ? p.presence.q : [], fresh = !seen.has(p.peer); let s = seen.get(p.peer) ?? -1; for (const e of q) { if (!Array.isArray(e) || !num(e[0]) || e[0] <= s) continue; s = e[0]; if (typeof e[1] === 'string' && (e[2] == null || num(e[2]) || typeof e[2] === 'string' && e[2].length < 24)) try { on(e[1], e[2]); } catch (x) { } } if (fresh || s !== seen.get(p.peer)) { seen.set(p.peer, s); push(true); } }
  }, () => { n = -1; tell(-1); });
  const ack = () => Object.fromEntries([...seen].slice(-6)), push = force => { const s = state(), j = JSON.stringify(s); if (j === last && !force) return; last = j; r.presence({ role: 'host', s, ack: ack() }).catch(() => { }); };
  push(true); const t = setInterval(push, 220);
  return { room: r, close() { clearInterval(t); off(); r.leave?.(); } };
}
// phone side. state(s) hears the aircraft, link(up) says whether the computer is there
export async function phone(code, { state, link }) {
  const ns = await roomNs(); if (!ns) return null; const r = await ns.join('x5-' + code); let seq = 0, up = null; const q = [];
  r.onPeers(({ peers }) => { const h = peers.filter(p => p.presence?.role === 'host' && p.presence.s).sort((a, b) => b.updatedAt - a.updatedAt)[0]; if (!!h !== up) { up = !!h; link(up); } if (h) state(h.presence.s); }, () => link(null));
  r.presence({ role: 'phone', q: [] }).catch(() => { });
  return { send(c, v) { q.push(v == null ? [++seq, c] : [++seq, c, v]); while (q.length > 8) q.shift(); r.presence({ role: 'phone', q: q.slice() }).catch(() => { }); } };
}
