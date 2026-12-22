/* Germ Warfare boss and miniboss fights.
   Every heavy attack is telegraphed: a warning shape first, then the hit. Dashing goes through all of it.
   The game hands in the functions and live state it needs (api), so this file holds no game state but its hazards. */
const BOSSFIGHTS=api=>{
const TAU=Math.PI*2,{rnd,pick,clamp,spawn,fx,ring,sfx,dmgPlayer,contain,onS,shot,seen}=api;
let HZ=[];
const P=()=>api.P,aim=e=>Math.atan2(P().y-e.y,P().x-e.x);
const radial=(e,type,n,speed,off=0,gap=-1)=>{for(let i=0;i<n;i++){if(gap>=0&&(i===gap||i===(gap+1)%n))continue;shot(type,e.x,e.y,off+i/n*TAU,speed)}};
const fan=(e,type,n,spread,speed,a=aim(e))=>{for(let i=0;i<n;i++)shot(type,e.x,e.y,a+(n>1?(i/(n-1)-.5)*spread:0),speed)};
const near=(x,y,r)=>{const q={x:x+rnd(-r,r),y:y+rnd(-r,r)};contain(q,8);return q};
const hazard=h=>{h.t=0;HZ.push(h);return h};

/* ---------- moves: each returns how long until the next one ---------- */
const MOVES={
 /* aimed lunge along a marked lane, ending in a burst */
 charge(e,f){const a=aim(e),len=Math.min(230,Math.hypot(P().x-e.x,P().y-e.y)+70),warn=f.ph>1?.55:.75;
  hazard({k:'lane',own:e,x:e.x,y:e.y,a,len,w:e.r+5,warn,life:warn});e.act={k:'charge',a,wait:warn,go:len/330,burst:f.shot,n:10+f.ph*3};return warn+len/330+(f.ph>1?.45:.9)},
 /* globs lobbed at where you are and around you; they leave poison behind */
 carpet(e,f){const n=3+f.ph*2+(f.boss?2:0);for(let i=0;i<n;i++){const q=i?near(P().x,P().y,f.boss?110:80):{x:P().x,y:P().y};hazard({k:'zone',own:e,x:q.x,y:q.y,sx:e.x,sy:e.y,r:f.boss?24:20,warn:.95+i*.09,pool:f.pool,dmg:9})}sfx('blob');return f.boss?1.9:2.1},
 /* a shockwave with one safe gap */
 shockwave(e,f){const n=f.ph>2?3:f.ph>1&&f.boss?2:1;let g=aim(e)+rnd(-1.2,1.2);for(let i=0;i<n;i++){hazard({k:'wave',own:e,x:e.x,y:e.y,gap:g,half:.55,warn:.6+i*.75,v:105,life:.6+i*.75+3,dmg:9});g+=rnd(.8,1.4)*pick([-1,1])}return 1.3+n*.75},
 /* rotating toxin beams */
 beams(e,f){const n=f.boss?f.ph:2,dir=pick([-1,1]),a=aim(e)+Math.PI/n;hazard({k:'beam',own:e,n,a,spin:dir*(f.boss?.55+f.ph*.08:.7),warn:1,life:1+(f.boss?3.6:2.4),dmg:8});sfx('adapt');return f.boss?5:3.8},
 /* rows of shot sweeping down the arena, each with a doorway */
 curtain(e,f){const rows=2+f.ph;e.act={k:'curtain',n:rows,cd:0,door:clamp(P().x+rnd(-50,50),api.Lx(P().y)+40,api.Rx(P().y)-40),shot:f.shot};return rows*.6+1.2},
 spiral(e,f){e.spiral=1.6+f.ph*.3;return e.spiral+.5},
 bloom(e,f){const o=rnd(TAU);radial(e,f.shot,16+f.ph*4,48,o);radial(e,f.shot,10+f.ph*2,76,o+.2);fan(e,f.shot,5,.5,100);sfx('tox');return 1.5},
 volley(e,f){e.act={k:'volley',n:3+f.ph,cd:0,shot:f.shot};return 1.6+f.ph*.2},
 /* rings of blocks that soak your shots; get inside the gap or break through */
 shield(e,f){e.shield=6;const n=f.boss?14:8,open=Math.floor(rnd(n));for(let i=0;i<n;i++){if((i-open+n)%n<(f.boss?3:3-(f.ph>1)))continue;api.OB.push({x:e.x,y:e.y,r:5,hp:f.boss?9:5,grow:0,own:e,a:i/n*TAU,d:e.r+17})}seen('staphC');return .8},
 /* proximity mines that burst into shot */
 mines(e,f){const n=4+f.ph*2;for(let i=0;i<n;i++){const q=near(i%2?P().x:e.x,i%2?P().y:e.y+40,90);hazard({k:'mine',own:e,x:q.x,y:q.y,sx:e.x,sy:e.y,warn:.8,life:5+rnd(1),shot:f.shot})}return 1.6},
 brood(e,f){if(api.hostiles()<(f.boss?26:60))for(let i=0;i<(f.boss?3+f.ph:3);i++){const c=spawn(f.minion,e.x+rnd(-20,20),e.y+rnd(6,24));contain(c,c.r);if(i===0&&c.kind!=='spore'){c.mu=pick(['sprint','bomb'])}}ring(e.x,e.y,'#ff5fcf',4,36,.3);return 1},
};
/* who does what, phase by phase */
const F={
 mrsa:{shot:'lk',pool:0,minion:'staph',phases:[['charge','shield','spiral','charge','brood'],['charge','charge','bloom','shield','charge','spiral']],names:['RESISTANCE CASSETTE'],move:'hover'},
 ser3:{shot:'puff',pool:1,minion:'pneumo',phases:[['shockwave','carpet','volley','brood'],['shockwave','carpet','bloom','shockwave','charge']],names:['CAPSULE THICKENS'],move:'hover'},
 r027:{shot:'tox',pool:1,minion:'cdiff',phases:[['volley','mines','charge','beams'],['beams','charge','mines','charge','bloom']],names:['BINARY TOXIN'],move:'stalk'},
 abscess:{boss:1,shot:'lk',pool:0,minion:'staph',phases:[['shield','carpet','spiral','shockwave','brood'],['curtain','carpet','charge','shield','bloom','shockwave'],['beams','curtain','carpet','charge','spiral','beams','bloom']],names:['THE WALLS CLOSE IN','RUPTURE'],move:'drift'},
 pboss:{boss:1,shot:'puff',pool:1,minion:'pneumo',phases:[['bloom','shockwave','volley','brood','carpet'],['charge','shockwave','beams','charge','carpet','bloom'],['charge','curtain','beams','charge','shockwave','mines']],names:['COLONY ON THE MOVE','LYSIS FRENZY'],move:'drift'},
 cboss:{boss:1,shot:'tox',pool:1,minion:'spore',phases:[['volley','mines','carpet','brood','bloom'],['beams','mines','charge','curtain','carpet'],['charge','beams','curtain','charge','shockwave','charge','mines']],names:['TOXIN A','TOXIN B'],move:'stalk'},
};
/* damage a boss can soak per second, as a share of full health: fights stay fights however strong you get */
const RATE={boss:.028,elite:.085};
function init(e){const f=F[e.kind],ph=f.phases.length;e.bf={ph:1,i:0,cd:1.4,say:0};e.rate=e.max*(f.boss?RATE.boss:RATE.elite);e.bank=e.rate;e.floor=e.max*(ph-1)/ph}
function move(e,f,dt){const bf=e.bf;let tx,ty,sp;
 if(f.boss){if(f.move==='stalk'){tx=P().x;ty=Math.min(P().y-90,200);sp=24+bf.ph*8}else{tx=240+Math.sin(e.t*.35*bf.ph)*90;ty=100+Math.sin(e.t*.6)*35;sp=28+bf.ph*10}}
 else{const H=api.H,hy=api.CAM.y+Math.max(48,H*.68-(f.move==='stalk'?110:125)),l=api.Lx(hy),r=api.Rx(hy);tx=(l+r)/2+Math.sin(e.t*.6)*(r-l)*.32;ty=hy+Math.sin(e.t*1.1)*18;if(f.move==='stalk')tx=(tx+P().x)/2;sp=62}
 const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy)||1,v=Math.min(sp,d*2);e.vx+=(dx/d*v-e.vx)*3*dt;e.vy+=(dy/d*v-e.vy)*3*dt}
