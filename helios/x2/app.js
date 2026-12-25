// Page logic: flight phases, system cards, regen and range calculators. The 3D model lives in model.js and reads window.AX.
const $=i=>document.getElementById(i),N=(v,d=0)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const KT=.514444,W=5100*.45359237*9.80665,S=14,K=1/(Math.PI*16.5*.85),CD0=.019,LD=.5*Math.sqrt(1/(K*CD0)),EP=.85*.93,R25=.5489,REG=.54;
const drag=(v,r)=>{const q=.5*r*v*v,c=W/(q*S);return q*S*(CD0+K*c*c)},sig=h=>Math.pow(1-2.25577e-5*h,4.2559);
const cruiseKW=kt=>drag(kt*KT,R25)*kt*KT/EP/1e3;
function descent(ft,deg,eas){const h=ft*.3048,g=deg*Math.PI/180,d=drag(eas*KT,1.225),pe=W*h/3.6e6,dr=d*h/Math.sin(g)/3.6e6,ex=pe-dr;
  let t=0;for(let i=0;i<60;i++){const z=h*(i+.5)/60;t+=h/60/(Math.sin(g)*eas*KT/Math.sqrt(sig(z)))}
  const back=Math.max(0,ex*REG),vt=eas*KT/Math.sqrt(sig(h));
  return{pe,dr:Math.min(dr,pe),loss:Math.max(0,ex)-back,back,short:ex<0?-ex:0,min:t/60,kw:back/(t/3600),fpm:vt*Math.sin(g)*196.85,nm:h/Math.tan(g)/1852,glide:h*LD/1852}}
