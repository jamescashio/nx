// One sky, written once, drawn twice: behind the aircraft and on its belly. That is the whole trick.
import { THREE } from './kit.js';
export const skyU = { sTop: { value: new THREE.Color() }, sHor: { value: new THREE.Color() }, sSun: { value: new THREE.Vector3(.3, .8, .2).normalize() }, sSunC: { value: new THREE.Color() }, sClC: { value: new THREE.Color() }, sClD: { value: new THREE.Color() }, sCov: { value: 0 }, sStar: { value: 0 }, sT: { value: 0 } };
export const SKYG = `uniform vec3 sTop,sHor,sSun,sSunC,sClC,sClD;uniform float sCov,sStar,sT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n21(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 sky(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(sHor,sTop,pow(y,.5));float sd=max(dot(d,sSun),0.);c+=sSunC*(pow(sd,1400.)*9.+pow(sd,60.)*.22+pow(sd,7.)*.09);
vec2 sp=d.xz/(d.y+.55)*64.;float sw=clamp(max(length(dFdx(sp)),length(dFdy(sp)))*1.25,.006,.1);if(sStar>.01&&d.y>0.){vec2 p=sp;for(int k=0;k<2;k++){vec2 i=floor(p),f=fract(p)-.5;float h=h21(i+float(k)*17.);if(h>.8){vec2 o=(vec2(h21(i+3.),h21(i+9.))-.5)*.7;float r=length(f-o),b=pow(h21(i+5.),5.);c+=sStar*mix(vec3(.75,.85,1.2),vec3(1.2,1.,.8),h21(i+2.))*(.25+3.2*b)*smoothstep(sw*(1.+.8*b),0.,r);}p=p*.53+11.;sw*=.53;}float mw=fbm(d.xz*3.+d.y)*exp(-pow((d.x*.6+d.z*.8-.12)*3.2,2.));c+=sStar*vec3(.05,.055,.075)*mw*1.5;}
if(sCov>.01&&d.y>.015){vec2 p=d.xz/(d.y+.1)*1.35+sT*vec2(.006,.0025)+4.;float w=fbm(p*.8)*.9,f=fbm(p*1.5+w),f2=fbm(p*1.5+w+sSun.xz*.16);float m=smoothstep(1.-sCov,1.28-sCov,f);c=mix(c,mix(sClD,sClC,clamp(.55+(f-f2)*3.4+.45*(1.-m),0.,1.)),m*smoothstep(.015,.2,d.y));}return c;}`;
const C = (u, r, g, b) => skyU[u].value.setRGB(r, g, b);
export const LOOKS = {
  clear: () => { C('sTop', .1, .27, .72); C('sHor', .55, .74, .98); C('sSunC', 1.5, 1.35, 1.1); C('sClC', 1.2, 1.2, 1.22); C('sClD', .62, .68, .8); skyU.sCov.value = .12; skyU.sStar.value = 0; skyU.sSun.value.set(.55, .62, -.42).normalize(); },
  broken: () => { C('sTop', .1, .25, .64); C('sHor', .55, .7, .92); C('sSunC', 1.1, 1, .85); C('sClC', 1.35, 1.34, 1.32); C('sClD', .44, .5, .62); skyU.sCov.value = .56; skyU.sStar.value = 0; skyU.sSun.value.set(.5, .6, -.5).normalize(); },
  over: () => { C('sTop', .56, .6, .66); C('sHor', .7, .74, .78); C('sSunC', .05, .05, .05); C('sClC', .74, .77, .82); C('sClD', .46, .5, .56); skyU.sCov.value = .78; skyU.sStar.value = 0; skyU.sSun.value.set(.4, .8, -.3).normalize(); },
  dusk: () => { C('sTop', .035, .055, .17); C('sHor', .85, .36, .17); C('sSunC', .5, .22, .1); C('sClC', .8, .34, .26); C('sClD', .09, .07, .16); skyU.sCov.value = .44; skyU.sStar.value = .12; skyU.sSun.value.set(.9, .07, -.4).normalize(); },
  fday: () => { C('sTop', .028, .165, .62); C('sHor', .8, 1.02, 1.2); C('sSunC', 0, 0, 0); skyU.sCov.value = 0; skyU.sStar.value = 0; }, fsunset: () => { C('sTop', .012, .026, .12); C('sHor', .72, .3, .24); C('sSunC', 0, 0, 0); skyU.sCov.value = 0; skyU.sStar.value = 0; }, fnight: () => { C('sTop', .0006, .0015, .004); C('sHor', .008, .02, .08); C('sSunC', 0, 0, 0); skyU.sCov.value = 0; skyU.sStar.value = 0; },
  stars: () => { C('sTop', .004, .007, .018); C('sHor', .022, .032, .06); C('sSunC', 0, 0, 0); C('sClC', .03, .035, .05); C('sClD', .01, .012, .02); skyU.sCov.value = .06; skyU.sStar.value = 1; skyU.sSun.value.set(.3, .8, .3).normalize(); }
};
export const look = k => LOOKS[k]();
look('broken');
export const dome = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...skyU, gnd: { value: new THREE.Color(.05, .07, .05) } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: SKYG + 'uniform vec3 gnd;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=sky(n);c=mix(gnd*(.4+sHor),c,smoothstep(-.004,.004,n.y));gl_FragColor=vec4(c,1.);}' })); m.renderOrder = -10; m.frustumCulled = false; return m; };
