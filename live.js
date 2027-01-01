// Motion for the NX Cashio Aeronautics Lab: living pictures, reveals and counters. The page reads the same without it.
(() => {
const $$ = (s, r = document) => [...r.querySelectorAll(s)], R = document.documentElement, KEY = 'nxlab-motion';
let on = !matchMedia('(prefers-reduced-motion:reduce)').matches; try { const v = localStorage.getItem(KEY); if (v) on = v === '1'; } catch (e) {}
const subs = [], NX = window.NX = { get on() { return on; }, watch: f => { subs.push(f); f(on); } };
const btn = document.querySelector('[data-m]'), P1 = '<path d="M4 2h3v12H4zM9 2h3v12H9z"/>', P2 = '<path d="M4 2v12l9-6z"/>';
const paint = () => { R.classList.toggle('still', !on); if (btn) { btn.setAttribute('aria-label', on ? 'Pause motion' : 'Play motion'); btn.title = on ? 'Pause motion' : 'Play motion'; btn.innerHTML = `<svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true">${on ? P1 : P2}</svg>`; } };
btn && btn.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} paint(); subs.forEach(f => f(on)); });
paint();

// ---------- living pictures ----------
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D T,M;uniform vec4 C;uniform float t,I,hz,night;uniform vec2 P;
vec3 A(vec2 u){return texture2D(M,vec2(u.x,clamp(u.y,.004,.996)*.5)).rgb;}vec3 B(vec2 u){return texture2D(M,vec2(u.x,clamp(u.y,.004,.996)*.5+.5)).rgb;}
float H(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
void main(){vec2 u=C.xy+v*C.zw;float d=A(u).b;u+=P*vec2(d,d*.35);vec3 m=A(u);float z=clamp((u.y-hz)/(1.-hz),0.,1.);
vec2 r=vec2(sin(u.y*(900.-560.*sqrt(z))+t*1.7+sin(u.x*23.+t*.45)*1.4),sin(u.x*58.+t*1.15+u.y*190.)*.45)*m.r*(.0003+.0006*z);
vec3 c=texture2D(T,u+r).rgb;
if(m.g>.01){float a=fract(t*.016),b=fract(a+.5);vec2 w=vec2(.034*(1.-night),0.);vec2 ua=u-w*(a-.5)*m.g,ub=u-w*(b-.5)*m.g;float q=max(m.g,.01);c=mix(mix(c,texture2D(T,ua).rgb,smoothstep(.55,.92,A(ua).g/q)),mix(c,texture2D(T,ub).rgb,smoothstep(.55,.92,A(ub).g/q)),abs(2.*a-1.));
 float l=max(c.r,c.g);c*=1.+night*m.g*smoothstep(.34,.6,l)*(.15+.85*sin(t*2.6+H(floor(u*vec2(620.,280.)))*40.));}
c*=1.+m.r*.10*sin(u.x*31.+t*.8+u.y*130.)*(1.-z*.5);
vec3 k=B(u);float g=max(0.,1.-abs(fract(k.r-t*.2)-.5)*6.);float lit=k.b*smoothstep(.45,.8,c.b);c+=(c*1.1+vec3(.10,.13,.26))*k.b*smoothstep(.12,.45,k.b)*g;
float f=fract(t*.62+k.r)*9.;c+=vec3(1.,.13,.08)*k.g*k.g*exp(-f*f)*1.5;
float e=smoothstep(0.,1.,I*1.75-abs(u.y-hz)*1.25);vec3 dk=c*vec3(.10,.145,.27);float keep=max(lit*smoothstep(.0,.25,I),smoothstep(.72,.95,c.r)*step(.6,c.g)*step(abs(u.y-hz),.05)*smoothstep(.05,.3,I));
gl_FragColor=vec4(mix(dk,c,max(e,keep)),1.);}`;
let mx = 0, my = 0, sx = 0, sy = 0; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
const scenes = [], load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
class Scene {
  constructor(img) {
    this.img = img; const d = img.dataset; this.hz = +d.hz; this.night = +d.night || 0; this.par = d.par === undefined ? 1 : +d.par; this.intro = d.intro !== undefined; this.t = 0; this.I = this.intro ? 0 : .55; this.vis = false; this.q = 1; this.slow = 0; this.n = 0;
    const b = this.box = document.createElement('div'); b.className = 'fxb'; b.setAttribute('aria-hidden', 'true'); img.after(b); this.fit = this.fit.bind(this); const ro = new ResizeObserver(this.fit); ro.observe(img); let q = img.parentNode; ro.observe(q); for (const e of q.children) if (e !== b) ro.observe(e); document.fonts && document.fonts.ready.then(this.fit); this.fit();
    new IntersectionObserver(e => { this.vis = e[e.length - 1].isIntersecting; if (this.vis) { this.start(); wake(); } }, { rootMargin: '120px' }).observe(img);
  }
  fit() { const i = this.img, b = this.box, W = i.offsetWidth, H = i.offsetHeight; if (!W || !H) { b.hidden = true; return; } b.hidden = false; const cs = getComputedStyle(i), [px, py] = cs.objectPosition.split(' ').map(v => parseFloat(v) / 100), iw = +i.getAttribute('width'), ih = +i.getAttribute('height'), k = Math.max(W / iw, H / ih);
    this.zm = Math.max(.5, i.getBoundingClientRect().width / W) || 1; this.k = k; this.X = (W - iw * k) * px; this.Y = (H - ih * k) * py; this.W = W; this.H = H; this.iw = iw; this.ih = ih; Object.assign(b.style, { left: i.offsetLeft + 'px', top: i.offsetTop + 'px', width: W + 'px', height: H + 'px' }); const mk = cs.maskImage || cs.webkitMaskImage; b.style.maskImage = b.style.webkitMaskImage = mk && mk !== 'none' ? mk : ''; this.size(); this.onfit && this.onfit(this); }
  size() { if (!this.cv) return; const p = Math.min((devicePixelRatio || 1) * this.zm, 1.6) * this.q, s = Math.min(1, Math.sqrt(2.6e6 / (this.W * this.H * p * p))); const w = Math.max(2, this.W * p * s | 0), h = Math.max(2, this.H * p * s | 0); if (w !== this.cv.width || h !== this.cv.height) { this.cv.width = w; this.cv.height = h; } if (this.ready && !this.dead) this.draw(0); }
  async start() {
    if (this.st || !on) return; this.st = 1; const fail = () => { this.dead = 1; this.img.classList.add('lit'); this.cv && this.cv.remove(); };
    try {
      const own = await window.NX7?.pair(this.img), src = this.img.getAttribute('src'), [a, m] = await Promise.all((own || [src, src.replace('.webp', '-m.webp').replace('tsolo-', 'tfront-')]).map(load)), cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw 0; this.gl = gl; this.cv = cv;
      if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < this.iw) throw 0;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
      [a, m].forEach((im, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); });
      const U = this.U = {}; for (const k of ['T', 'M', 'C', 't', 'I', 'hz', 'night', 'P']) U[k] = gl.getUniformLocation(pr, k); gl.uniform1i(U.T, 0); gl.uniform1i(U.M, 1); gl.uniform1f(U.hz, this.hz / this.ih); gl.uniform1f(U.night, this.night);
      cv.addEventListener('webglcontextlost', fail); this.size(); this.draw(0); this.box.prepend(cv); this.ready = 1; this.img.classList.add('lit'); wake();
    } catch (e) { fail(); }
  }
  draw(dt) { const g = this.gl, U = this.U, w = this.iw * this.k, h = this.ih * this.k; this.t += dt; if (this.I < 1) this.I = Math.min(1, this.I + dt / (this.intro ? 2.6 : 1.1)); const z = this.intro ? 1 + .05 * (1 - this.I) ** 3 : 1, cw = this.W / w / z, ch = this.H / h / z; g.viewport(0, 0, this.cv.width, this.cv.height);
    g.uniform4f(U.C, -this.X / w + (this.W / w - cw) / 2, -this.Y / h + (this.H / h - ch), cw, ch); g.uniform1f(U.t, this.t); g.uniform1f(U.I, this.I); g.uniform2f(U.P, (-sx * .0062 + Math.sin(this.t * .23) * .0011) * this.par, -sy * .004 * this.par); g.drawArrays(g.TRIANGLES, 0, 3); }
}
let raf = 0, last = 0;
const tick = now => { raf = 0; const dt = Math.min(.05, (now - last) / 1000), real = now - last; last = now; sx += (mx - sx) * .05; sy += (my - sy) * .05; let live = 0;
  for (const s of scenes) if (s.ready && !s.dead && s.vis && s.W && on) { live++; s.draw(dt); if (!window.nxForce && real < 400) { s.n++; if (real > 27) s.slow++; if (s.n > 70) { if (s.slow > 42) { if (s.q > .5) { s.q *= .7; s.size(); } else { s.dead = 1; s.cv.remove(); } } s.n = s.slow = 0; } } }
  if (live && !document.hidden) raf = requestAnimationFrame(tick); };
const wake = () => { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(tick); } }; document.addEventListener('visibilitychange', wake);
$$('img[data-hz]').forEach(i => { const s = new Scene(i); scenes.push(s); i.nx = s; });
NX.watch(v => { if (v) { scenes.forEach(s => s.vis && s.start()); wake(); } else scenes.forEach(s => s.img.classList.add('lit')); }); setTimeout(() => $$('img[data-intro]').forEach(i => i.classList.add('lit')), 2500);

// ---------- text and figures arrive as you reach them ----------
if (on && 'IntersectionObserver' in window) {
  const put = (s, g = 90, c = '') => $$(s).forEach(p => [...(p.dataset.kids === '0' ? [p] : [p])].forEach(e => { const i = [...e.parentNode.children].indexOf(e); e.classList.add('rv'); if (c) e.classList.add(c); e.style.transitionDelay = Math.min(i, 9) * g + 'ms'; }));
  put('.band>div:not(.fx):not(.fxb)>*'); put('.facts>div', 110); put('.fx>div', 0); put('.tri .tx>*', 60); put('.scale figure', 130, 'fly'); put('.sec>h2,.sec>div>h2,.sec>div>p,.sec>p', 60); put('.vb>div', 110); put('.ls li', 45); put('.snd', 120);
  const io = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { io.unobserve(e.target); e.target.classList.add('in'); const n = e.target.matches('.facts>div') ? e.target.querySelector('dd') : e.target.querySelector?.('span:first-child'); if (n && (e.target.matches('.facts>div') || e.target.matches('.tx>div'))) count(n); setTimeout(() => { e.target.style.transitionDelay = ''; }, 1600); } }), { threshold: 0 }); $$('.rv').forEach(e => io.observe(e));
  addEventListener('beforeprint', () => $$('.rv').forEach(e => e.classList.add('in')));
}
function count(e) { const s = e.textContent, m = s.match(/^([\d,]+(?:\.\d+)?)/); if (!m || !on) return; const v = +m[1].replace(/,/g, ''), d = (m[1].split('.')[1] || '').length; if (v < 5 && !d) return; const t0 = performance.now(), f = t => { const u = Math.min(1, (t - t0) / 1250), k = 1 - (1 - u) ** 4; e.textContent = u < 1 ? (v * k).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + s.slice(m[1].length) : s; if (u < 1) requestAnimationFrame(f); }; e.style.minWidth = e.offsetWidth + 'px'; requestAnimationFrame(f); }
})();