const PP=[['Turbine','gen'],['Battery','bat'],['Motors','mot'],['Wheels','whl']];
const D5=descent(25000,5,130);
// positive battery = giving power; negative = being charged
const MODES=[
{id:'climb',n:'Climb',v:150,a:6000,gen:280,bat:560,mot:840,whl:0,p:9,t:'Climb: everything at once',d:'Pack and turbine together give 840 kW (1,126 hp), good for about 5,100 ft/min (26 m/s) near sea level. On any two motors she still climbs about 2,300 ft/min (12 m/s).'},
{id:'cruise',n:'Cruise',v:271,a:25000,gen:280,bat:0,mot:280,whl:0,p:0,t:'Cruise: the turbine carries it',d:'271 KTAS (502 km/h) at FL250 uses all 280 kW from the generator, so the pack stays full. Exhaust and motor heat warm the cabin and keep ice off the wing.'},
{id:'dash',n:'Dash',v:315,a:25000,gen:280,bat:137,mot:417,whl:0,p:-1,t:'Dash: the pack fills the gap',d:'315 KTAS (583 km/h) takes about 417 kW. The pack adds 137 kW for about 38 minutes, then she settles back to 271 KTAS.'},
{id:'regen',n:'Regen descent',v:151,a:10000,gen:0,bat:-40,mot:-40,whl:0,p:-5,t:'Regen descent: props become turbines',d:`Pull the lever aft and the inboard blades flatten so the air drives them. A 5° descent from FL250 puts about ${N(D5.back,1)} kWh back. The tip props run at zero torque, because reversing their swirl would hurt the wing.`},
{id:'land',n:'Landing',v:60,a:0,gen:0,bat:-15,mot:0,whl:-15,p:0,t:'Landing: the wheels harvest too',d:'Hub motors recover about 0.18 kWh per landing. That is small, but it covers about a mile (1.6 km) of silent taxi with the props stopped, and it spares the brakes.'},
{id:'charge',n:'Fast charge',v:0,a:0,gen:0,bat:-500,mot:0,whl:0,p:0,t:'Fast charge: the same plug as the car',d:'A nose port takes up to 500 kW on an 800 V class pack. 10% to 80% is 77 kWh, about 14 minutes if the session averages 330 kW.'},
{id:'home',n:'Power the house',v:0,a:0,gen:0,bat:11.5,mot:0,whl:0,p:0,t:'Power the house: 11.5 kW out',d:'In a hangar at home the pack can feed the house through the same port. At 29 kWh a day, 95 kWh lasts about three days, and the turbine can top it up outdoors.'}];
const I={prop:'<circle cx="24" cy="24" r="4"/><path d="M24 20c-2-8 0-14 4-17 2 6 1 12-2 17M27 26c8 2 13 6 14 11-6 0-11-4-15-8M21 26c-5 6-11 9-16 7 2-5 8-9 15-9"/>',wheel:'<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="8"/><path d="M24 6v10M24 32v10M6 24h10M32 24h10"/>',heat:'<path d="M6 34h36M12 28c-4-6 4-8 0-14M24 28c-4-6 4-8 0-14M36 28c-4-6 4-8 0-14"/>',valve:'<rect x="8" y="14" width="32" height="20" rx="5"/><path d="M14 14V6M24 14V6M34 14V6M14 34v8M24 34v8M34 34v8"/><circle cx="24" cy="24" r="5"/>',sun:'<circle cx="24" cy="16" r="7"/><path d="M24 2v3M10 16H7M41 16h-3M8 42l5-12h22l5 12zM24 30v12M11 36h26"/>',bat:'<rect x="5" y="14" width="34" height="20" rx="4"/><path d="M43 21v6M24 17l-6 8h8l-5 7"/>',motor:'<rect x="10" y="12" width="24" height="24" rx="4"/><path d="M34 24h10M16 12v24M22 12v24M28 12v24"/>',turb:'<path d="M4 14l26 5v10L4 34zM30 19l14-5v20l-14-5M10 16v16M17 17v14"/>',plug:'<path d="M16 6v10M32 6v10M11 16h26v8a13 13 0 0 1-26 0zM24 37v8"/>',wire:'<circle cx="24" cy="24" r="17"/><circle cx="24" cy="7" r="3"/><circle cx="39" cy="32" r="3"/><circle cx="9" cy="32" r="3"/><path d="M24 16v16M19 26h10"/>',eye:'<path d="M3 24c10-16 32-16 42 0-10 16-32 16-42 0z"/><circle cx="24" cy="24" r="7"/>',sat:'<path d="M8 40c0-14 10-24 24-24M8 40l14-14M32 6a10 10 0 0 1 10 10M33 13a4 4 0 0 1 3 3"/>'};
const SYS=[
['props','prop','Prop regen, inboard pair','🟢 Flying on trainers','Pipistrel’s recuperation prop flew 27% more circuits per charge. Here only the inboard pair harvests, with blades that flip to turbine pitch.','regen'],
['wheel','wheel','Wheel regen and electric taxi','🟡 Needs aircraft hubs','Motors inside the main wheels brake on landing and drive the taxi, so props and turbine stay off near people.','land'],
['recup','heat','Exhaust recuperator','🟡 Heavy at this size','The turbine’s hot exhaust preheats its own intake air. Estimated 20% fuel saving for 90 lb (41 kg), worth it on long trips only.','cruise'],
['valve','valve','Heat pump with eight way valve','🟢 In Tesla cars','Heat from motors, inverters and generator goes to the cabin, the pack or the wing leading edge instead of overboard.','cruise'],
['solar','sun','Solar wing skin','🟢 Flying on Helios Horizon','86 sq ft (8 m²) of cells peak near 1.9 kW. A sunny Pensacola day parked adds roughly 9 kWh, about 15 NM.','home'],
['pack','bat','4680 type pack','🟡 Needs fire containment','1,200 cells, 200 in series by 6, about 740 V and 110 kWh. All 1,200 are drawn at true size in the model.','charge'],
['motor','motor','Carbon sleeve motors','🟢 In the Plaid','Four at 210 kW each. Wrapping the rotor in carbon lets it spin near 20,000 rpm, so the motor stays small behind its gearbox.','climb'],
['turbine','turb','Turbine generator','🟡 Integration work','280 kW, flat rated from a 650 shp class core. It never drives a prop, so it can run at its best speed or stay off.','cruise'],
['port','plug','Fast charge and home power','🟢 In the Cybertruck','One nose port: up to 500 kW in on V4 stalls, 11.5 kW out to a house. Bags ride in a front trunk behind it.','charge'],
['lever','wire','One lever, by wire, 48 V','🟡 Needs certified redundancy','Forward is thrust, the detent is a clean glide, aft is regen. Three channel controls ride a 48 V ring with Ethernet data, like the Cybertruck’s.','regen'],
['vision','eye','360° vision and auto land','🔴 Needs proof','Eight cameras paint the see through cockpit. Lidar and a radar altimeter back them up, because cameras alone are not enough to land on. The whole aircraft parachute is the last resort.','land'],
['link','sat','Satellite link, sentry, updates','🟡 Needs approval path','Flat antenna on the spine. Cameras watch the ramp while parked. Signed software updates install on the ground only, after the owner approves.','home']];
const AX=window.AX={mode:MODES[1],sys:null,skin:.5,spin:true,MODES,SYS,on:[]};const ping=w=>AX.on.forEach(f=>f(w));
// text size
{let f=17;try{f=+localStorage.ax2fs||17}catch{}const set=v=>{f=Math.min(24,Math.max(14,v));document.documentElement.style.fontSize=f+'px';try{localStorage.ax2fs=f}catch{}};set(f);$('fm').onclick=()=>{set(f-1.5);drawAll()};$('fp').onclick=()=>{set(f+1.5);drawAll()}}
// dials
function dial(id,max,step,lab,unit){const A=v=>-130+260*v/max;let s='<circle cx="100" cy="94" r="80" fill="#050d1e" stroke="#25406f" stroke-width="3"/>';
  for(let v=0;v<=max;v+=step){const a=(A(v)-90)*Math.PI/180,c=Math.cos(a),q=Math.sin(a);s+=`<path d="M${100+74*c} ${94+74*q}L${100+64*c} ${94+64*q}" stroke="#f1f5ff" stroke-width="2.5"/><text x="${100+51*c}" y="${99+51*q}" text-anchor="middle" font-size="13" fill="#afbfdd">${unit(v)}</text>`}
  $(id).innerHTML=s+`<g class="needle" style="transform-origin:100px 94px"><path d="M97 100 100 30 103 100z" fill="#f5c451"/></g><circle cx="100" cy="94" r="7" fill="#f5c451"/><text x="100" y="152" text-anchor="middle" font-size="17" font-weight="700" fill="#fff"></text><text x="100" y="167" text-anchor="middle" font-size="12" fill="#afbfdd"></text><text x="100" y="20" text-anchor="middle" font-size="0">${lab}</text>`;
  const T=$(id).querySelectorAll('text'),n=T.length;return(v,a,b)=>{$(id).querySelector('.needle').style.transform=`rotate(${A(v)}deg)`;T[n-3].textContent=a;T[n-2].textContent=b}}