function ai(e,dt){const f=F[e.kind];if(!e.bf)init(e);const bf=e.bf;e.bank=Math.min(e.rate*1.2,e.bank+e.rate*dt);
 /* next phase: a breather, the screen clears, then a harsher move list */
 if(e.floor>1&&e.hp<=e.floor+.5){bf.ph++;bf.i=0;bf.cd=1.8;e.act=null;e.spiral=0;e.inv=1.6;e.floor=bf.ph<f.phases.length?e.max*(f.phases.length-bf.ph)/f.phases.length:0;HZ=HZ.filter(h=>h.own!==e);api.clearShots();
  ring(e.x,e.y,'#fff',e.r,220,.7);ring(e.x,e.y,'#ff2fb8',e.r,160,.9);fx(e.x,e.y,'#ffd23f',40,160,.8);api.shake(14);sfx('boom');api.banner(f.names[bf.ph-2]||'ENRAGED',(f.boss?'Phase '+bf.ph+' of '+f.phases.length:'It is angry now'),1.6)}
 if(!f.boss&&!onS(e,-4)){move(e,f,dt);return}
 if(e.shield>0){e.shield-=dt}
 const act=e.act;
 if(act&&act.k==='charge'){if(act.wait>0){act.wait-=dt;e.vx=e.vy=0}else if(act.go>0){act.go-=dt;e.vx=Math.cos(act.a)*330;e.vy=Math.sin(act.a)*330;fx(e.x,e.y,'#ff5fcf',1,20,.35);if(act.go<=0){e.vx*=.05;e.vy*=.05;radial(e,act.burst,act.n,62,rnd(TAU));api.shake(7);sfx('boom');e.act=null}}}
 else{move(e,f,dt);
  if(act&&act.k==='volley'){act.cd-=dt;if(act.cd<=0){act.cd=.24;fan(e,act.shot,3+(bf.ph>1?2:0),.34,112);sfx('tox');if(--act.n<=0)e.act=null}}
  if(act&&act.k==='curtain'){act.cd-=dt;if(act.cd<=0){act.cd=.6;const y=Math.max(6,api.CAM.y+4);for(let x=api.Lx(y+40)+6;x<api.Rx(y+40)-4;x+=15)if(Math.abs(x-act.door)>24)shot(act.shot,x,y,Math.PI/2,78);act.door=clamp(act.door+rnd(-60,60),api.Lx(y+40)+36,api.Rx(y+40)-36);if(--act.n<=0)e.act=null}}}
 if(e.spiral>0){e.spiral-=dt;e.sp2=(e.sp2||0)-dt;if(e.sp2<=0){e.sp2=bf.ph>1?.09:.12;e.sa=(e.sa||0)+.33;const arms=f.boss?2+bf.ph:3;for(let k=0;k<arms;k++)shot(f.shot,e.x,e.y,e.sa+k*TAU/arms,60)}}
 if(e.inv<=0){bf.cd-=dt;if(bf.cd<=0){const list=f.phases[bf.ph-1],name=list[bf.i++%list.length];bf.cd=MOVES[name](e,{...f,ph:bf.ph})}}
 if(d2(e,P())<(e.r+P().r*.6)**2)dmgPlayer(e.act&&e.act.k==='charge'?12:6)}
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function update(dt){const p=P(),hr=p.r*.45;
 for(const ob of api.OB)if(ob.own){const o=ob.own;ob.a+=dt*1.1;ob.x=o.x+Math.cos(ob.a)*ob.d;ob.y=o.y+Math.sin(ob.a)*ob.d;if(o.dead||o.shield<=0)ob.hp=0}
 for(const h of HZ){h.t+=dt;if(h.own.dead){h.done=1;continue}const live=h.t>=h.warn;
  if(h.k==='zone'){if(live){h.done=1;fx(h.x,h.y,'#c8e64a',12,90,.4);ring(h.x,h.y,'#fff',4,h.r+6,.25);api.shake(3);sfx('hit');if(d2(h,p)<(h.r+hr)**2)dmgPlayer(h.dmg);if(h.pool)api.pool(h.x,h.y,h.r)}}
  else if(h.k==='wave'){h.x=h.own.x;h.y=h.own.y;if(live){const rr=(h.t-h.warn)*h.v+h.own.r,d=Math.hypot(p.x-h.x,p.y-h.y),a=Math.atan2(p.y-h.y,p.x-h.x),off=Math.abs(Math.atan2(Math.sin(a-h.gap),Math.cos(a-h.gap)));if(Math.abs(d-rr)<4+hr&&off>h.half)dmgPlayer(h.dmg)}}
  else if(h.k==='beam'){h.x=h.own.x;h.y=h.own.y;if(live){h.a+=h.spin*dt;const dx=p.x-h.x,dy=p.y-h.y;for(let i=0;i<h.n;i++){const a=h.a+i/h.n*TAU,along=dx*Math.cos(a)+dy*Math.sin(a);if(along>h.own.r&&Math.abs(dy*Math.cos(a)-dx*Math.sin(a))<4+hr)dmgPlayer(h.dmg)}}}
  else if(h.k==='mine'){if(live&&(d2(h,p)<22*22||h.t>h.life)){h.done=1;radial(h,h.shot,8,58,rnd(TAU));ring(h.x,h.y,'#ff9000',3,24,.25);sfx('tox')}continue}
  if(h.life&&h.t>=h.life)h.done=1}
 HZ=HZ.filter(h=>!h.done)}
