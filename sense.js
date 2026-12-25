// NX sensor view, shared by all six aircraft. Four pictures of the same moment: day camera, night vision, thermal and fused.
// It looks at the aircraft in the lab's own scene, or out from its nose into a small night scene of its own.
// The lab calls NXS.setup(...) once and NXS.draw(renderer, scene, camera) where it would draw its frame. draw answers true when it painted the picture.
(() => {
  const S = window.NXS = { on: false, mode: 0, out: false, clock: null }, MODES = ['Day', 'Night vision', 'Thermal', 'Fused'], $ = (s, r = document) => r.querySelector(s);
  let T, C, root, R, rt = {}, quad, qs, qc, U, oS, oC, pass = { value: 0 }, box, card, ov, g2, t0 = 0, W = 0, H = 0, contacts = [], move = null, hotU, mats = new Map(), oMats = new Map(), swapTime = 0;
  const now = () => S.clock ?? performance.now() / 1000, F2C = f => Math.round((f - 32) / 1.8), MIN = '\u2212', deg = f => `${f < 0 ? MIN + Math.abs(Math.round(f)) : Math.round(f)}°F (${String(F2C(f)).replace('-', MIN)}°C)`, dist = m => { const f = m / .3048, r = f > 400 ? 10 : 5; return `${(Math.round(f / r) * r).toLocaleString('en-US')} ft (${Math.round(m).toLocaleString('en-US')} m)`; };

  // ---------- shaders ----------
  const NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}';
  const vert = b => `#include <common>
${b ? '#include <batching_pars_vertex>' : ''}
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
varying vec3 vW,vN,vV;varying float vD;
void main(){
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_BATCHING
mat4 bm=getBatchingMatrix(getIndirectIndex(gl_DrawID));q=bm*q;n=mat3(bm)*n;
#endif
vec4 w=modelMatrix*q;vW=w.xyz;vN=mat3(modelMatrix)*n;vV=cameraPosition-w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <logdepthbuf_vertex>
vD=-mvPosition.z;}`;
  // temperature in F, how squarely the surface faces us, distance in meters
  const heat = `#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vW,vN,vV;varying float vD;uniform float uK,uT,uGl,uAmb,uM,uN;uniform mat4 uInv;uniform vec4 uH[24];uniform float uHt[24];${NOISE}
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(vN+1e-6),v=normalize(vV);float f=abs(dot(n,v)),t;vec2 g=vW.xz*uM;
if(uK<.5)t=uAmb-11.+n1(g*.35)*2.4+n1(g*2.3)*1.1-(n.y<.4?4.:0.);
else if(uK<1.5){vec3 p=(uInv*vec4(vW,1.)).xyz;float s=uAmb-2.-max(n.y,0.)*5.-uGl*9.;t=s;for(int i=0;i<24;i++){if(float(i)>=uN)break;float d=length(p-uH[i].xyz)/uH[i].w;t=max(t,mix(s,uHt[i],exp(-d*d*1.5)*(1.-uGl*.6)));}t+=n1(p.xz*7.)*.8;}
else t=uT-(1.-f)*4.;
t-=pow(1.-f,3.)*5.;gl_FragColor=vec4(t,f,vD*uM,1.);}`;
  const outF = `#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vW,vN,vV;varying float vD;uniform float uP,uK,uT,uTm,uFog;uniform vec3 uC,uG,uFc,uMoon;uniform vec4 uL[8];uniform vec3 uLc[8];uniform float uDusk;${NOISE}
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(vN+1e-6),v=normalize(vV);float f=abs(dot(n,v)),t=uT;vec3 c=uC;
if(uK>2.5){vec3 d=-v;float h=clamp(d.y,0.,1.);if(uP>.5){gl_FragColor=vec4(mix(38.,-24.,pow(h,.45)),1.,2e4,1.);return;}
vec2 s=vec2(atan(d.x,-d.z),d.y)*160.;float rr=clamp(fwidth(s.y)*1.1,.04,.5),st=step(.9975,h1(floor(s)))*smoothstep(rr,rr*.35,length(fract(s)-.5))*2.2*smoothstep(.02,.2,d.y)*(.3+.7*h1(floor(s)+7.));vec3 k=mix(vec3(.0035,.005,.009),vec3(.0006,.0010,.0026),pow(h,.5))+st*.05;k+=uDusk*(vec3(.55,.20,.06)*exp(-abs(d.y)*(d.y<0.?60.:24.))+vec3(.045,.06,.12)*exp(-abs(d.y)*3.));gl_FragColor=vec4(k,1.);return;}
if(uK>1.5){vec2 q=vW.xz;float e=.18;float a=n1(q*.33+uTm*.4),b=n1(q*1.1-uTm*.6);n=normalize(vec3((n1(q*.33+vec2(e,0.)+uTm*.4)-a)*2.6+(n1(q*1.1+vec2(e,0.)-uTm*.6)-b)*1.3,1.,(n1(q*.33+vec2(0.,e)+uTm*.4)-a)*2.6+(n1(q*1.1+vec2(0.,e)-uTm*.6)-b)*1.3));t+=a*1.2+b*.5;f=.9;}
else if(uK<.5){float a=n1(vW.xz*.12),b=n1(vW.xz*1.7),d=n1(vW.xz*9.);c*=.72+.4*a+.25*b+.16*d;t+=a*2.6+b*1.4-1.5;}
if(uP>.5){t-=(uK>.5&&uK<1.5?(1.-f)*4.:0.)+pow(1.-f,3.)*4.;gl_FragColor=vec4(t,f,vD,1.);return;}
vec3 L=vec3(.012,.015,.022)+uDusk*vec3(.16,.12,.11);vec3 m=normalize(uMoon);L+=vec3(.035,.04,.052)*max(dot(n,m),0.);
for(int i=0;i<8;i++){vec3 d=uL[i].xyz-vW;float r=length(d);L+=uLc[i]*max(dot(n,d/r),0.)/(1.+r*r/(uL[i].w*uL[i].w));}
c=c*L+uG;if(uK>1.5)c+=vec3(.3,.34,.42)*pow(max(dot(reflect(-v,n),m),0.),60.)+vec3(.004,.006,.01)*pow(1.-max(dot(n,v),0.),3.);
float k=1.-exp(-vD*uFog);c=mix(c,uFc,k);gl_FragColor=vec4(c,1.);}`;
  // final picture: tV what light shows, tH what heat shows
  const comp = `varying vec2 vU;uniform sampler2D tV,tH;uniform float uMd,uTm,uA,uB,uAmb,uHot,uLid,uStep,uSr,uOut,uEx;uniform vec2 uPx;uniform float uCv;${NOISE}
vec3 pal(float t){t=clamp(t,0.,1.)*6.;vec3 c=vec3(0.,0.,.04);c=mix(c,vec3(.16,.02,.36),clamp(t,0.,1.));c=mix(c,vec3(.55,.05,.42),clamp(t-1.,0.,1.));c=mix(c,vec3(.9,.25,.12),clamp(t-2.,0.,1.));c=mix(c,vec3(1.,.62,.05),clamp(t-3.,0.,1.));c=mix(c,vec3(1.,.95,.55),clamp(t-4.,0.,1.));return mix(c,vec3(1.),clamp(t-5.,0.,1.));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 V(vec2 u,float l){vec3 c=textureLod(tV,u,l).rgb;return uSr>.5?pow(max(c,0.),vec3(2.2)):max(c,0.);}float Y(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 film(vec3 x){x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
vec3 G(vec2 u,float l){vec2 d=uPx*exp2(l)*.55;return(V(u+d,l)+V(u-d,l)+V(u+vec2(d.x,-d.y),l)+V(u+vec2(-d.x,d.y),l))*.25;}
float nv(vec2 u){float a=Y(V(u,9.))*.6+Y(V(u,20.))*.4,g=.34/(a+.0035),l=Y(V(u,0.)),b=Y(G(u,3.))*.5+Y(G(u,4.5))*.35+Y(G(u,6.))*.15;l=l*.82+min(b,1.)*.4;l=1.-exp(-l*min(g,70.)*uEx);return clamp(l,0.,1.);}
void main(){vec2 u=vU;vec3 c;vec2 q=u-.5;float vg=1.-dot(q,q)*.75;float gr=h2(gl_FragCoord.xy+floor(fract(uTm*7.31)*997.)*vec2(1.7,3.1))-.5;
if(uMd<.5){c=V(u,0.)+(G(u,3.)*.35+G(u,4.5)*.25+G(u,6.)*.12);c=film(c*1.5);}
else if(uMd<1.5){float l=nv(u);l+=gr*(.17-.1*l);l=pow(clamp(l,0.,1.),.92)*vg;c=mix(vec3(.012,.02,.024),vec3(.88,.96,1.),l);}
else{vec4 h=texture2D(tH,u);float x=(h.r-uA)/(uB-uA);x=x<=0.?x:pow(x,uCv);
if(uMd<2.5){x+=gr*.012;c=pal(x)*(.68+.32*h.g);c*=.94+.06*step(.5,fract(gl_FragCoord.y*.5));}
else{float l=nv(u)*.62*vg;l+=gr*.05;c=mix(vec3(.01,.018,.03),vec3(.66,.76,.88),clamp(l,0.,1.));
vec4 a=texture2D(tH,u+vec2(uPx.x*1.5,0.)),b=texture2D(tH,u-vec2(uPx.x*1.5,0.)),d=texture2D(tH,u+vec2(0.,uPx.y*1.5)),e=texture2D(tH,u-vec2(0.,uPx.y*1.5));
float k=smoothstep(uHot,uHot+14.,h.r);vec3 hc=mix(vec3(1.,.36,.05),vec3(1.,.93,.6),smoothstep(uHot+10.,uHot+190.,h.r));c=mix(c,hc*(.5+.5*h.g),k*.82);
float ed=0.;for(int i=0;i<4;i++){float z=i==0?a.r:i==1?b.r:i==2?d.r:e.r;ed=max(ed,abs(smoothstep(uHot,uHot+14.,z)-k));}c+=vec3(1.,.72,.3)*ed*.75;
float z=h.b;if(z>0.&&z<9e3){float g=max(max(abs(a.b-z),abs(b.b-z)),max(abs(d.b-z),abs(e.b-z)));float w=max(g/uStep*.9,.03);float ln=1.-smoothstep(0.,w*1.3,abs(fract(z/uStep+.5)-.5));float fade=exp(-z/(uStep*46.));c+=vec3(.12,.72,.95)*ln*fade*uLid*(uOut>.5?.34:.26)*smoothstep(.55,.12,w);c+=vec3(.16,.75,1.)*smoothstep(.05,.13,g/z)*uLid*.42;float s=abs(z-mod(uTm*uStep*7.,uStep*52.));c+=vec3(.1,.55,.8)*exp(-s/(uStep*.8))*uLid*.4;}}}
gl_FragColor=vec4(c,1.);}`;

  // ---------- swapping the lab's materials for temperatures, for one draw ----------
  const HM = (k, t, gl) => { const key = k + '|' + t + '|' + gl; let m = mats.get(key); if (!m) { m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uK: { value: k }, uT: { value: t || 0 }, uGl: { value: gl }, uAmb: hotU.amb, uM: hotU.m, uN: hotU.n, uInv: hotU.inv, uH: hotU.h, uHt: hotU.t }, vertexShader: vert(+T.REVISION > 160), fragmentShader: heat }); mats.set(key, m); } return m; };
  const undo = []; function swap(sc) {
    const go = (o, k) => {
      if (!o.visible) return; if (o === root) k = 1;
      if (o.isMesh) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material, clear = !m || m.visible === false || m.side === T.BackSide || m.blending !== T.NormalBlending || (m.transparent && !(k && m.isMeshPhysicalMaterial) && (m.opacity < .6 || m.depthWrite === false)) || m.isShadowMaterial;
        if (clear) { undo.push([o, 'layers', o.layers.mask]); o.layers.mask = 0; } else { undo.push([o, 'material', o.material]); o.material = HM(k, 0, k && m.transparent ? 1 : 0); }
      } else if (o.isPoints || o.isLine || o.isSprite) { undo.push([o, 'layers', o.layers.mask]); o.layers.mask = 0; }
      for (const c of o.children) go(c, k);
    }; go(sc, 0);
  }
  const back = () => { for (const [o, k, v] of undo) if (k === 'layers') o.layers.mask = v; else o.material = v; undo.length = 0; };

  // ---------- targets ----------
  function target(n, w, h, mip) {
    if (rt[n] && rt[n].width === w && rt[n].height === h) return rt[n]; if (rt[n]) rt[n].dispose();
    const o = { type: T.HalfFloatType, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: !!mip }, old = T.WebGLMultisampleRenderTarget;
    const x = rt[n] = old ? new old(w, h, o) : new T.WebGLRenderTarget(w, h, { ...o, samples: 4 }); if (old && C.srgb && n === 'v') x.texture.encoding = T.sRGBEncoding; return x;
  }

  // ---------- the night scenes ----------
  const OM = p => { const key = JSON.stringify(p); let m = oMats.get(key); if (!m) { const c = new T.Color(p.c ?? 0x555555), g = new T.Color(p.g ?? 0); if (p.gk) g.multiplyScalar(p.gk); m = new T.ShaderMaterial({ side: p.k === 3 ? T.BackSide : T.DoubleSide, depthWrite: p.k !== 3, uniforms: { ...oU, uK: { value: p.k ?? 1 }, uT: { value: p.t ?? C.amb }, uC: { value: new T.Vector3(c.r, c.g, c.b) }, uG: { value: new T.Vector3(g.r, g.g, g.b) } }, vertexShader: vert(+T.REVISION > 160), fragmentShader: outF }); oMats.set(key, m); } return m; };
  let oU;
  function makeOut() {
    oS = new T.Scene(); oC = new T.PerspectiveCamera(C.out.fov || 34, 1, .3, 3e4); oU = { uP: pass, uTm: { value: 0 }, uFog: { value: C.out.fog ?? .0012 }, uFc: { value: new T.Vector3(...(C.out.fogC || [.006, .008, .012])) }, uMoon: { value: new T.Vector3(-.5, .7, .35) }, uL: { value: [...Array(8)].map(() => new T.Vector4(0, -1e4, 0, 1)) }, uLc: { value: [...Array(8)].map(() => new T.Vector3()) }, uDusk: { value: C.out.dusk || 0 } };
    let nl = 0; const add = (geo, p, at = [0, 0, 0], par = oS, rot) => { const m = new T.Mesh(geo, OM(p)); m.position.set(...at); if (rot) m.rotation.set(...rot); par.add(m); return m; }, G = (at, par = oS, ry = 0) => { const g = new T.Group(); g.position.set(...at); g.rotation.y = ry; par.add(g); return g; };
    const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), ball = (r, n = 16) => new T.SphereGeometry(r, n, Math.round(n * .7)), bx = (a, b, c) => new T.BoxGeometry(a, b, c);
    const rod = (a, b, r, p, par) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = add(cyl(r, r, A.distanceTo(B), 8), p, A.clone().add(B).multiplyScalar(.5).toArray(), par); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
    const K = {
      add, G, cyl, ball, bx, rod, contact: (o, n, by, kind = 'heat') => { contacts.push({ o, n, by, kind, b: new T.Box3() }); return o; },
      light: (p, r, c, k = 1) => { if (nl > 7) return; oU.uL.value[nl].set(...p, r); const q = new T.Color(c); oU.uLc.value[nl++].set(q.r * k, q.g * k, q.b * k); },
      lamp: (p, r, c, k = 1.6) => add(ball(r, 10), { c: 0, g: c, gk: k, t: C.amb + 4 }, p),
      sky: () => add(new T.SphereGeometry(2e4, 32, 20), { k: 3 }), ground: (c, y = 0, t) => add(new T.PlaneGeometry(6e3, 6e3), { c, k: 0, t }, [0, y, 0], oS, [-Math.PI / 2, 0, 0]), water: t => add(new T.PlaneGeometry(6e3, 6e3), { c: 0x0a1620, k: 2, t }, [0, 0, 0], oS, [-Math.PI / 2, 0, 0]),
      person: (x, z, ry = 0, o = {}) => { const g = G([x, o.y || 0, z], oS, ry), s = { c: o.c ?? 0x2b3140, t: 79 }, k = { c: 0xb98a6a, t: 91 }, q = o.lie ? G([0, .22, 0], g) : g; if (o.lie) q.rotation.z = Math.PI / 2; const st = o.step ?? .18; for (const i of [-1, 1]) { rod([i * .1, .86, 0], [i * .12, .08, i * st], .078, { c: 0x1b2130, t: 77 }, q); rod([i * .21, 1.36, 0], [i * .3, .92, i * -st], .052, s, q); add(ball(.05, 8), k, [i * .3, .88, i * -st], q); } const b = add(cyl(.2, .155, .56, 14), s, [0, 1.12, 0], q); b.scale.z = .62; if (o.vest) { const v = add(cyl(.212, .17, .36, 14), { c: 0xd8e84a, t: 80, g: 0xd8e84a, gk: .012 }, [0, 1.16, 0], q); v.scale.z = .66; } add(cyl(.05, .06, .1, 8), k, [0, 1.44, 0], q); add(ball(.112), k, [0, 1.58, 0], q); return g; },
      deer: (x, z, ry = 0) => { const g = G([x, 0, z], oS, ry), a = { c: 0x6b5138, t: 84 }, l = { c: 0x54402c, t: 72 }; const b = add(ball(.3, 18), a, [0, 1, 0], g); b.scale.set(.82, .92, 2); for (const i of [-1, 1]) for (const j of [-1, 1]) rod([i * .13, .85, j * .42], [i * .13, 0, j * .46], .035, l, g); rod([0, 1.12, -.5], [0, 1.6, -.82], .095, a, g); const h = add(ball(.12), { c: 0x6b5138, t: 90 }, [0, 1.66, -.93], g); h.scale.set(.8, .85, 1.6); for (const i of [-1, 1]) { rod([i * .07, 1.74, -.85], [i * .16, 1.9, -.8], .03, { c: 0x6b5138, t: 82 }, g); rod([i * .05, 1.76, -.86], [i * .22, 2.1, -.7], .012, l, g); rod([i * .17, 1.96, -.76], [i * .14, 2.16, -.92], .01, l, g); } return g; },
      car: (x, z, ry, o = {}) => { const g = G([x, 0, z], oS, ry), p = { c: o.c ?? 0x8a8f98, t: 60 }; add(bx(1.8, .62, 4.4), p, [0, .66, 0], g); add(bx(1.6, .56, 2.1), { c: 0x11161d, t: 54 }, [0, 1.22, .25], g); add(bx(1.5, .05, 1.1), { c: o.c ?? 0x8a8f98, t: o.hood ?? 128 }, [0, .99, -1.5], g); for (const i of [-1, 1]) for (const j of [-1.35, 1.35]) add(cyl(.33, .33, .22, 16), { c: 0x101114, t: 84 }, [i * .86, .33, j], g, [0, 0, Math.PI / 2]); if (o.lamps) for (const i of [-1, 1]) add(ball(.11, 8), { c: 0, g: 0xfff2d8, gk: 2.4, t: 96 }, [i * .66, .72, -2.2], g); return g; },
      tree: (x, z, h = 9) => { const g = G([x, 0, z]); add(cyl(.16, .26, h * .4, 7), { c: 0x2a2219, t: C.amb + 3 }, [0, h * .2, 0], g); for (let i = 0; i < 3; i++) add(new T.ConeGeometry(h * (.2 - .045 * i), h * .42, 9), { c: 0x16241a, t: C.amb - 1.5 }, [0, h * (.42 + .22 * i), 0], g); return g; },
      plane: (p, s = 1) => { const g = G(p); g.scale.setScalar(s); const a = { c: 0xd9dde2, t: 44 }; const b = add(ball(.55, 18), a, [0, 0, 0], g); b.scale.set(.85, .9, 6.4); add(bx(15, .12, 1), a, [0, .3, -.5], g); add(bx(3.4, .08, .62), a, [0, 1.25, 3.1], g); add(bx(.09, 1.3, .8), a, [0, .75, 3], g); add(ball(.36), { c: 0x999999, t: 210 }, [0, -.06, -3.1], g); add(ball(.13, 8), { c: 0x333333, t: 330 }, [.34, -.32, -2.5], g); add(ball(.42), { c: 0x10161d, t: 38 }, [0, .34, -1.2], g).scale.set(.9, .8, 1.9); return g; },
    }; move = C.out.make(K, T); oC.position.set(...(C.out.at || [0, 10, 0])); oC.rotation.order = 'YXZ'; oC.rotation.set((C.out.pitch || 0) * Math.PI / 180, 0, 0);
  }

  // ---------- drawing ----------
  let prevOn = false; const sz = {}; S.draw = (r, sc, cam) => {
    R = r; S.n = (S.n || 0) + 1; if (!S.on || !T) { if (prevOn) { prevOn = false; wipe(); } return false; } prevOn = true; if (S.n % 20 === 0) { $('[data-nx="sensors-open"]')?.setAttribute('aria-pressed', 'true'); $('[data-nx="views"] button[aria-pressed=true]:not([data-nx])')?.setAttribute('aria-pressed', 'false'); place(); } const t = now(); sz.v ??= new T.Vector2(); r.getDrawingBufferSize(sz.v); W = sz.v.x; H = sz.v.y;
    if (!S.out && S.mode === 0) { marks(cam); return false; }
    const keep = { t: r.getRenderTarget(), a: r.autoClear, tm: r.toneMapping, c: r.getClearColor(sz.c ??= new T.Color()).clone(), al: r.getClearAlpha(), su: r.shadowMap.autoUpdate }; r.autoClear = true;
    let scene = sc, eye = cam, heatN = S.mode >= 2, lightN = S.mode !== 2; const w = Math.max(2, W), h = Math.max(2, H);
    if (S.out) { if (!oS) makeOut(); scene = oS; eye = oC; oU.uTm.value = t; oC.aspect = W / H; const cw = r.domElement.getBoundingClientRect(), p = $('[data-nx="panel"]')?.getBoundingClientRect(), pw = innerWidth > 860 && p && p.width && p.left < cw.right - 60 ? cw.right - p.left : 0; const mid = (card.getBoundingClientRect().bottom + box.getBoundingClientRect().top) / 2 - cw.top - cw.height / 2; oC.setViewOffset(cw.width, cw.height, pw / 2, -Math.max(-90, Math.min(90, mid || 0)), cw.width, cw.height); oC.updateProjectionMatrix(); if (move) move(t, oC); oC.updateMatrixWorld(); }
    try {
      if (lightN) { const x = target('v', w, h, true); if (C.linear) r.toneMapping = T.NoToneMapping; pass.value = 0; r.setRenderTarget(x); r.setClearColor(0, 1); r.clear(); r.render(scene, eye); }
      if (heatN) {
        const x = target('h', w, h); r.setRenderTarget(x); r.setClearColor(0, 0); r.shadowMap.autoUpdate = false;
        if (S.out) { pass.value = 1; r.clear(); r.render(scene, eye); pass.value = 0; } else {
          const bg = scene.background, env = scene.environment, hot = typeof C.hot === 'function' ? C.hot() : C.hot, k = 1 - Math.exp(-(t - t0) / 1.1); root = C.root(); root.updateWorldMatrix(true, false); hotU.inv.value.copy(root.matrixWorld).invert(); hotU.n.value = Math.min(24, hot.length); hot.slice(0, 24).forEach((q, i) => { hotU.h.value[i].set(q[0], q[1], q[2], q[3]); hotU.t.value[i] = C.amb + (q[4] - C.amb) * k; });
          scene.background = null; swap(scene); try { r.clear(); r.render(scene, eye); } finally { back(); scene.background = bg; scene.environment = env; }
        }
      }
      const u = quad.material.uniforms; u.tV.value = lightN ? rt.v.texture : null; u.tH.value = heatN ? rt.h.texture : null; u.uMd.value = S.mode; u.uTm.value = t % 600; u.uOut.value = S.out ? 1 : 0; const rg = S.out ? C.out.range || [36, 104] : C.range || [48, 260]; u.uA.value = rg[0]; u.uB.value = rg[1]; u.uHot.value = S.out ? (C.out.hot || 68) : (C.hotAt || 82); u.uLid.value = noLid() ? 0 : 1; u.uStep.value = S.out ? (C.out.step || 6) : (C.step || .7); u.uSr.value = C.srgb && !S.out ? 1 : 0; u.uCv.value = S.out ? C.out.curve || 1 : C.curve || .5; u.uEx.value = S.out ? 1 : (C.gain || 1); u.uPx.value.set(1 / w, 1 / h);
      r.setRenderTarget(null); r.toneMapping = T.NoToneMapping; r.render(qs, qc);
    } finally { r.setRenderTarget(keep.t); r.autoClear = keep.a; r.toneMapping = keep.tm; r.setClearColor(keep.c, keep.al); r.shadowMap.autoUpdate = keep.su; }
    marks(eye); return true;
  };

  // ---------- words over the picture ----------
  const wipe = () => { if (g2) g2.clearRect(0, 0, ov.width, ov.height); };
  function marks(cam) {
    const cv = R.domElement, b = cv.getBoundingClientRect(), dp = Math.min(2, devicePixelRatio || 1), w = Math.round(b.width * dp), h = Math.round(b.height * dp); if (ov.parentNode !== cv.parentNode) cv.parentNode.appendChild(ov); if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; } wipe(); ov.style.left = cv.offsetLeft + 'px'; ov.style.top = cv.offsetTop + 'px'; ov.style.width = b.width + 'px'; ov.style.height = b.height + 'px';
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) * dp * (b.width < 600 ? .78 : .88), v = sz.p ??= new T.Vector3(), used = [], pb = $('[data-nx="panel"]')?.getBoundingClientRect(), right = innerWidth > 860 && pb && pb.width && pb.left < b.right - 60 ? (pb.left - b.left) * dp - 8 : w - 8, cr = card.getBoundingClientRect(), top = (cr.bottom - b.top + 8) * dp, low = (box.getBoundingClientRect().top - b.top) * dp - 8;
    const P = q => { v.copy(q).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
    const text = (x, y, a, s, col) => { g2.font = `600 ${rem}px Figtree,Arial,sans-serif`; const wa = g2.measureText(a).width; g2.font = `400 ${rem * .86}px Figtree,Arial,sans-serif`; const ws = s ? g2.measureText(s).width : 0, tw = Math.max(wa, ws), th = rem * (s ? 2.25 : 1.25); let lx = 0, ly = 0, ok = false; for (let k = 0; k < 11 && !ok; k++) for (const v of [-1, 1]) for (const e of [1, -1, 0]) { if (ok) continue; lx = e > 0 ? x + 12 * dp : e ? x - tw - 12 * dp : Math.max(8, Math.min(x - tw / 2, right - tw - 2)); ly = v < 0 ? y - th - (10 + k * 13) * dp : y + (10 + k * 13) * dp; ok = lx > 6 && lx + tw < right && ly > top && ly + th < low && !used.some(u => lx < u[2] + 6 && lx + tw > u[0] - 6 && ly < u[3] + 4 && ly + th > u[1] - 4); } if (!ok) return false; used.push([lx, ly, lx + tw, ly + th]); g2.lineWidth = 1.2 * dp; g2.strokeStyle = col; g2.globalAlpha = .75; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(lx + (lx > x ? -4 : tw + 4), ly + th * .5); g2.stroke(); g2.globalAlpha = 1; g2.textBaseline = 'top'; g2.lineJoin = 'round'; g2.lineWidth = 4 * dp; g2.strokeStyle = 'rgba(4,8,14,.78)'; for (const [q, f, yy, cc] of [[a, 600, ly, '#fff'], [s, 400, ly + rem * 1.16, '#d5dee9']]) if (q) { g2.font = `${f} ${f === 600 ? rem : rem * .86}px Figtree,Arial,sans-serif`; g2.strokeText(q, lx, yy); g2.fillStyle = cc; g2.fillText(q, lx, yy); } return true; };
    const dot = (x, y, col) => { g2.fillStyle = col; g2.beginPath(); g2.arc(x, y, 3.4 * dp, 0, 7); g2.fill(); g2.strokeStyle = 'rgba(4,8,14,.7)'; g2.lineWidth = dp; g2.stroke(); };
    if (S.out) {
      const later = []; if (S.mode === 3) for (const c of contacts) {
        const lo = [1e9, 1e9], hi = [-1e9, -1e9]; c.b.setFromObject(c.o); let ok = true; const q = sz.q ??= new T.Vector3(); for (let i = 0; i < 8; i++) { const p = P(q.set(i & 1 ? c.b.min.x : c.b.max.x, i & 2 ? c.b.min.y : c.b.max.y, i & 4 ? c.b.min.z : c.b.max.z)); if (!p) { ok = false; break; } lo[0] = Math.min(lo[0], p[0]); lo[1] = Math.min(lo[1], p[1]); hi[0] = Math.max(hi[0], p[0]); hi[1] = Math.max(hi[1], p[1]); } if (!ok || hi[0] < 0 || lo[0] > right || hi[1] < 0 || lo[1] > low) continue;
        const col = c.kind === 'heat' ? '#ffb35c' : c.kind === 'lidar' ? '#5fd4ff' : '#f1f5fa', pad = 6 * dp, x0 = Math.max(4, lo[0] - pad), y0 = Math.max(4, lo[1] - pad), x1 = Math.min(right - 4, hi[0] + pad), y1 = Math.min(low, hi[1] + pad), k = Math.min(12 * dp, (x1 - x0) / 3, (y1 - y0) / 3); g2.strokeStyle = col; g2.lineWidth = 1.8 * dp; for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g2.beginPath(); g2.moveTo(x + sx * k, y); g2.lineTo(x, y); g2.lineTo(x, y + sy * k); g2.stroke(); }
        const m = c.b.getCenter(sz.q).distanceTo(cam.position); used.push([x0, y0, x1, y1]); later.push([(x0 + x1) / 2, y0, c.n, `${dist(m)} · ${c.by}`, col]);
      }
      for (const q of later) text(...q);
    } else {
      root = C.root(); root.updateWorldMatrix(true, false); const at = p => P((sz.q ??= new T.Vector3()).set(...p).applyMatrix4(root.matrixWorld));
      if (S.mode === 0) for (const s of C.sees) { const p = at(s[1]); if (!p) continue; const col = s[4] || '#5fd4ff', L = s[3] * (C.cone || 1), a = Math.tan(s[5] * Math.PI / 360) * L, d = new T.Vector3(...s[2]).normalize(), up = Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), e = new T.Vector3().crossVectors(d, up).normalize(), f = new T.Vector3().crossVectors(e, d), ring = []; for (let i = 0; i <= 20; i++) { const q = i / 20 * Math.PI * 2, z = at([s[1][0] + d.x * L + (e.x * Math.cos(q) + f.x * Math.sin(q)) * a, s[1][1] + d.y * L + (e.y * Math.cos(q) + f.y * Math.sin(q)) * a, s[1][2] + d.z * L + (e.z * Math.cos(q) + f.z * Math.sin(q)) * a]); if (z) ring.push(z); } if (ring.length > 19) { g2.fillStyle = col; g2.globalAlpha = .1; g2.beginPath(); g2.moveTo(...p); for (const z of ring) g2.lineTo(...z); g2.fill(); g2.globalAlpha = .5; g2.strokeStyle = col; g2.lineWidth = dp; g2.beginPath(); ring.forEach((z, i) => i ? g2.lineTo(...z) : g2.moveTo(...z)); g2.stroke(); g2.globalAlpha = 1; } }
      const L = S.mode === 0 ? C.sees.map(s => [s[1], s[0], s[6] || '', s[4] || '#5fd4ff']) : S.mode >= 2 ? (typeof C.hot === 'function' ? C.hot() : C.hot).filter(q => q[5]).map(q => [q, q[5], deg(q[4]), '#ffb35c']) : []; const pts = L.map(q => at(q[0].slice(0, 3))); for (const p of pts) if (p) used.push([p[0] - 4 * dp, p[1] - 4 * dp, p[0] + 4 * dp, p[1] + 4 * dp]); L.forEach(([q, a, s, col], i) => { const p = pts[i]; if (p && p[0] > 0 && p[0] < right && p[1] > top - 10 && p[1] < low && text(p[0], p[1], a, s, col)) dot(p[0], p[1], col); });
    }
  }

  // ---------- buttons and words ----------
  const CSS = `.nxs-on [data-nx=numbers],.nxs-on [data-nx=versions],.nxs-on [data-nx=actions],.nxs-on [data-nx=tag],.nxs-on [data-nx=title],.nxs-on #vplay{display:none!important}.nxs-on [data-nx=labels],.nxs-on #hot,.nxs-on #hot *,.nxs-on #lbl,.nxs-on #pins *{visibility:hidden!important}.nxsB{position:absolute;z-index:6;display:none;gap:.1rem;border-radius:2rem;padding:.22rem;white-space:nowrap;max-width:calc(100% - .6rem);transform:translateX(-50%)}.nxs-on .nxsB{display:flex}.nxsB button,.nxsC button{border:0;background:none;border-radius:2rem;color:inherit;font:500 .88rem/1.2 Figtree,Arial,sans-serif;padding:.42rem .85rem;min-height:1.95rem;cursor:pointer}.nxsB button:hover,.nxsC button:hover{background:var(--soft)}.nxsB button[aria-pressed=true]{background:var(--soft2)}.nxsC button[aria-pressed=true]{background:var(--soft2)}.nxsB button:focus-visible,.nxsC button:focus-visible{outline:2px solid var(--link);outline-offset:1px}.nxsC{position:absolute;z-index:6;display:none;transform:translate(-50%,0);width:min(36rem,calc(100% - 1rem));padding:.6rem .95rem .75rem;border-radius:1rem;font:400 .92rem/1.42 Figtree,Arial,sans-serif}.nxs-on .nxsC{display:block}@media (max-width:860px){.nxsC{font-size:.82rem;line-height:1.34;padding:.4rem .75rem .5rem}.nxsC .k{margin-top:.25rem}.nxsC .k.kf{display:none}.nxsC button,.nxsB button{font-size:.82rem;padding:.36rem .7rem;min-height:1.8rem}}.nxs-on [data-nx=views] button:not([data-nx])[aria-pressed=true]{background:none!important;color:inherit!important;box-shadow:none!important}.nxsC .t{display:flex;flex-wrap:wrap;gap:.2rem;align-items:center;justify-content:space-between;margin:-.15rem -.4rem .25rem}.nxsC p{margin:0}.nxsC .k{display:flex;gap:.6rem;align-items:center;margin-top:.5rem;font-size:.8rem;color:var(--mut);white-space:nowrap}.nxsC .k i{flex:1;height:.55rem;border-radius:.3rem;background:linear-gradient(90deg,#00000a,#29055c,#8c0d6b,#e6401f,#ff9e0d,#fff28c,#fff)}.nxsC .k u{text-decoration:none;display:inline-flex;gap:.35rem;align-items:center;margin-right:.9rem}.nxsC .k u::before{content:"";width:.7rem;height:.7rem;border-radius:50%;background:var(--d)}.nxsO{position:absolute;pointer-events:none!important;z-index:1}.nxsP{margin-top:1.8rem}.nxsP table{width:100%;border-collapse:collapse;font-size:.92rem;margin:.6rem 0}.nxsP td,.nxsP th{text-align:left;vertical-align:top;padding:.55rem .6rem .55rem 0;border-top:1px solid var(--line);font-weight:400}.nxsP th{font-weight:600;width:34%}.nxsP p{margin:.3rem 0 0}@media(max-width:860px){.nxsB button{padding:.36rem .62rem;font-size:.8rem}.nxsC{font-size:.82rem;padding:.45rem .75rem .55rem}.nxsC button{font-size:.78rem;padding:.3rem .6rem;min-height:1.75rem}}`;
  const SAY = [['Where each sensor sits, and the way it looks.', 'What your eyes would see. Lights show, and almost nothing else.'], ['Starlight and stray light, made much brighter. It shows shape, not heat.', 'Starlight, made much brighter. It shows shapes, but nothing says which ones are alive.'], ['Painted by temperature, not by light. Glass blocks heat, so you cannot see in, and the heat camera needs a window of its own.', 'Painted by temperature. Anything warm stands out, and lamps that give off light but little heat fade away.'], ['One picture from all of them. Orange is heat, blue lines are laser distance, and the gray is night vision.', 'One picture from all of them. Each find is named, with how far it is and which sensors saw it.']];
  function place() { if (!S.on) return; const v = $('[data-nx="views"]'); if (!v) return; const p = box.offsetParent || box.parentNode, a = v.getBoundingClientRect(), b = p.getBoundingClientRect(); box.style.left = card.style.left = (a.left + a.width / 2 - b.left) + 'px'; box.style.top = (a.top - b.top - box.offsetHeight - 6) + 'px'; const hd = $('header'), hy = hd ? hd.getBoundingClientRect().bottom - b.top + 8 : 60; card.style.top = Math.max(hy, 8) + 'px'; const half = card.offsetWidth / 2, x = a.left + a.width / 2 - b.left; card.style.left = Math.max(half + 4, Math.min(x, b.width - half - 4)) + 'px'; }
  function ui() {
    document.documentElement.classList.toggle('nxs-on', S.on); $('[data-nx="sensors-open"]')?.setAttribute('aria-pressed', S.on); box.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === S.mode)); if (!S.on) return;
    if (S.on) $('[data-nx="views"]')?.querySelectorAll('button:not([data-nx])').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const rg = S.out ? C.out.range || [36, 104] : C.range || [48, 260], say = (S.out ? C.out.say : C.say)?.[S.mode] || (S.mode === 3 && !S.out && C.lidar === false ? 'One picture from both. Orange is heat and the gray is night vision. Nothing is sent out to make it.' : SAY[S.mode][S.out ? 1 : 0]); card.innerHTML = `<div class="t"><b>${S.out ? C.out.title : MODES[S.mode]}</b><span><button data-o="0" aria-pressed="${!S.out}">At the aircraft</button><button data-o="1" aria-pressed="${S.out}">Looking out</button></span></div><p>${say}</p>` + (S.mode === 2 ? `<div class="k"><span>${deg(rg[0])}</span><i></i><span>${deg(rg[1])}</span></div>` : S.mode === 3 ? `<div class="k kf"><u style="--d:#ffb35c">heat</u>${noLid() ? '' : '<u style="--d:#5fd4ff">laser distance</u>'}<u style="--d:#c9d6e6">night vision</u></div>` : '');
    card.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { S.out = b.dataset.o === '1'; t0 = now(); if (S.out && S.mode === 0) { } ui(); })); place(); requestAnimationFrame(place);
  }
  const noLid = () => C.lidar === false || (S.out && C.out.lidar === false);
  S.set = (on, mode = S.mode, out = S.out) => { if (on && !S.on) t0 = now(); if (mode !== S.mode) t0 = now() - 1; S.on = on; S.mode = mode; S.out = out; ui(); };
  S.root = () => C && C.root();
  S.open = () => { S.on ? S.set(false) : S.set(true, 3, false); };

  // o: THREE, root(), hot [[x,y,z,radius,F,name]], sees [[name,[at],[way],length,color,degrees,note]], out {make,at,pitch,fov,...}, list [[sensor, what it does and what blinds it]]
  S.setup = o => {
    C = { amb: 62, ...o }; T = o.THREE; hotU = { amb: { value: C.amb }, m: { value: C.m || 1 }, n: { value: 0 }, inv: { value: new T.Matrix4() }, h: { value: [...Array(24)].map(() => new T.Vector4()) }, t: { value: Array(24).fill(0) } };
    U = { tV: { value: null }, tH: { value: null }, uMd: { value: 0 }, uTm: { value: 0 }, uA: { value: 0 }, uB: { value: 1 }, uAmb: hotU.amb, uHot: { value: 80 }, uLid: { value: 1 }, uStep: { value: 1 }, uSr: { value: 0 }, uOut: { value: 0 }, uEx: { value: 1 }, uCv: { value: 1 }, uPx: { value: new T.Vector2() } }; qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: comp })); quad.frustumCulled = false; qs.add(quad);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); ov = document.createElement('canvas'); ov.className = 'nxsO'; ov.setAttribute('aria-hidden', 'true'); g2 = ov.getContext('2d');
    const v = $('[data-nx="views"]'), host = v.parentNode; box = document.createElement('div'); box.className = 'nxsB card'; box.dataset.nx = 'sensors'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Sensors'); box.innerHTML = MODES.map(m => `<button aria-pressed="false">${m}</button>`).join(''); card = document.createElement('div'); card.className = 'nxsC card'; card.setAttribute('role', 'status'); host.append(box, card); box.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => S.set(true, i)));
    // the labs rebuild their camera chips, so the Sensors chip is put back whenever that happens
    const chip = () => { const L = [...v.querySelectorAll('button')]; if (L.some(b => b.dataset.nx === 'sensors-open') || !/^Hero/.test(L[0]?.textContent.trim() || '')) return; const b = document.createElement('button'); b.textContent = 'Sensors'; b.dataset.nx = 'sensors-open'; b.setAttribute('aria-pressed', S.on); b.addEventListener('click', e => { e.stopPropagation(); S.open(); }); v.insertBefore(b, L[4] || null); if (v.scrollWidth > v.clientWidth + 1) requestAnimationFrame(() => dispatchEvent(new Event('resize'))); }; new MutationObserver(() => { chip(); place(); }).observe(v, { childList: true }); chip();
    document.addEventListener('click', e => { if (S.on && e.target.closest?.('[data-nx="views"] button:not([data-nx]),[data-nx="dock"] button,[data-nx="panel"] button,[data-nx="mark"]')) S.set(false); }, true); addEventListener('resize', place); addEventListener('keydown', e => { if (e.key === 'Escape' && S.on) S.set(false); });
    const list = () => { const d = document.createElement('div'); d.className = 'nxsP'; d.innerHTML = `<h3>What it sees with</h3><p class="mut">${o.intro}</p><table>${o.list.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table><p class="sm mut">Temperatures and pictures are estimates. ${o.todo}</p>`; return d; };
    // some labs redraw their whole panel, so the list and the links to the other aircraft go back in each time
    if (o.fleet) { const p = $('[data-nx="panel"]'), put = () => { const q = $('#pin', p) || p, first = $('[data-nx="dock"] button'); if (!first || first.getAttribute('aria-selected') !== 'true' || $('.nxf', p) || !q.children.length) return; q.append(list()); q.insertAdjacentHTML('beforeend', o.fleet); }; new MutationObserver(put).observe(p, { childList: true, subtree: true }); setTimeout(put, 0); } else $('[data-nx="fleet"]')?.before(list());
  };
})();
