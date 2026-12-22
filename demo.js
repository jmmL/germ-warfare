/* The cell select screen's looping demo of each special: press, then what happens.
   It uses the game's own sprites, handed in by index.html. Positions are worked out from the time alone. */
const SPECIALDEMO=api=>{
const TAU=Math.PI*2,LOOP=3.8,FIRE=1.1; // seconds: one loop, and when the button goes down in it
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>1-(1-clamp(t))**2;
const PTS=[[[0,0],[3,1],[1,-3]],[[0,0],[-3,1],[0,3],[3,-1]],[[0,0],[3,-2],[-2,-2]]];
const germ=(c,x,y,i,t,ops)=>api.enemy(c,{kind:'staph',K:api.germK,x,y,r:3.5,t,a:i,ph:i*2,pts:PTS[i%3],ops,hit:0,hp:1,max:0});
const dashed=(c,col,w,path)=>{c.setLineDash([2,2]);c.strokeStyle=col;c.lineWidth=w;c.beginPath();path();c.stroke();c.setLineDash([])};
function pop(c,x,y,k){if(k<=0||k>=1)return;api.circ(c,x,y,2+k*8,null,'rgba(106,47,176,'+(1-k)+')',1.5);c.fillStyle='rgba(106,47,176,'+(1-k)+')';for(let i=0;i<6;i++){const a=i/6*TAU;c.fillRect(Math.round(x+Math.cos(a)*(3+k*12)),Math.round(y+Math.sin(a)*(3+k*12)),2,2)}}
const shot=(c,x1,y1,x2,y2,k)=>{if(k>0&&k<1)api.circ(c,lerp(x1,x2,k),lerp(y1,y2,k),1.6,'#fff','#35041f',1)};
const ally=(c,x,y,t,dir,fast)=>{api.ally(c,x,y,5,t,dir);if(fast)api.circ(c,x,y,7,null,'rgba(20,150,140,.8)',1)};

const SCENES={
 neut(c,w,h,t,u){const px=w*.2,py=h*.5,nx=px+Math.min(70,w*.34),R=Math.min(32,h*.4);
  if(u<0)dashed(c,'rgba(25,90,190,.8)',1.2,()=>c.arc(nx,py,R,0,TAU));
  else api.net(c,{x:nx,y:py,r:R*ease(u/.2),seed:7,life:(LOOP-FIRE-u)*3});
  [[-.45,-.4],[.35,-.15],[-.1,.45],[.5,.4]].forEach(([a,b],i)=>{const die=1+i*.25,d=Math.max(0,-u)*26,x=nx+a*R+d,y=py+b*R;if(u<die)germ(c,x+(u>0?Math.sin(t*30+i)*.6:0),y,i,t,0);else pop(c,x,y,(u-die)*3)});
  return{x:px,y:py,dir:0}},
 macro(c,w,h,t,u){const py=h*.5,x0=w*.18,len=Math.min(90,w*.42),k=ease(u/.3),px=x0+(u<0?0:len*k);
  if(u<0)dashed(c,'rgba(180,90,0,.9)',2,()=>{c.moveTo(x0+10,py);c.lineTo(x0+10+len,py)});
  [[.35,-5],[.62,6],[.9,-3]].forEach(([f,dy],i)=>{const gx=x0+len*f+Math.max(0,-u)*18,gy=py+dy,eaten=u>=0&&px+8>=gx;if(!eaten)germ(c,gx,gy,i,t,0);else{const at=(f*len-8)/len,q=clamp((u-.3*(1-Math.sqrt(1-clamp(at))))/.35);if(q<1)germ(c,lerp(gx,px,q),lerp(gy,py,q),i,t,0)}});
  if(u>.45&&u<1.8)for(let i=0;i<3;i++){const q=(u-.45-i*.2)/.8;if(q>0&&q<1)api.txt(c,'+',px-10+i*9,py-12-q*14,'#0f7a4a','center',api.FB,'#fff')}
  return{x:px,y:py,dir:0,after:u>.05&&u<.35?[x0+(px-x0)*.4,x0+(px-x0)*.7]:null}},
 plasma(c,w,h,t,u){const px=w*.34,py=h*.5,R=Math.min(70,w*.3),G=[[.55,-.55],[.95,.05],[.5,.6],[-.75,-.35]].map(([a,b])=>[px+a*R,py+b*Math.min(R*.7,h*.45)]);
  if(u<0)dashed(c,'rgba(170,120,0,.9)',1.2,()=>c.arc(px,py,R,0,TAU));else if(u<.45)api.circ(c,px,py,R*ease(u/.45),'rgba(255,210,63,'+(.35-u*.7)+')','#c99400',2);
  G.forEach(([gx,gy],i)=>{const die=1.3+i*.22,x=gx+Math.max(0,-u)*(i===3?-14:14);if(u<die){if(u>.2)api.circ(c,x,gy,8.5+Math.sin(t*8+i),'rgba(255,210,63,.55)','#c99400',1.2);germ(c,x,gy,i,t,u>.2?1:0);if(i<3)shot(c,px,py,gx,gy,(u-die+.3)/.3)}else pop(c,x,gy,(u-die)*3)});
  if(u>0)for(let i=0;i<2;i++){const tg=G[i?2:3],k=ease((u-.1)/1.6),ax=lerp(w*(i?.6:.1),tg[0]-7,k),ay=lerp(h+8,tg[1],k);ally(c,ax,ay,t+i,Math.atan2(tg[1]-ay,tg[0]-ax))}
  return{x:px,y:py,dir:0}},
 helper(c,w,h,t,u){const px=w*.2,py=h*.5,G=[[.62,.2],[.8,.55],[.68,.82],[.9,.3]].map(([a,b])=>[w*a,h*b]);
  if(u>=0&&u<.5)api.circ(c,px,py,4+u*100,null,'rgba(20,150,140,'+(1-u*2)+')',2);
  const die=[1.05,1.25,1.45,1.65];G.forEach(([gx,gy],i)=>{const x=gx+Math.max(0,-u)*14;if(u<die[i])germ(c,x,gy,i,t,0);else pop(c,x,gy,(u-die[i])*3)});
  /* one helper is already with you, two more answer the call */
  [[px+4,py-h*.3,0,1,3],[w*.3,h+8,0,2],[w*.45,-8,0,3]].forEach(([sx,sy,_,g1,g2],i)=>{if(i&&u<0)return;let x=sx,y=sy;
   if(u<0){x=px+Math.cos(t*2)*16;y=py-18+Math.sin(t*2)*4}else{const a=G[i===0?0:i],b=G[g2===undefined?g1:g2],k1=ease((u-.2)/.85),k2=ease((u-die[i===0?0:i])/.4);x=lerp(lerp(i?sx:px+16,a[0]-6,k1),b[0]-6,i===0?k2:0);y=lerp(lerp(i?sy:py-18,a[1],k1),b[1],i===0?k2:0)}
   ally(c,x,y,t+i,0,u>=0)});
  return{x:px,y:py,dir:0}}};

/* the control you press: the on-screen button on touch, otherwise the key */
function control(c,w,h,label,mode,u){const down=u>=0&&u<.25,ripple=u>=0&&u<.6;
 if(mode==='touch'){c.font=api.FB;const R=Math.max(14,c.measureText(label).width/2+3),x=w-R-5,y=h-R-5,r=R-(down?2:0);if(ripple)api.circ(c,x,y,R+u*22,null,'rgba(226,80,138,'+(1-u/.6)+')',2);api.circ(c,x,y,r,down?'#fff':'#e2508a','#ffd0e4',1.5);api.txt(c,label,x,y-4,down?'#7a1f4a':'#fff','center',api.FB,down?null:'#7a1f4a')}
 else{const s=mode==='pad'?'A':'SPACE';c.font=api.FB;const bw=Math.ceil(c.measureText(s).width)+12,x=w-bw-5,y=h-20+(down?2:0);c.fillStyle='#4a3668';c.fillRect(x,y,bw,15);c.fillStyle=down?'#fff':'#eadff2';c.fillRect(x,y,bw,down?14:12);api.txt(c,s,x+bw/2,y+2,'#2b1446','center',api.FB)}}

/* draws cell k's demo in the box, t seconds after it was chosen */
function draw(c,k,x,y,w,h,t,mode){const u=t%LOOP-FIRE;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();api.floor(c,x,y,w,h);c.translate(x,y);
 const me=SCENES[k](c,w,h,t,u);
 if(me.after)for(const ax of me.after){c.globalAlpha=.35;api.cell(c,k,ax,me.y,t,me.dir);c.globalAlpha=1}
 api.cell(c,k,me.x,me.y,t,me.dir);
 control(c,w,h,api.label(k),mode,u);
 const fade=Math.max(1-t%LOOP/.2,(t%LOOP-LOOP+.25)/.25);if(fade>0){c.fillStyle='rgba(29,20,48,'+clamp(fade)+')';c.fillRect(0,0,w,h)}
 c.restore();c.strokeStyle='#6b4f99';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1)}
return{draw}};