function draw(c,now){const line=(x1,y1,x2,y2,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()},disc=(x,y,r,fill,stroke,w)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w||1;c.stroke()}};
 const blink=Math.floor(now*12)%2;
 for(const h of HZ){const k=clamp(h.t/h.warn,0,1),live=h.t>=h.warn;
  if(h.k==='zone'){disc(h.x,h.y,h.r,'rgba(235,30,60,.14)',blink?'#e8112d':'#7a0618',1.4);disc(h.x,h.y,h.r*k,'rgba(235,30,60,.3)');const t=Math.min(1,k*1.4);if(t<1)disc(h.sx+(h.x-h.sx)*t,h.sy+(h.y-h.sy)*t-Math.sin(t*Math.PI)*40,4,'#c8e64a','#223800',1.2)}
  else if(h.k==='lane'){const ex=h.x+Math.cos(h.a)*h.len,ey=h.y+Math.sin(h.a)*h.len;line(h.x,h.y,ex,ey,h.w*2,'rgba(235,30,60,.16)');line(h.x,h.y,h.x+Math.cos(h.a)*h.len*k,h.y+Math.sin(h.a)*h.len*k,h.w*2,'rgba(235,30,60,.3)');disc(ex,ey,h.w,null,blink?'#e8112d':'#7a0618',1.6)}
  else if(h.k==='wave'){const rr=live?(h.t-h.warn)*h.v+h.own.r:h.own.r+6+Math.sin(now*30)*2,from=h.gap+h.half,to=h.gap-h.half+TAU;for(const[w,col]of live?[[8,'#4a0018'],[5,'#ff2f6a'],[1.5,'#ffe0ea']]:[[3,blink?'#ff2f6a':'#7a0618']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(h.x,h.y,rr,from,to);c.stroke()}}
  else if(h.k==='beam'){const a0=live?h.a:h.a;for(let i=0;i<h.n;i++){const a=a0+i/h.n*TAU,x1=h.x+Math.cos(a)*h.own.r,y1=h.y+Math.sin(a)*h.own.r,x2=h.x+Math.cos(a)*460,y2=h.y+Math.sin(a)*460;if(live){line(x1,y1,x2,y2,11,'rgba(255,144,0,.45)');line(x1,y1,x2,y2,6,'#ff6a00');line(x1,y1,x2,y2,2,'#fff3c4')}else{c.setLineDash([5,4]);line(x1,y1,x2,y2,1+k*3,blink?'#e8112d':'#ff9000');c.setLineDash([])}}}
  else{const t=clamp(h.t/h.warn,0,1),x=h.sx+(h.x-h.sx)*t,y=h.sy+(h.y-h.sy)*t;disc(x,y,5,'#ff9000','#3d1a00',1.5);disc(x,y,2,blink?'#fff':'#e8112d');if(live)disc(h.x,h.y,22,null,'rgba(200,60,0,.45)',.8)}}}
/* an aura that says how far gone the fight is */
function aura(c,e,now){if(!e.bf||e.dead)return;const n=e.bf.ph;for(let i=1;i<n;i++){c.strokeStyle=i>1?'rgba(235,30,60,.75)':'rgba(255,47,184,.75)';c.lineWidth=1.5;c.beginPath();const r=e.r+8+i*5+Math.sin(now*7+i)*2;for(let j=0;j<=16;j++){const a=j/16*TAU+now*(i%2?1:-1.4),q=j%2?r:r+4;j?c.lineTo(e.x+Math.cos(a)*q,e.y+Math.sin(a)*q):c.moveTo(e.x+Math.cos(a)*q,e.y+Math.sin(a)*q)}c.stroke()}
 if(e.inv>0){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(e.x,e.y,e.r+6,0,TAU);c.stroke()}}
return{ai,update,draw,aura,clear(){HZ=[]},get count(){return HZ.length},phases:k=>F[k].phases.length}};
