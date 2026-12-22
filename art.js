/* Germ Warfare art, baked on first use and cached, with a handheld-console look.
   The plane you play in is sharp: shaded sprites with gently smoothed edges and drop shadows.
   Anything below that plane (the tissue floor, drifting cells) is out of focus. Sizes are in game units; each unit is PX art pixels (about 2 or 3, set to suit the screen). */
const ART=(()=>{
const TAU=Math.PI*2,DIRS=16,WHITE='#ffffff';
let PX=2;
const cache=new Map(),cols={};
const rgba=h=>cols[h]!==undefined?cols[h]:(cols[h]=((255<<24)|(parseInt(h.slice(5,7),16)<<16)|(parseInt(h.slice(3,5),16)<<8)|parseInt(h.slice(1,3),16))>>>0);
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

const setPx=v=>{if(v!==PX){PX=v;cache.clear()}};

/* ---------- rasteriser: drawn at twice the size, then averaged down to soften edges ---------- */
const SS=2;
const mix=(a,b,t)=>{const m=s=>Math.round(((a>>>s)&255)*(1-t)+((b>>>s)&255)*t);return((255<<24)|(m(16)<<16)|(m(8)<<8)|m(0))>>>0};
class Pix{
 constructor(uw,uh,flash){this.ow=Math.ceil(uw*PX/2)*2;this.oh=Math.ceil(uh*PX/2)*2;this.uw=this.ow/PX;this.uh=this.oh/PX;this.flash=flash;this.sp=PX*SS;this.w=this.ow*SS;this.h=this.oh*SS;this.d=new Uint32Array(this.w*this.h)}
 /* test(dx,dy,pad) returns how deep a point is (0 centre, 1 edge) or >1 outside */
 fill(x,y,ext,test,o){const pad=o.line?1/PX:0,lit3=o.shade||o.light;
  if(o.line){const line=o.shade?mix(rgba(o.line),rgba(o.shade),.18):rgba(o.line);this.scan(x,y,ext+pad,(dx,dy)=>test(dx,dy,pad)<=1?line:0)}
  const base=rgba(this.flash?WHITE:o.fill),dark=lit3&&rgba(o.shade||o.fill),hi=lit3&&(o.light?rgba(o.light):mix(base,rgba(WHITE),.35));
  this.scan(x,y,ext,(dx,dy)=>{const q=test(dx,dy,0);if(q>1)return 0;if(this.flash||!lit3)return base;
   /* treat the shape as a dome lit from the top left */
   let v=-(dx*.55+dy*.83)/ext*.9+Math.sqrt(1-q)*.45-.22;v=Math.round(v*7)/7;
   return v<0?mix(base,dark,Math.min(1,-v*2.2)):mix(base,hi,Math.min(1,v*1.5))})}
 scan(x,y,ext,f){const k=this.sp,cx=this.w/2+x*k,cy=this.h/2+y*k,e=ext*k+1;
  for(let j=Math.max(0,Math.floor(cy-e));j<Math.min(this.h,cy+e);j++)for(let i=Math.max(0,Math.floor(cx-e));i<Math.min(this.w,cx+e);i++){const c=f((i+.5-cx)/k,(j+.5-cy)/k);if(c)this.d[j*this.w+i]=typeof c==='string'?rgba(c):c}}
 ell(x,y,rx,ry,a,o){const ca=Math.cos(a),sa=Math.sin(a);this.fill(x,y,Math.max(rx,ry),(dx,dy,p)=>{const u=dx*ca+dy*sa,v=dy*ca-dx*sa;return(u/(rx+p))**2+(v/(ry+p))**2},o)}
 disc(x,y,r,o){this.ell(x,y,r,r,0,o)}
 capsule(x,y,half,r,a,o){const ca=Math.cos(a),sa=Math.sin(a);this.fill(x,y,half+r,(dx,dy,p)=>{const u=dx*ca+dy*sa,v=dy*ca-dx*sa,e=Math.max(0,Math.abs(u)-half);return(e*e+v*v)/((r+p)*(r+p))},o)}
 blob(x,y,r,rad,o){this.fill(x,y,r*1.6,(dx,dy,p)=>{const R=rad(Math.atan2(dy,dx))+p;return(dx*dx+dy*dy)/(R*R)},o)}
 ring(x,y,r,th,col){this.scan(x,y,r+th,(dx,dy)=>Math.abs(Math.hypot(dx,dy)-r)<=th/2?col:null)}
 line(x1,y1,x2,y2,w,col){const vx=x2-x1,vy=y2-y1,l=vx*vx+vy*vy||1,mx=(x1+x2)/2,my=(y1+y2)/2,h=Math.max(w/2,.36);
  this.scan(mx,my,Math.sqrt(l)/2+w,(dx,dy)=>{const px=dx+mx-x1,py=dy+my-y1,t=Math.max(0,Math.min(1,(px*vx+py*vy)/l));return(px-vx*t)**2+(py-vy*t)**2<=h*h?col:null})}
 done(){const img=new ImageData(this.ow,this.oh),o=img.data,d=this.d;
  for(let j=0;j<this.oh;j++)for(let i=0;i<this.ow;i++){let r=0,g=0,b=0,n=0;for(let v=0;v<SS;v++)for(let u=0;u<SS;u++){const c=d[(j*SS+v)*this.w+i*SS+u];if(c){r+=c&255;g+=(c>>>8)&255;b+=(c>>>16)&255;n++}}
   if(n){const t=(j*this.ow+i)*4;o[t]=r/n;o[t+1]=g/n;o[t+2]=b/n;o[t+3]=255*n/(SS*SS)}}
  const c=canvas(this.ow,this.oh);c.getContext('2d').putImageData(img,0,0);c.uw=this.uw;c.uh=this.uh;return c}
}
function bake(key,uw,uh,flash,draw){let im=cache.get(key);if(!im){const p=new Pix(uw,uh,flash);draw(p);im=p.done();cache.set(key,im)}return im}
const snap=v=>Math.round(v*PX)/PX;
const put=(c,im,x,y)=>c.drawImage(im,snap(x-im.uw/2),snap(y-im.uh/2),im.uw,im.uh);
/* a soft shadow lifts whatever is in the play plane off the tissue below */
function shadow(c,x,y,r){const rr=Math.round(r),key='sh'+rr;let im=cache.get(key);
 if(!im){const n=Math.ceil(rr*2.8*PX);im=canvas(n,n);const g=im.getContext('2d'),gr=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);gr.addColorStop(0,'rgba(45,12,52,.36)');gr.addColorStop(.6,'rgba(45,12,52,.24)');gr.addColorStop(1,'rgba(45,12,52,0)');g.fillStyle=gr;g.fillRect(0,0,n,n);im.uw=im.uh=n/PX;cache.set(key,im)}
 put(c,im,x+r*.3,y+r*.6)}
const dirOf=a=>((Math.round(a/TAU*DIRS)%DIRS)+DIRS)%DIRS;
const angOf=d=>d/DIRS*TAU;
const frameOf=(t,rate,n)=>((Math.floor(t*rate)%n)+n)%n;
function rng(seed){let s=seed*9301+49297;return()=>(s=(s*16807)%2147483647)/2147483647}

/* ---------- your cells ---------- */
const SKIN={
 neut:{fill:'#ffe0f0',shade:'#f0a9d0',light:'#ffffff',line:'#6d1259',amp:.12,n:5,seed:1,bias:.3},
 ally:{fill:'#f3d3e6',shade:'#d597bd',light:'#fff0f8',line:'#7d3a68',amp:.12,n:5,seed:1,bias:.3},
 mac:{fill:'#ddcdf5',shade:'#ab8ed6',light:'#f8f3ff',line:'#35145f',amp:.2,n:4,seed:3,bias:.36},
 lym:{fill:'#aed4ff',shade:'#6f9ee0',light:'#e6f3ff',line:'#122c6b',amp:.07,n:3,seed:5,bias:.25},
 plasma:{fill:'#8585e6',shade:'#5555b8',light:'#b9b9ff',line:'#17175a'}};
function cell(c,type,x,y,r,t,dir,fl,ally){const d=dirOf(dir),f=frameOf(t,6,4),kind=ally&&type==='neut'?'ally':type,rr=Math.round(r*2)/2;
 const im=bake(['c',kind,rr,d,f,fl?1:0].join(),rr*3.4,rr*3.4,fl,p=>drawCell(p,type,SKIN[kind],rr,angOf(d),f/4*TAU,fl));shadow(c,x,y,rr*1.05);put(c,im,x,y)}
function drawCell(p,type,k,r,a,ph,fl){const ca=Math.cos(a),sa=Math.sin(a),at=(u,v)=>[(u*ca-v*sa)*r,(u*sa+v*ca)*r],ink=col=>fl?'#ffd6ea':col;
 if(type==='plasma'){p.ell(0,0,r*1.22,r*.94,a,k);p.disc(...at(0,0),r*.32,{fill:ink('#d6d6ff')});const n=at(-.5,0);p.disc(...n,r*.52,{fill:ink('#3a2180'),line:'#17084a'});
  for(let i=0;i<6;i++){const q=i/6*TAU+a;p.disc(n[0]+Math.cos(q)*r*.3,n[1]+Math.sin(q)*r*.3,Math.max(.5,r*.1),{fill:ink('#a48cf0')})}p.disc(...n,Math.max(.5,r*.1),{fill:ink('#a48cf0')});return}
 p.blob(0,0,r,q=>r*(1+k.amp*.6*Math.sin(k.n*q+ph+k.seed)+k.amp*.4*Math.sin((k.n+2)*q-ph+k.seed*2)+k.bias*Math.max(0,Math.cos(q-a))**2),k);
 if(type==='neut'){for(let i=0;i<7;i++){const q=i*.95+ph/4;p.disc(Math.cos(q)*r*.68,Math.sin(q)*r*.68,.5,{fill:ink('#e06cb4')})}
  const L=[[-.44,.16,.25],[-.06,-.3,.29],[.4,.02,.27],[.12,.38,.22]].map(([u,v,s])=>[...at(u,v),s*r]);
  /* one joined, blue-grey nucleus, so it never reads as a clump of germs */
  const join=(w,col)=>{for(let i=1;i<L.length;i++)p.line(L[i-1][0],L[i-1][1],L[i][0],L[i][1],w,col)},w=Math.max(1.2,r*.24);
  join(w+1,'#2b2a6e');for(const[u,v,s]of L)p.disc(u,v,s+.5,{fill:'#2b2a6e'});join(w,ink('#6c70c9'));for(const[u,v,s]of L)p.disc(u,v,s,{fill:ink('#6c70c9'),light:ink('#a9adf0')})}
 else if(type==='mac'){for(const[u,v,s]of[[.45,-.4,.19],[-.46,.42,.17],[.5,.36,.11]]){p.disc(...at(u,v),r*s,{fill:ink('#ffffff'),line:'#7b5bb5'});}
  p.disc(...at(-.46,.42),r*.07,{fill:ink('#6a2fb0')});p.ell(...at(-.1,-.02),r*.44,r*.33,a-.4,{fill:ink('#6b3fb0'),shade:ink('#4d2788'),light:ink('#8f62d4'),line:'#2a0f52'});p.disc(...at(.12,-.16),r*.16,{fill:ink(k.fill)})}
 else{const n=at(-.14,0);p.disc(...n,r*.72,{fill:ink('#38228a'),shade:ink('#261466'),light:ink('#6b4fc4'),line:'#150846'})}}

/* ---------- germs ---------- */
const COC={fill:'#7b2fd0',shade:'#521a96',light:'#c088ff',line:'#1a0536'};
const DIP={fill:'#6d35c8',shade:'#471d92',light:'#b58cff',line:'#1a0536'};
const ROD={fill:'#e01f68',shade:'#a10d46',light:'#ff7fae',line:'#3a0219'};
function clusterPts(n,s,seed){const rnd=rng(seed+1),p=[[0,0]];let guard=0;while(p.length<n&&guard++<500){const b=p[Math.floor(rnd()*p.length)],a=rnd()*TAU,q=[b[0]+Math.cos(a)*s,b[1]+Math.sin(a)*s];if(p.every(o=>(o[0]-q[0])**2+(o[1]-q[1])**2>s*s*.8))p.push(q)}
 const mx=p.reduce((t,a)=>t+a[0],0)/p.length,my=p.reduce((t,a)=>t+a[1],0)/p.length;return p.map(o=>[o[0]-mx,o[1]-my])}
function flagella(p,n,x0,dx,off,len,step,amp,ph,col){for(let i=0;i<n;i++){const sx=x0+i*dx,sy=i%2?off:-off,dy=i%2?1:-1;let px=sx,py=sy;for(let j=1;j<=len;j++){const nx=sx-j*step,ny=sy+dy*j*step*.75+Math.sin(ph+j*1.3+i)*amp;p.line(px,py,nx,ny,.5,col);px=nx;py=ny}}}
/* rotate a sprite's local x/y */
const turn=(a,u,v)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
function rotated(p,a){const line=p.line.bind(p);p.line=(x1,y1,x2,y2,w,col)=>line(...turn(a,x1,y1),...turn(a,x2,y2),w,col);return p}
function capsuleBody(p,r,ops,hf,fl){if(ops){p.disc(0,0,r,{fill:'#ffe680',line:'#a87400'});p.ring(0,0,r-.9,.5,'#fff6c2')}
 else{const th=hf>.66?1.5:hf>.33?1:.5;p.disc(0,0,r,{fill:fl?WHITE:'#f4efff',line:'#5d4596'});p.ring(0,0,r-th/2-.1,th,fl?WHITE:'#b9a6e8')}}

const BODY={staph:4.5,staphT:4.5,staphC:4.5,pneumo:6,pneumoL:6,cdiff:4.5,spore:3.6,comm:3,pboss:23,cboss:14,mrsa:12,ser3:15,r027:9};
function germ(c,e){const k=e.kind,x=e.x,y=e.y,fl=e.hit>(e.K.elite||e.K.boss?.045:0); /* big germs blink, so steady fire doesn't keep them white */
 if(e.v===undefined)e.v=Math.floor(Math.random()*6);
 if(BODY[k]||k==='abscess')shadow(c,x,y,BODY[k]||e.r);
 if(e.res)put(c,bake('res'+e.r,e.r*2+9,e.r*2+9,0,p=>p.ring(0,0,e.r+3.4,1,'#f0142a')),x,y);
 let im;
 if(k==='staph'||k==='staphT'||k==='staphC'){const f=k==='staphC'?frameOf(e.t,4,4):0;
  if(k==='staphT')put(c,bake('halo',18,18,0,p=>{p.ring(0,0,7,1,'#ff5566');p.ring(0,0,5.8,.5,'#ffb0b8')}),x,y);
  im=bake(['s',k,e.v,f,fl?1:0].join(),18,18,fl,p=>{const pts=clusterPts(3+e.v%3,3.2,e.v);if(k==='staphC')for(let i=0;i<3;i++){const a=f*.5+i*2.1;p.line(Math.cos(a)*7,Math.sin(a)*7,Math.cos(a+2.4)*7,Math.sin(a+2.4)*7,.5,'#d0245c')}
   for(const[u,v]of pts)p.disc(u,v,2.3,COC)})}
 else if(k==='pneumo'||k==='pneumoL'){const d=dirOf(e.a)%8,ops=e.ops>0,hf=Math.max(0,Math.min(1,e.hp/(e.max||1))),b=hf>.66?2:hf>.33?1:0;
  im=bake(['p',k,d,b,ops?1:0,fl?1:0].join(),15,15,fl,p=>{const a=angOf(d);capsuleBody(p,6,ops,(b+.5)/3,fl);for(const s of[-1,1])p.ell(...turn(a,s*2.1,0),2.3,1.8,a,DIP);if(k==='pneumoL')p.disc(0,0,1,{fill:'#d8ff3a',line:'#2f4a00'})})}
 else if(k==='cdiff'){const d=dirOf(e.a),f=frameOf(e.t,12,3),sp=e.sporT<3?1:0;
  im=bake(['d',d,f,sp,fl?1:0].join(),26,26,fl,p=>{const a=angOf(d);flagella(rotated(p,a),4,-5,3.3,2.2,4,1.7,1,f/3*TAU,'#a0245a');p.capsule(0,0,3.6,2.4,a,ROD);if(sp)p.ell(...turn(a,3,0),1.9,1.5,a,{fill:'#3fd08f',line:'#0b4a30'})})}
 else if(k==='spore'){const d=dirOf(e.a)%8;im=bake('sp'+d+(fl?'f':''),11,11,fl,p=>{const a=angOf(d);p.ell(0,0,3.8,3,a,{fill:'#8fa398',shade:'#5f7268',light:'#c6d6cd',line:'#10261b'});p.ell(0,0,2.3,1.7,a,{fill:'#2fbf82',light:'#b9ffdd',line:'#0d5a39'})});
  if(e.gm){c.strokeStyle='#0d8a57';c.lineWidth=1;c.beginPath();c.arc(x,y,6,-Math.PI/2,-Math.PI/2+TAU*Math.max(0,Math.min(1,1-e.germ/e.gm)));c.stroke()}}
 else if(k==='comm'){const d=dirOf(e.a)%8,ct=e.ctype;im=bake(['m',ct,d].join(),13,13,0,p=>{const a=angOf(d),o={fill:'#ffd2b0',shade:'#f0ab85',light:'#ffeadb',line:'#c7825c'};
   if(ct===0)p.capsule(0,0,2,1.8,a,o);else if(ct===1)for(let i=-1;i<=1;i++)p.disc(...turn(a,i*2.6,0),1.5,o);else for(let i=0;i<4;i++)p.disc(...turn(a,(i-1.5)*1.9,i===1||i===2?-1:.6),1.4,o)})}
 else if(k==='abscess'){const f=frameOf(e.t,5,6),r=e.r;im=bake(['ab',f,fl?1:0].join(),r*2.6,r*2.6,fl,p=>{const ph=f/6*TAU;
   p.blob(0,0,r,q=>r*(1+.05*Math.sin(5*q+ph+7)+.035*Math.sin(7*q-ph)),{fill:'#f6e2ae',shade:'#d9b56c',light:'#fff6d8',line:'#4d1160'});p.ring(0,0,r-2,1,'#9a4a9e');
   for(const[u,v]of clusterPts(26,3.4,11))if(Math.hypot(u,v)<r-4)p.disc(u,v,2,COC);p.disc(0,0,4,{fill:'#fffbe0',line:'#b08a2a'})})}
 else if(k==='pboss'){const d=dirOf(e.a),ops=e.ops>0;im=bake(['pb',d,ops?1:0,fl?1:0].join(),52,52,fl,p=>{const a=angOf(d);capsuleBody(p,23,ops,1,fl);p.ring(0,0,19.5,.5,ops?'#d9a800':'#8f76c8');
   for(const s of[-1,1])p.ell(...turn(a,s*8,0),9,6.6,a,DIP);for(const[u,v,s]of[[-10,0,1.8],[6,1,1.4],[11,-2,1]])p.disc(...turn(a,u,v),s,{fill:'#d8ff3a',line:'#2f4a00'})})}
 else if(k==='cboss'){const d=dirOf(e.a),f=frameOf(e.t,9,3),inv=e.inv>0;im=bake(['cb',d,f,inv?1:0,fl?1:0].join(),74,74,fl,p=>{const a=angOf(d);flagella(rotated(p,a),7,-16,5,6,6,2.8,2,f/3*TAU,'#a0245a');
   p.capsule(0,0,12,7,a,inv?{fill:'#3fd08f',shade:'#1f8a5c',light:'#b9ffdd',line:'#06301f'}:ROD);p.ell(...turn(a,10,0),4,3.5,a,{fill:'#3fd08f',light:'#b9ffdd',line:'#0b4a30'});for(const[u,v]of[[-9,-2],[-3,3],[1,-3]])p.disc(...turn(a,u,v),1.2,{fill:inv?'#b9ffdd':'#ff9ac0'})})}
 else if(k==='mrsa'){const d=dirOf(e.a);put(c,bake('mrsar',32,32,0,p=>{p.ring(0,0,13.5,1.5,'#f0142a');p.ring(0,0,15,.5,'#ff8a94')}),x,y);
  im=bake(['mr',d,fl?1:0].join(),30,30,fl,p=>{const a=angOf(d);for(const[u,v]of clusterPts(13,4.6,3)){const q=turn(a,u,v);p.disc(q[0]*.95,q[1]*.95,3,{fill:'#6a1fb8',shade:'#43107c',light:'#b27cf5',line:'#1a0536'})}})}
 else if(k==='ser3'){const d=dirOf(e.a)%8,ops=e.ops>0,b=Math.max(0,Math.min(2,Math.floor(e.hp/e.max*3)));im=bake(['s3',d,b,ops?1:0,fl?1:0].join(),34,34,fl,p=>{const a=angOf(d);capsuleBody(p,15,ops,(b+.5)/3,fl);for(const s of[-1,1])p.ell(...turn(a,s*4.6,0),5,3.8,a,DIP);p.disc(0,0,1.7,{fill:'#d8ff3a',line:'#2f4a00'})})}
 else if(k==='r027'){const d=dirOf(e.a),f=frameOf(e.t,12,3);im=bake(['r0',d,f,fl?1:0].join(),48,48,fl,p=>{const a=angOf(d);flagella(rotated(p,a),6,-11,4.4,4.5,5,2.3,1.4,f/3*TAU,'#8a1446');
   p.capsule(0,0,8,5,a,{fill:'#b01050',shade:'#720833',light:'#f0508c',line:'#2a0112'});for(const s of[-1,1])p.disc(...turn(a,s*8.5,0),1.9,{fill:'#ffa024',line:'#4a2000'})})}
 else if(!variety(c,e,fl))return false;
 else return true;
 put(c,im,x,y);return true}

/* ---------- the odd ones out: viruses, rods, fungi, a spirochaete, a worm ---------- */
function variety(c,e,fl){const k=e.kind,x=e.x,y=e.y,F=fl?1:0;let im;
 if(k==='adeno'){const f=frameOf(e.t,10,4);shadow(c,x,y,3.5);im=bake(['ad',f,F].join(),13,13,fl,p=>{const o={fill:'#14c4ae',shade:'#067d70',light:'#a8fff0',line:'#022f2a'};
   for(let i=0;i<6;i++){const a=i/6*TAU+f*TAU/24,cx=Math.cos(a)*5,cy=Math.sin(a)*5;p.line(0,0,cx,cy,.6,'#022f2a');p.disc(cx,cy,.8,{fill:'#d8fff7',line:'#022f2a'})}
   p.fill(0,0,3.4,(dx,dy,pad)=>{const a=Math.atan2(dy,dx)-f*TAU/24,s=TAU/6,q=a-s*Math.floor(a/s)-s/2;return(Math.hypot(dx,dy)*Math.cos(q)/(3+pad))**2},o)})}
 else if(k==='pseudo'){const d=dirOf(e.a),f=frameOf(e.t,e.st?22:10,3);shadow(c,x,y,5);im=bake(['ps',d,f,F].join(),32,32,fl,p=>{const a=angOf(d);flagella(rotated(p,a),1,-6,0,0,5,1.8,1.6,f/3*TAU,'#14602f');
   p.capsule(0,0,4.2,3,a,{fill:'#35c46a',shade:'#157a3c',light:'#c4ffb0',line:'#04290f'});for(const[u,v]of[[-2.4,-.8],[.6,1],[2.8,-.6]])p.disc(...turn(a,u,v),.8,{fill:'#0f8f9a'})})}
 else if(k==='candida'){const f=frameOf(e.t,3,4),red=e.st===1&&Math.floor(e.stt*12)%2;shadow(c,x,y,7);im=bake(['ca',f,F,red?1:0].join(),26,26,fl,p=>{const o={fill:red?'#ff6a4a':'#f2ab2c',shade:'#b9700a',light:'#ffe6a0',line:'#3f2200'},s=1+Math.sin(f/4*TAU)*.08;
   p.ell(5.4,-4.6,3.4*s,2.9*s,-.7,o);p.ell(-6,3.8,2.6/s,2.2/s,-.6,o);p.ell(0,0,6.8*s,6/s,.5,o);p.disc(1.4,1,2.1,{fill:'#a85d0a',light:'#e59a30',line:'#5a3000'});p.disc(-2.6,-2,.9,{fill:'#fff3c4'})})}
 else if(k==='borrelia'){const d=dirOf(e.a),f=frameOf(e.t,14,4);shadow(c,x,y,4);im=bake(['bo',d,f,F].join(),32,32,fl,p=>{const a=angOf(d);
   for(const[w,col]of[[3.6,'#0a1b4a'],[2.2,fl?WHITE:'#4a82ee'],[.6,fl?WHITE:'#cfe2ff']]){let px,py;for(let i=0;i<=16;i++){const u=-12+i*1.5,v=Math.sin(i*.95+f/4*TAU)*3.2*(i<2||i>14?.5:1),[nx,ny]=turn(a,u,v);if(i)p.line(px,py,nx,ny,w,col);px=nx;py=ny}}})}
 else if(k==='asper'){const f=frameOf(e.t,4,4);shadow(c,x,y,7.5);im=bake(['as',f,F].join(),26,26,fl,p=>{
   for(let i=0;i<13;i++){const a=i/13*TAU+f*TAU/52,r=8.4+(i%2)*1.4;p.line(0,0,Math.cos(a)*r,Math.sin(a)*r,1,'#2c4208');p.disc(Math.cos(a)*r,Math.sin(a)*r,1.7,{fill:'#b4d850',shade:'#6f9a2a',line:'#1d3005'})}
   p.disc(0,0,6,{fill:'#6f9a2a',shade:'#44650f',light:'#d0ee7a',line:'#1d3005'});for(const[u,v]of clusterPts(7,3,5))p.disc(u*.8,v*.8,1,{fill:'#e2f59a'})})}
 else if(k==='epider'){const f=frameOf(e.t,3,4);shadow(c,x,y,6.5);im=bake(['ep',f,F].join(),24,24,fl,p=>{p.blob(0,0,8,q=>8*(1+.12*Math.sin(5*q+f/4*TAU)),{fill:'#b8f0f4',shade:'#6fc4d4',light:'#f0feff',line:'#0d5566'});
   for(const[u,v]of clusterPts(5,3.6,8))p.disc(u,v,2.4,{fill:'#f6f4ff',shade:'#a9a4d8',light:'#ffffff',line:'#2b2a6e'})})}
 else if(k==='worm'){const skin={fill:'#ea8f5c',shade:'#a94f28',light:'#ffd2a8',line:'#3d1503'},T=e.trail||[];
   for(let i=T.length-1;i>=0;i--){const rr=Math.round((5.6-i*.34)*2)/2;shadow(c,T[i].x,T[i].y,rr);put(c,bake(['ws',rr,i%2,F].join(),rr*2+4,rr*2+4,fl,p=>p.disc(0,0,rr,i%2?skin:{...skin,fill:'#d9774a'})),T[i].x,T[i].y)}
   const d=dirOf(e.a),f=frameOf(e.t,7,2);shadow(c,x,y,7);im=bake(['wh',d,f,F].join(),22,22,fl,p=>{const a=angOf(d);p.disc(0,0,6.8,skin);p.ell(...turn(a,3.6,0),2.8,f?3.6:2.6,a,{fill:'#7a0f1e',line:'#2a0006'});
    for(const s of[-1,1]){p.line(...turn(a,4.6,s*2.6),...turn(a,6.4,s*.6),1,'#fff6e0');p.disc(...turn(a,-.4,s*3.4),1.2,{fill:'#1a0802'})}})}
 else return false;
 put(c,im,x,y);
 if(e.max>30&&e.hp<e.max){const w=20,x0=Math.round(x-w/2),y0=Math.round(y-e.r-7);c.fillStyle='#2b1446';c.fillRect(x0-1,y0-1,w+2,4);c.fillStyle='#ff4a8a';c.fillRect(x0,y0,Math.round(w*Math.max(0,e.hp/e.max)),2)}
 return true}

/* ---------- shots and pickups ---------- */
function bullet(c,b){let im;
 if(b.type==='gran'){if(b.ally)im=bake('al',5,5,0,p=>p.disc(0,0,1.4,{fill:'#ff86d0',line:'#4a0d35'}));
  else{const d=dirOf(Math.atan2(b.vy,b.vx));im=bake('g'+d,11,11,0,p=>{const a=angOf(d);p.capsule(0,0,1.8,1.5,a,{fill:'#ff1fae',line:'#35041f'});p.capsule(...turn(a,.8,0),.8,.6,a,{fill:'#ffffff'})})}}
 else if(b.type==='lyso'){const r=b.r;im=bake('ly'+r,r*2+5,r*2+5,0,p=>{p.disc(0,0,r+.6,{fill:'#ffa41f',shade:'#d96e00',line:'#3d1d00'});p.disc(-.5,-.7,r*.42,{fill:'#fff3c4'})})}
 else if(b.type==='ab'){const d=dirOf(Math.atan2(b.vy,b.vx));im=bake('ab'+d,11,11,0,p=>{const a=angOf(d);for(const[w,col]of[[2.2,'#4a3200'],[1,'#ffe23c']]){const L=(u,v,u2,v2)=>p.line(...turn(a,u,v),...turn(a,u2,v2),w,col);L(-3.2,0,0,0);L(0,0,2.8,-2.6);L(0,0,2.8,2.6)}})}
 else if(b.type==='cyto')im=bake('cy',11,11,0,p=>{p.ring(0,0,3,2.4,'#04453f');p.ring(0,0,3,1.2,'#2ff0d8');p.disc(0,0,.8,{fill:'#d8fffa'})});
 else return false;
 put(c,im,b.x,b.y);return true}
const TOXIN={lk:['#ff2740','#3d0006','#ffd0d4'],tox:['#ff9000','#3d1a00','#ffe9bd'],puff:['#b6e614','#223800','#f2ffc0']};
function enemyShot(c,b){const k=TOXIN[b.type]||TOXIN.puff,r=Math.round(b.r*2)/2;
 put(c,bake(['eb',b.type,r].join(),r*2+5,r*2+5,0,p=>{p.disc(0,0,r+1,{fill:k[0],line:k[1]});p.disc(0,0,r*.55,{fill:k[2]});p.disc(0,0,.6,{fill:WHITE})}),b.x,b.y)}
/* a ring under the cell you control, so you can find yourself in a crowd */
function marker(c,x,y,r){const rr=Math.round(r*2)/2;put(c,bake('me'+rr,rr*2.6+9,rr*2.6+9,0,p=>{const q=rr*1.3+1.5;p.ring(0,0,q,2,'#063a3a');p.ring(0,0,q,1,'#2ff0d8')}),x,y)}
function antigen(c,x,y){put(c,bake('ag',10,10,0,p=>{const o=(dx,dy,pad)=>(Math.abs(dx)+Math.abs(dy))/(3+pad*1.4);p.fill(0,0,3,o,{fill:'#35bdff',shade:'#1670c4',light:'#d6f4ff',line:'#06274a'})}),x,y)}
function orb(c,x,y,r){const rr=Math.round(r*2)/2;put(c,bake('orb'+rr,rr*2+4,rr*2+4,0,p=>p.disc(0,0,rr,{fill:'#ffd23f',shade:'#e8a400',light:'#fff2a8',line:'#5a3d00'})),x,y)}

/* a soft glow so pickups look worth grabbing */
function glow(c,x,y,r,rgb){const key='gw'+rgb+r;let im=cache.get(key);
 if(!im){const n=Math.ceil(r*2*PX);im=canvas(n,n);const g=im.getContext('2d'),gr=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);gr.addColorStop(0,'rgba('+rgb+',.85)');gr.addColorStop(.55,'rgba('+rgb+',.4)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,n,n);im.uw=im.uh=n/PX;cache.set(key,im)}
 put(c,im,x,y)}
/* DNA: a spinning double helix */
function dna(c,x,y,t){const f=frameOf(t,10,8);y+=Math.sin(t*4)*1.2;glow(c,x,y,13,'255,95,207');
 put(c,bake('dna'+f,15,21,0,p=>{const ph=f/8*TAU,at=(v,s)=>[Math.sin(v*.42+ph+s)*4.6,v],N=16;
  const strand=(s,w,col)=>{for(let i=0;i<N;i++){const a=at(-8+i,s),b=at(-7+i,s);p.line(a[0],a[1],b[0],b[1],w,col)}};
  for(const s of[0,Math.PI])strand(s,3.8,'#2a0524');
  for(let v=-7;v<=7;v+=3.5){const a=at(v,0),b=at(v,Math.PI);p.line(a[0],a[1],b[0],b[1],2.2,'#2a0524');p.line(a[0],a[1],0,v,1,'#ffe23c');p.line(0,v,b[0],b[1],1,'#7dff9a')}
  strand(0,1.9,'#ff4fc4');strand(Math.PI,1.9,'#3fdcff');
  for(const s of[0,Math.PI])for(const v of[-8,8]){const a=at(v,s);p.disc(a[0],a[1],1.3,{fill:s?'#3fdcff':'#ff4fc4',light:'#ffffff',line:'#2a0524'})}}),x,y)}
/* C3: a cheerful three-pronged tag, the gold that sticks to germs */
function c3(c,x,y,t){const f=frameOf(t,8,8);y+=Math.sin(t*5)*1.2;glow(c,x,y,13,'255,210,63');
 put(c,bake('c3'+f,19,19,0,p=>{const a0=f/8*TAU/3-Math.PI/2,gold={fill:'#ffc928',shade:'#d98a00',light:'#fff3a8',line:'#4a2c00'};
  for(let i=0;i<3;i++){const a=a0+i*TAU/3,u=Math.cos(a),v=Math.sin(a);p.line(0,0,u*6,v*6,4.2,'#4a2c00');p.disc(u*6,v*6,2.6,gold)}
  for(let i=0;i<3;i++){const a=a0+i*TAU/3;p.line(0,0,Math.cos(a)*5,Math.sin(a)*5,2.6,'#ffc928')}
  p.disc(0,0,4.4,gold);for(const s of[-1,1]){p.disc(s*1.6,-.5,1.3,{fill:'#ffffff'});p.disc(s*1.6,-.2,.7,{fill:'#2a1600'})}p.line(-1.2,2,0,2.6,.5,'#4a2c00');p.line(0,2.6,1.2,2,.5,'#4a2c00')}),x,y)}

/* wrap-around box blur, twice each way (canvas filters are missing on some phones) */
function blur(d,S,r){if(r<1)return;const t=new Uint32Array(S),n=r*2+1;
 for(let pass=0;pass<4;pass++){const step=pass%2?S:1,line=pass%2?1:S;
  for(let l=0;l<S;l++){const at=i=>l*line+((i+S)%S)*step;let R=0,G=0,B=0;const add=(c,k)=>{R+=k*(c&255);G+=k*((c>>>8)&255);B+=k*((c>>>16)&255)};
   for(let i=-r;i<=r;i++)add(d[at(i)],1);
   for(let i=0;i<S;i++){t[i]=((255<<24)|((B/n)<<16)|((G/n)<<8)|(R/n))>>>0;add(d[at(i+r+1)],1);add(d[at(i-r)],-1)}
   for(let i=0;i<S;i++)d[at(i)]=t[i]}}}

/* ---------- the deeper plane: a few faint cells, well out of focus ---------- */
const DEEP={skin:['#c2557f','#8d5ab0'],lung:['#c8506c','#9a6ab8'],gut:['#c98a76','#7fae9c']};
function blurry(col,kind){const key='deep'+col+kind;let im=cache.get(key);if(im)return im;const n=96;im=canvas(n,n);const g=im.getContext('2d'),rgb=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)).join();
 const dab=(x,y,r,stops)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);for(const[at,a]of stops)gr.addColorStop(at,'rgba('+rgb+','+a+')');g.fillStyle=gr;g.fillRect(0,0,n,n)};
 if(kind===0)dab(48,48,42,[[0,.25],[.55,.7],[1,0]]);                      /* red cell: pale middle */
 else for(let i=0;i<5;i++)dab(22+i*13,40+Math.sin(i)*9,19,[[0,.45],[1,0]]); /* a fibre; nothing here has a nucleus, so none of it passes for a cell you could meet */
 cache.set(key,im);return im}
