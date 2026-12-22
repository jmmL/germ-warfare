/* Every screen, at every size: buttons stay on screen and apart, and no text runs off the side.
   A picture of each goes in the report, so a change to the look can be checked by eye. */
const {test,expect}=require('./game');

async function check(game,page,testInfo,name,{text=true}={}){
 await game.step(40);
 const {W,H,hit,out}=await page.evaluate(()=>{const cv=document.getElementById('c');
  return{W:__eval('W'),H:__eval('H'),hit:__eval('HIT.map(h=>({x:h.x,y:h.y,w:h.w,h:h.h}))'),
   out:__texts.filter(t=>t.x<-1||t.x+t.w>cv.width+1||t.y<-1||t.y+t.h>cv.height+1).map(t=>t.str)}});
 const box=h=>`${Math.round(h.x)},${Math.round(h.y)} ${Math.round(h.w)}x${Math.round(h.h)}`;
 for(const h of hit)expect.soft(h.x>=-1&&h.y>=-1&&h.x+h.w<=W+1&&h.y+h.h<=H+1,`${name}: button off screen at ${box(h)} on ${W}x${H}`).toBe(true);
 hit.forEach((a,i)=>hit.slice(i+1).forEach(b=>{
  const overlap=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1;
  expect.soft(overlap,`${name}: buttons overlap: ${box(a)} and ${box(b)}`).toBe(false)}));
 if(text)expect.soft(out,`${name}: text runs off screen`).toEqual([]);
 await testInfo.attach(name,{body:await page.screenshot(),contentType:'image/png'});
}

test('menus @screens',async({game,page},testInfo)=>{
 const see=(name,opts)=>check(game,page,testInfo,name,opts);
 await game.open({save:{marrow:40,unl:{neut:1,macro:1,plasma:1,helper:1},codex:{neut:1,staph:1},runs:3}});
 await see('title');
 await game.eval('S="select"');
 for(let i=0;i<4;i++){await game.eval(`sel=${i}`);await see('select '+i)}
 await game.eval('S="settings";setFrom="title"');await see('settings');
 await game.eval('S="marrow";sel=0');await see('marrow');
 await game.eval('S="codex";sel=0');await see('lymph notes');
 const pages=await game.eval('HOW.length');
 await game.eval('S="howto"');
 for(let i=0;i<pages;i++){await game.eval(`howPage=${i}`);await see('how to play '+(i+1))}
});

test('during a run @screens',async({game,page},testInfo)=>{
 test.setTimeout(180_000);
 const see=(name,opts)=>check(game,page,testInfo,name,opts);
 await game.open();
 await game.eval('startRun("neut")');await see('briefing');
 for(const organ of['skin','lung','gut']){await game.eval(`R.order=["${organ}","skin","gut"];S="organ"`);await see(organ+' card')}
 await game.play();await game.seconds(2);
 // floating text and germ labels move with the world, so only the buttons are checked mid-fight
 await see('playing',{text:false});
 await game.eval('for(const u of UPS)gain(u);for(const u of MUTS)gain(u);pauseGame()');
 await see('paused');
 const pages=await game.eval('pausePages');
 for(let i=1;i<pages;i++){await game.eval('turnPage(1)');await see('paused, page '+(i+1))}
 await game.eval('S="play";openUpgrade()');await see('pick an upgrade');
 await game.eval('S="route"');await see('route');
 await game.eval('endRun(false,"Your cells are exhausted")');await see('end of run');
});