const setV=dial('d0',350,50,'Airspeed',v=>v),setA=dial('d1',30000,5000,'Altitude',v=>v/1000);
$('pw').innerHTML=PP.map(([n,k])=>`<div class="pw"><span>${n}</span><span class="trk"><i id="b-${k}"></i></span><b class="num" id="v-${k}"></b></div>`).join('')+'<p style="font-size:.88rem">Left of the line is energy coming back in. Right is energy going out. Bars use a square root scale so small flows still show.</p>';
$('modes').innerHTML=MODES.map(m=>`<button data-m="${m.id}">${m.n}</button>`).join('');
function setMode(id){const m=AX.mode=MODES.find(x=>x.id===id);document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===id));$('mt').textContent=m.t;$('md').textContent=m.d;
  setV(m.v,m.v+' KTAS',N(m.v*1.852)+' km/h');setA(m.a,N(m.a)+' ft',N(m.a*.3048)+' m');
  for(const[,k]of PP){const v=m[k],w=Math.sqrt(Math.abs(v)/840)*(v<0?40:60),b=$('b-'+k);b.style.left=v<0?40-w+'%':'40%';b.style.width=w+'%';b.style.background=v<0?'var(--grn)':'var(--gold)';$('v-'+k).textContent=(v>0?'+':v<0?'−':'')+N(Math.abs(v),v%1?1:0)+' kW'}
  ping('mode')}
