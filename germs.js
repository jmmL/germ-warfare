/* Germ Warfare: the germs that are more than purple dots. Each has its own shape, colour and way of attacking.
   index.html hands over a small api and calls the hooks below. Sprites are in art.js. */
const GERMS={
/* tier is the level (0 to 8, bosses on 2, 5 and 8) at which a germ first turns up; size is how many arrive together */
KD:{
 adeno:{hp:1,r:3.4,ai:'dart',tier:0,size:8,virus:1,col:'#12b8a6',tip:'Darting swarm. Antibiotics do nothing',name:'ADENOVIRUS'},
 pseudo:{hp:10,r:5,ai:'charge',tier:0,size:2,col:'#2aa65a',tip:'Charges along the red line: step aside',name:'PSEUDOMONAS'},
 candida:{hp:20,r:7,ai:'stab',tier:1,size:2,fungus:1,tough:1,col:'#e8a12a',tip:'Stabs with a thread: stay out of line',name:'CANDIDA'},
 borrelia:{hp:9,r:4.5,ai:'weave',tier:1,size:3,col:'#3b6fd8',tip:'Corkscrews across your path',name:'BORRELIA'},
 asper:{hp:22,r:7,ai:'lob',tier:3,size:2,fungus:1,tough:1,col:'#6f9a2a',tip:'Lobs spores: leave the marked circle',name:'ASPERGILLUS'},
 worm:{hp:60,r:7,ai:'worm',tier:4,size:1,tough:1,para:1,col:'#d9774a',tip:'Hunts you. Too big to swallow',name:'HOOKWORM'},
 epider:{hp:26,r:6,ai:'shield',tier:6,size:1,tough:1,col:'#7fd8e8',tip:'Its slime shields germs. Kill it first',name:'BIOFILM MAKER'},
},
CX:[
 ['adeno','germ','Adenovirus','A virus, far smaller than a bacterium, that can only copy itself inside your cells. It causes colds, eye infections and stomach bugs. Antibiotics do nothing to viruses.'],
 ['pseudo','germ','Pseudomonas aeruginosa','A rod that swims with a single flagellum and makes blue-green pigments. It infects burns, wounds and damaged lungs, and resists many antibiotics.'],
 ['candida','germ','Candida albicans','A yeast that normally lives on us harmlessly. When defences drop it can grow long threads, called hyphae, that push into tissue. It is a fungus, so antibiotics do not touch it.'],
 ['borrelia','germ','Borrelia burgdorferi','A corkscrew-shaped spirochaete spread by ticks, and the cause of Lyme disease. Its flagella sit inside its outer membrane, so it can drill through tissue.'],
 ['asper','germ','Aspergillus fumigatus','A mould that fills the air with tiny spores. Healthy lungs clear them every day, but people short of neutrophils can become seriously ill.'],
 ['worm','germ','Hookworm','A larva can burrow through bare skin, ride the blood to the lungs, then settle in the gut. It is far too big to swallow: eosinophils attack it from outside.'],
 ['epider','germ','Staph. epidermidis','Usually a harmless skin resident. On catheters and implants it builds a slimy biofilm that shields bacteria from immune cells and antibiotics.'],
],
make(A){
 const TAU=Math.PI*2,KD=GERMS.KD,clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
 let lobs=[],wait=0,met={},first=null;
 const tier=()=>A.R.oi*3+A.R.room;
 /* a germ's distance from the line it is aiming or striking along */
 const lineDist=(p,x,y,a,len)=>{const ca=Math.cos(a),sa=Math.sin(a),t=clamp((p.x-x)*ca+(p.y-y)*sa,0,len);return Math.hypot(p.x-x-ca*t,p.y-y-sa*t)};

 function reset(){lobs=[];wait=2.5;const t=tier();first=Object.keys(KD).filter(k=>KD[k].tier<=t&&!met[k])[0]||null}
 function newRun(){met={}}
 function pack(k){const K=KD[k],L=A.LV,CAM=A.CAM,y=CAM.y-4,l=A.Lx(y)+14,r=A.Rx(y)-14,cx=rnd(l+10,r-10),n=K.size+(k==='adeno'?A.R.oi*2:K.size>1&&A.R.oi>1?1:0);
  if(!met[k]){met[k]=1;A.banner(['NEW GERM: '+K.name,K.tip,2.6]);A.sfx('adapt')}
  for(let i=0;i<n;i++){let x=clamp(cx+(i-(n-1)/2)*(k==='adeno'?9:44),l,r),yy=y-(k==='adeno'?rnd(0,26):i*8);
   if(k==='borrelia'){const s=i%2?1:-1;yy=CAM.y+A.H*(.14+.13*i);x=s<0?A.Lx(yy)+8:A.Rx(yy)-8}
   const e=A.spawn(k,x,yy);e.cd=rnd(1,2.2);e.st=0;e.stt=0;
   if(k==='borrelia')e.side=x<CAM.x+A.W/2?1:-1;
   if(k==='worm'){e.a=Math.PI/2;e.trail=Array.from({length:10},(_,j)=>({x,y:yy-j*5.5}))}
   A.contain(e,e.r)}}
 /* a steady feed of specials on top of the waves, newest germ first so each gets its entrance */
 function direct(dt){for(const q of lobs){q.t-=dt;if(q.t<=0&&!q.done){q.done=1;A.ring(q.x,q.y,'#6f9a2a',3,q.r,.35);A.fx(q.x,q.y,'#c6e66a',14,60,.6);A.sfx('tox');if(Math.hypot(A.P.x-q.x,A.P.y-q.y)<q.r+A.P.r*.3)A.dmgPlayer(7)}}
  lobs=lobs.filter(q=>!q.done);
  if(A.LV.boss||A.room.cleared||A.room.mop||A.CAM.y<A.LV.exitY+120)return;
  wait-=dt;if(wait>0)return;const t=tier();wait=Math.max(2.6,5-t*.3);
  let big=0;for(const e of A.E)if(!e.dead&&e.K.ai&&e.K.ai!=='dart')big++;
  if(big>=5+A.R.oi*2){wait=1.5;return}
  if(first){pack(first);first=null;return}
  const pool=Object.keys(KD).filter(k=>KD[k].tier<=t&&!(k==='epider'&&A.E.some(e=>e.kind==='epider'&&!e.dead))&&!(k==='worm'&&A.E.filter(e=>e.kind==='worm'&&!e.dead).length>=2));
  pack(pool[Math.floor(Math.random()*pool.length)])}

 function ai(e,dt,vis,slow,flow){const K=e.K,P=A.P,dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,steer=(vx,vy,k)=>{e.vx+=(vx-e.vx)*k*dt;e.vy+=(vy-e.vy)*k*dt},touch=(n,extra)=>d<e.r+P.r*.6+(extra||0)&&(A.dmgPlayer(n),true);
  const sdt=dt*slow;e.stt-=sdt;e.cd-=sdt;
  if(!vis){steer(0,flow+22,3)}
  else switch(K.ai){
   case'dart':{const w=Math.sin(e.t*7+e.ph)*75;steer(ux*52-uy*w,uy*52+ux*w+flow*.4,5);if(touch(3)){e.hp=0;A.kill(e,'shot');return}}break;
   case'charge':if(e.st===1){e.vx=e.vy=0;if(e.stt<=0){e.st=2;e.stt=.55;A.sfx('blob')}}
    else if(e.st===2){e.vx=Math.cos(e.a)*230;e.vy=Math.sin(e.a)*230;touch(8,1);if(e.stt<=0){e.st=0;e.cd=rnd(1.6,2.6);e.vx*=.1;e.vy*=.1}}
    else{steer(ux*(d>90?45:-20),uy*(d>90?45:-20)+flow*.3,2);e.a=Math.atan2(dy,dx);if(e.cd<=0&&d<150){e.st=1;e.stt=.75}touch(5)}break;
   case'stab':if(e.st){e.vx=e.vy=0;if(e.st===1&&e.stt<=0){e.st=2;e.stt=.5;A.sfx('tox')}else if(e.st===2){if(lineDist(P,e.x,e.y,e.a,reach(e))<P.r*.5+2)A.dmgPlayer(7);if(e.stt<=0){e.st=0;e.cd=rnd(1.4,2.2)}}}
    else{steer(ux*24,uy*24+flow*.3,1.5);e.a=Math.atan2(dy,dx);if(e.cd<=0&&d<105){e.st=1;e.stt=.8}touch(5)}break;
   case'weave':{if(e.x<A.Lx(e.y)+e.r+4)e.side=1;else if(e.x>A.Rx(e.y)-e.r-4)e.side=-1;e.vx=e.side*62;e.vy=Math.sin(e.t*5+e.ph)*55+clamp(dy*.35,-18,18)+flow*.3;e.a=Math.atan2(e.vy,e.vx);touch(6,2)}break;
   case'lob':steer(Math.sin(e.t+e.ph)*8,flow*.3+(d>140?16:0),1.5);if(e.cd<=0&&d<200){e.cd=rnd(2.6,3.4);const n=A.R.oi>1?3:A.R.oi?2:1;for(let i=0;i<n;i++)lobs.push({x:P.x+(i?rnd(-45,45):0),y:P.y+(i?rnd(-45,45):0),sx:e.x,sy:e.y,t:1.15+i*.12,max:1.15+i*.12,r:21});A.sfx('blob')}touch(4);break;
   case'shield':{let tx=0,ty=0,n=0;for(const o of A.E)if(o!==e&&!o.dead&&!o.friend&&!o.K.boss&&Math.abs(o.x-e.x)<90&&Math.abs(o.y-e.y)<90){tx+=o.x;ty+=o.y;n++;if(Math.hypot(o.x-e.x,o.y-e.y)<AURA)o.shld=.12}
     if(n){tx=tx/n-e.x;ty=ty/n-e.y}steer(clamp(tx,-28,28),clamp(ty,-28,28)+flow*.5,1.5);touch(4)}break;
   case'worm':{const want=Math.atan2(dy,dx)+Math.sin(e.t*4)*.7;let da=want-e.a;da=Math.atan2(Math.sin(da),Math.cos(da));e.a+=clamp(da,-2*sdt,2*sdt);e.vx=Math.cos(e.a)*42;e.vy=Math.sin(e.a)*42;touch(8);for(let i=2;i<e.trail.length;i+=2){const s=e.trail[i];if(Math.hypot(P.x-s.x,P.y-s.y)<4+P.r*.6){A.dmgPlayer(5);break}}}break;}
  e.x+=e.vx*dt*slow;e.y+=e.vy*dt*slow;A.contain(e,e.r);if(e.st!==2)A.pushOut(e);
  if(e.trail){let px=e.x,py=e.y;for(const s of e.trail){const ax=s.x-px,ay=s.y-py,l=Math.hypot(ax,ay);if(l>5.5){s.x=px+ax/l*5.5;s.y=py+ay/l*5.5}px=s.x;py=s.y}}}
 const AURA=46,reach=()=>95;
 /* shots that strike a worm's body wound the worm */
 function bodies(PB){for(const e of A.E){if(!e.trail||e.dead)continue;for(const b of PB){if(b.life<=0||b.last===e)continue;for(const s of e.trail)if((b.x-s.x)**2+(b.y-s.y)**2<(4.5+b.r)**2){A.hurt(e,b.dmg*.6,'shot');if(b.pierce-->0)b.last=e;else b.life=0;break}}}}
 function died(e){if(!e.trail)return;for(const s of e.trail)A.fx(s.x,s.y,e.K.col,5,60,.5)}

 /* warnings and auras, drawn under the germs */
 function under(c,t){const dash=(x,y,a,len,al,w)=>{c.setLineDash([4,3]);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len);c.strokeStyle='rgba(215,20,45,'+al+')';c.lineWidth=w;c.stroke();c.setLineDash([])},disc=(x,y,r,f,s,w)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w||1;c.stroke()}};
  for(const e of A.E){if(e.dead||!e.K.ai||!A.onS(e,60))continue;
   if(e.K.ai==='shield')disc(e.x,e.y,AURA+Math.sin(t*4)*1.5,'rgba(90,205,225,.17)','rgba(20,130,160,.6)',1.2);
   else if(e.K.ai==='charge'&&e.st===1){const k=1-e.stt/.75;dash(e.x,e.y,e.a,126,.35+k*.6,1+k*2)}
   else if(e.K.ai==='stab'&&e.st===1){const k=1-e.stt/.8;dash(e.x,e.y,e.a,reach(e),.35+k*.6,1+k*2)}
   else if(e.K.ai==='stab'&&e.st===2){const out=Math.min(1,(.5-e.stt)/.08,e.stt/.15),len=reach(e)*Math.max(0,out),ex=e.x+Math.cos(e.a)*len,ey=e.y+Math.sin(e.a)*len;c.lineCap='round';
    for(const[w,col]of[[6,'#4a2600'],[4,'#f4b73a'],[1,'#fff0c0']]){c.beginPath();c.moveTo(e.x,e.y);c.lineTo(ex,ey);c.strokeStyle=col;c.lineWidth=w;c.stroke()}disc(ex,ey,3.2,'#f4b73a','#4a2600');c.lineCap='butt'}}
  for(const q of lobs){const k=1-q.t/q.max;disc(q.x,q.y,q.r,'rgba(215,20,45,'+(.08+k*.2)+')','rgba(200,20,40,'+(.45+k*.5)+')',1.2);disc(q.x,q.y,q.r*k,null,'rgba(200,20,40,.7)')}}
 /* lobbed spores, in the air above everything */
 function over(c){for(const q of lobs){const k=1-q.t/q.max,x=q.sx+(q.x-q.sx)*k,y=q.sy+(q.y-q.sy)*k-Math.sin(k*Math.PI)*36,r=3+Math.sin(k*Math.PI)*2;
   c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle='#9cc43c';c.fill();c.strokeStyle='#1d3005';c.lineWidth=1.2;c.stroke()}}
 return{reset,newRun,pack,direct,ai,bodies,died,under,over}}
};