const hash=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const wrap=(v,m)=>((v%m)+m)%m;
function depth(c,W,H,camX,camY,organ,t){const cols=DEEP[organ]||DEEP.skin,n=Math.round(W*H/17000)+3,M=50;
 c.save();c.imageSmoothingEnabled=true;c.globalAlpha=.3;
 for(let i=0;i<n;i++){const kind=i%2,sz=(kind?34:18)+hash(i,1)*22,par=.4+hash(i,2)*.2;
  const x=wrap(hash(i,3)*(W+M*2)-camX*par+Math.sin(t*.3+i)*5,W+M*2)-M,y=wrap(hash(i,4)*(H+M*2)-camY*par+t*(2+hash(i,5)*4),H+M*2)-M;
  c.drawImage(blurry(cols[kind],kind),x-sz/2,y-sz/2,sz,sz)}
 c.restore()}

/* ---------- tissue tiles: a sheet of cells, seamless, 128 units square ---------- */
function tile(L,organ,wall){/* the floor is blurred anyway, so it is made at half size */
 const res=wall?PX:PX/2,S=Math.round(128*res),k=S/256,n=wall?7:3,g=S/n,rnd=rng(organ.length*31+wall*7+3),img=new ImageData(S,S),d=new Uint32Array(img.data.buffer),seeds=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)seeds.push({x:(i+.2+rnd()*.6)*g,y:(j+.2+rnd()*.6)*g,t:rnd(),nx:(rnd()-.5)*g*.25,ny:(rnd()-.5)*g*.25,nr:g*(wall?.17+rnd()*.07:.09+rnd()*.04),nuc:rnd()<(wall?.85:.35)});
 const base=wall?L.wall:L.open,soft=(col,t)=>'#'+(mix(rgba(base),rgba(col),t)&0xffffff).toString(16).padStart(6,'0').match(/../g).reverse().join('');
 const alt=soft(wall?L.ws[1]:L.os[1],.7),mem=soft(wall?L.wfib:L.fib,wall?.75:.8),nuc=soft(wall?L.nuc:L.os[2]||L.fib,wall?.7:.55);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const gi=Math.floor(x/g),gj=Math.floor(y/g);let d1=1e9,d2=1e9,s1=null,ox=0,oy=0;
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const i=(gi+u+n)%n,j=(gj+v+n)%n,s=seeds[j*n+i],dx=x-(s.x+(gi+u-i)*g),dy=y-(s.y+(gj+v-j)*g),q=Math.hypot(dx,dy);if(q<d1){d2=d1;d1=q;s1=s;ox=dx;oy=dy}else if(q<d2)d2=q}
  let col=s1.t<.3?alt:base;
  if(d2-d1<(wall?3:2)*k)col=mem;
  else if(wall&&d2-d1<6*k&&ox+oy<0)col=L.ws[2]||L.ws[1];
  else if(s1.nuc){const q=Math.hypot(ox-s1.nx,(oy-s1.ny)*1.35);if(q<s1.nr)col=nuc}
  d[y*S+x]=rgba(col)}
 const spot=(cx,cy,rx,ry,col)=>{rx*=k;ry*=k;for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)d[((y+S)%S)*S+(x+S)%S]=rgba(col)};
 if(wall&&organ==='gut')for(let i=0;i<4;i++){const cx=rnd()*S,cy=rnd()*S;spot(cx,cy,26,26,L.wfib);spot(cx,cy,23,23,'#f2c9ba');for(let j=0;j<8;j++){const a=j/8*TAU;spot(cx+Math.cos(a)*17*k,cy+Math.sin(a)*17*k,4,4,L.nuc)}spot(cx,cy,8,8,'#fbf1ec')}
 if(wall&&organ==='lung')for(let i=0;i<10;i++){const cx=rnd()*S,cy=rnd()*S;spot(cx,cy,7,5,'#8e2438');spot(cx,cy,5.5,3.6,'#e05a6e');spot(cx,cy,2,1.2,'#b83a50')}
 blur(d,S,Math.round((wall?.45:1.7)*res));
 const c=canvas(S,S);c.getContext('2d').putImageData(img,0,0);return c}

return{get PX(){return PX},setPx,cell,germ,bullet,enemyShot,antigen,orb,dna,c3,marker,depth,tile,canvas}})();