$('modes').onclick=e=>{const b=e.target.closest('button');if(b){AX.sys=null;marks();setMode(b.dataset.m)}};
const marks=()=>{$('title').style.opacity=AX.sys?0:1;document.querySelectorAll('#sys button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===AX.sys))};
$('sys').innerHTML=SYS.map(([id,ic,n,s,t])=>`<button data-s="${id}"><svg viewBox="0 0 48 48" fill="none" stroke="#f5c451" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[ic]}</svg><h3>${n}</h3><span class="s">${s}</span><p>${t}</p></button>`).join('');marks();
$('sys').onclick=e=>{const b=e.target.closest('button');if(!b)return;AX.sys=b.dataset.s;marks();setMode(SYS.find(s=>s[0]===AX.sys)[5]);ping('sys');$('hero').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
$('skin').oninput=e=>AX.skin=e.target.value/100;
$('spin').onclick=e=>{AX.spin=!AX.spin;e.target.setAttribute('aria-pressed',AX.spin)};
for(const[i,w]of[['zi','in'],['zo','out'],['home','home']])$(i).onclick=()=>{if(w==='home'){AX.sys=null;marks()}ping(w)};
document.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>$('sh').firstElementChild.style.width=b.dataset.z*100+'%');
// charts
const T=(x,y,t,o='')=>`<text x="${x}" y="${y}" fill="#afbfdd" font-size="14" ${o}>${t}</text>`;
function drawRegen(){const ft=+$('ra').value,g=+$('rg').value,v=+$('rv').value,d=descent(ft,g,v);
  $('rao').textContent=`${N(ft)} ft (${N(ft*.3048)} m)`;$('rgo').textContent=g.toFixed(1)+'°';$('rvo').textContent=`${v} kt (${N(v*1.852)} km/h)`;
  $('rk').textContent=N(d.back,1)+' kWh';$('rk2').textContent=d.back>.05?`back in the pack, worth ${N(d.back/.614)} NM (${N(d.back/.614*1.852)} km) at best glide speed. Average ${N(d.kw)} kW over ${N(d.min)} min, starting down at ${N(d.fpm/10)*1?N(Math.round(d.fpm/50)*50):0} ft/min (${N(d.fpm/196.85,1)} m/s).`:'back. The airframe drag eats all of it, so she needs a little power to hold this path.';
  const w=$('rc').clientWidth,H=250,x0=54,x1=w-16,y0=34,y1=H-34,mx=Math.max(d.glide,d.nm)*1.02,X=n=>x1-(x1-x0)*n/mx,Y=f=>y1-(y1-y0)*f/25000;$('rc').setAttribute('viewBox',`0 0 ${w} ${H}`);$('rc').setAttribute('height',H);
  let s='';for(const f of[0,10000,20000])s+=`<path d="M${x0} ${Y(f)}H${x1}" stroke="#25406f"/>`+T(x0-8,Y(f)+5,f?f/1000+'k ft':'0','text-anchor="end"');
  s+=`<path d="M${X(d.glide)} ${Y(ft)}L${X(0)} ${Y(0)}" stroke="#7dd3fc" stroke-width="3" fill="none" stroke-dasharray="8 6"/><path d="M${X(Math.max(d.glide,d.nm))} ${Y(ft)}H${X(d.nm)}" stroke="#f5c451" stroke-width="4"/><path d="M${X(d.nm)} ${Y(ft)}L${X(0)} ${Y(0)}" stroke="#4ade80" stroke-width="5" stroke-linecap="round"/>`;
  s+=T(x0+4,H-8,`${N(Math.max(d.glide,d.nm))} NM (${N(Math.max(d.glide,d.nm)*1.852)} km) out`)+(d.glide-d.nm>18?T(X((d.glide+d.nm)/2),Y(ft)+22,'level cruise','text-anchor="middle" style="fill:#f5c451"'):'')+T(x1,H-8,'Runway','text-anchor="end"');
  s+=`<text x="${x1}" y="${18}" text-anchor="end" font-size="14" fill="#4ade80">Green: ${g.toFixed(1)}° regen descent, ${N(d.nm)} NM</text><text x="${x0}" y="${18}" font-size="14" fill="#7dd3fc">${w>560?'Dashed: long clean glide':''}</text>`;$('rc').innerHTML=s;
  const rows=[['Height energy',d.pe,'#7dd3fc'],['Airframe drag',d.dr,'#7487ab'],['Prop and charging loss',d.loss,'#c2741f'],['Back in the pack',d.back,'#4ade80']];
  $('rb').innerHTML=rows.map(([n,k,c])=>`<div class="bar"><span>${n}</span><span><i style="width:${k/d.pe*(innerWidth<600?56:74)}%;background:${c}"></i>${N(k,1)} kWh</span></div>`).join('');
  const ex=Math.max(0,d.glide-d.nm)*.614,net=ex-d.back;$('rvd').textContent=net>.5?`The honest comparison: gliding early from ${N(d.glide)} NM out saves ${N(ex,1)} kWh of cruise power, so the clean glide still beats this regen descent by ${N(net,1)} kWh. Use regen when terrain, traffic or ATC keeps you high and you must come down fast.`:'At this angle the path is already close to her natural glide, so there is little to gain either way.'}
const RES=.75*cruiseKW(156);
function range(kt,lb,rec){const e=110*.95+lb/(rec?.48:.6)*.7457*.95-RES;return Math.max(0,((e*3.6e6*EP-W*7620)/drag(kt*KT,R25)+7620*LD)/1852)}
function drawRange(){const f=+$('fu').value,v=+$('tv').value,r=$('rec').checked,nm=range(v,f,r),left=1000-f-(r?90:0);
  $('fuo').textContent=`${f} lb (${N(f*.4536)} kg)`;$('tvo').textContent=`${v} KTAS (${N(v*1.852)} km/h)`;$('rn').textContent=N(Math.round(nm/5)*5)+' NM';
  $('rn2').textContent=`(${N(Math.round(nm*1.852/10)*10)} km), about ${(nm/v).toFixed(1)} hours. ${left>=0?`${left} lb (${N(left*.4536)} kg) left for people and bags: ${left>=800?'four':left>=600?'three':left>=400?'two':left>=200?'one':'no one'} at 200 lb each.`:'Over the 1,000 lb useful load. Take some fuel out.'}`;
  const w=$('rr').clientWidth,H=390,x0=58,x1=w-20,y0=26,y1=H-46,X=k=>x0+(x1-x0)*(k-150)/180,Y=n=>y1-(y1-y0)*n/2000;$('rr').setAttribute('viewBox',`0 0 ${w} ${H}`);$('rr').setAttribute('height',H);let s='';
  for(let n=0;n<=2000;n+=500)s+=`<path d="M${x0} ${Y(n)}H${x1}" stroke="#25406f"/>`+T(x0-8,Y(n)+5,N(n),'text-anchor="end"');for(const k of[160,200,240,280,320])s+=T(X(k),y1+20,k,'text-anchor="middle"');
  s+=T(x1,H-6,'Cruise, KTAS','text-anchor="end"')+T(x0,16,'Range, NM');
  const ln=(lb,c,wd)=>{let p='';for(let k=156;k<=271;k+=5)p+=(p?'L':'M')+X(k).toFixed(1)+' '+Y(range(k,lb,r)).toFixed(1);return`<path d="${p}" fill="none" stroke="${c}" stroke-width="${wd}"/>`};
  for(const lb of[200,400,600,800])if(Math.abs(lb-f)>60)s+=ln(lb,'#4a6aa5',2)+T(X(272)+4,Y(range(271,lb,r))+5,w>560?lb+' lb fuel':lb+' lb');
  s+=ln(f,'#f5c451',4)+`<circle cx="${X(v)}" cy="${Y(nm)}" r="8" fill="#fff" stroke="#f5c451" stroke-width="4"/>`;
  const a=X(315),b=Y(1350);s+=`<path d="M${a-8} ${b-8}l16 16m0-16l-16 16" stroke="#fda4af" stroke-width="4"/><text x="${a+8}" y="${b-18}" text-anchor="end" font-size="14" fill="#fda4af">Rev 5 claim, 315 KTAS</text>`;$('rr').innerHTML=s}
function drawAll(){drawRegen();drawRange()}
for(const i of['ra','rg','rv'])$(i).addEventListener('input',drawRegen);for(const i of['fu','tv','rec'])$(i).addEventListener('input',drawRange);
const chartRO=new ResizeObserver(drawAll);chartRO.observe($('rc'));chartRO.observe($('rr'));drawAll();setMode('cruise');
// sound: synthesised prop hum, plus a whine while harvesting
{let a,h,n,q;const tune=()=>{if(!a)return;const m=AX.mode,t=a.currentTime,f=40+m.v*.28;h.frequency.setTargetAtTime(f,t,.6);q.frequency.setTargetAtTime(m.mot<0?620:m.id==='charge'?180:f*8,t,.8);n.gain.setTargetAtTime(m.v||m.id==='charge'?.07:.004,t,.5)};AX.on.push(w=>w==='mode'&&tune());
$('snd').onclick=e=>{const on=e.target.getAttribute('aria-pressed')!=='true';e.target.setAttribute('aria-pressed',on);if(on){a=new AudioContext;n=a.createGain();n.gain.value=0;const l=a.createBiquadFilter();l.frequency.value=700;h=a.createOscillator();h.type='sawtooth';q=a.createOscillator();const g=a.createGain();g.gain.value=.12;h.connect(l);q.connect(g).connect(l);l.connect(n).connect(a.destination);h.start();q.start();tune()}else{a.close();a=null}}}
