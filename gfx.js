// NX: on Windows the browser compiles each graphics program the first time it is used, and by default one after another.
// This worker hands over the whole list for one aircraft at once, off the page, so they are built side by side and wait
// in the browser's own cache when the lab asks for them. If a program differs, the lab simply builds it as before.
onmessage = async e => {
  const { lab, salt } = e.data, t0 = performance.now(), nap = ms => new Promise(r => setTimeout(r, ms)); let n = 0, ok = 0, all = 0;
  try {
    const got = fetch(`gfx/${lab}.json`).then(r => r.ok ? r.json() : null), g = new OffscreenCanvas(4, 4).getContext('webgl2', { powerPreference: 'high-performance' });
    const par = g?.getExtension('KHR_parallel_shader_compile'), d = par && await got; if (!d) return;
    for (const x of g.getSupportedExtensions()) g.getExtension(x);
    const L = d.lines.split('\n'), S = d.sh.map(a => { const o = []; for (let i = 0; i < a.length; i += 2) for (let j = 0; j < a[i + 1]; j++) o.push(L[a[i] + j]); return o.join('\n'); }); all = d.p.length;
    // for testing only: a changed program can never be in the cache, so it shows what a first visit costs
    const M = /void\s+main\s*\(\s*(void)?\s*\)/, sv = s => salt ? s.replace(M, 'void salt_main()') + `\nvoid main(){salt_main();if(gl_Position.w==-${salt}.5)gl_Position.x=0.;}` : s, sf = s => salt ? s.replace(M, 'void salt_main()') + `\nvoid main(){salt_main();if(gl_FragCoord.x<-${salt}.)discard;}` : s;
    const V = new Map(), F = new Map(), sh = (m, t, i, f) => { if (!m.has(i)) { const h = g.createShader(t); g.shaderSource(h, f(S[i])); g.compileShader(h); m.set(i, h); } return m.get(i); };
    let wait = d.p.map(([v, f, b]) => { const p = g.createProgram(); g.attachShader(p, sh(V, g.VERTEX_SHADER, v, sv)); g.attachShader(p, sh(F, g.FRAGMENT_SHADER, f, sf)); for (const [i, k] of b) g.bindAttribLocation(p, i, k); g.linkProgram(p); return p; }); g.flush();
    // asking for the result is what files a finished program in the cache
    while (wait.length && performance.now() - t0 < 120000 && !g.isContextLost()) { const left = []; for (const p of wait) if (g.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) { n++; if (g.getProgramParameter(p, g.LINK_STATUS)) ok++; g.deleteProgram(p); } else left.push(p); wait = left; if (left.length) await nap(25); }
    g.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (x) { } finally { postMessage({ lab, all, n, ok, ms: Math.round(performance.now() - t0) }); close(); }
};
