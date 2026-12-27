/* What the December review found and fixed. Each of these was once wrong on screen while every other test passed. */
const {test,expect,ROOT}=require('./game');
const fs=require('fs'),path=require('path');

test('the top bar names a power-up in full',async({game})=>{
 await game.open();await game.play();
 await game.eval('R.od="rapid";R.odT=5');await game.step(2);
 expect((await game.texts()).some(t=>/^RAPID \d/.test(t))).toBe(true);
});

test('no banner is drawn over the upgrade or route cards',async({game})=>{
 await game.open();await game.play();
 await game.eval('banner=["PUSHING DEEPER",1.4];openUpgrade()');await game.step(2);
 expect(await game.texts()).not.toContain('PUSHING DEEPER');
 await game.eval('banner=["PUSHING DEEPER",1.4];S="route"');await game.step(2);
 expect(await game.texts()).not.toContain('PUSHING DEEPER');
});

test('a busy fight can reach fever',async({game})=>{
 await game.open();await game.play();
 await game.eval('R.inf=49');
 for(let i=0;i<4;i++){await game.eval('edge.Space=1;P.scd=0;for(let j=0;j<60;j++)if(hostiles()<60)spawn("staph",P.x+rnd(-80,80),P.y-rnd(40,120))');await game.seconds(.5)}
 expect(await game.eval('R.inf')).toBeGreaterThan(50);
});

test('a strong build wears a boss down faster, and hitting it keeps the chain alive',async({game})=>{
 await game.open();
 const rate=async ups=>{await game.play({organ:'skin',room:2});await game.eval(ups+';card=null');
  for(let i=0;i<600;i++){await game.eval('const b=room.bossE;P.x=b.x;P.y=b.y+60;keys.ArrowUp=1;R.tissue=100;EB=[]');await game.step(1)}
  return game.eval('[1-room.bossE.hp/room.bossE.max,R.chain]')};
 const[base,chain]=await rate('0'),[strong]=await rate('for(let i=0;i<3;i++){gain(UPS[1]);gain(MUTS[0])}');
 expect(strong).toBeGreaterThan(base*1.5);
 expect(chain).toBeGreaterThan(10);
});

test('winning on the hardest setting opens the next one',async({game})=>{
 await game.open();await game.play();
 await game.eval('endRun(true,"All three tissues saved")');
 expect(await game.eval('[save.tier,R.newTier]')).toEqual([1,1]);
 await game.eval('toTitle("diff");toggleDiff()');
 expect(await game.eval('save.diff')).toBe('sep1');
 await game.play({diff:'sep1'});
 expect(await game.eval('diff().name')).toBe('SEPSIS 1');
});

test('tissue carries from one organ to the next',async({game})=>{
 await game.open();await game.play();
 await game.eval('R.tissue=30;R.oi=1;toOrgan()');
 expect(await game.eval('R.tissue')).toBe(80);
});

test('every file the offline copy saves is in the repository',async()=>{
 const sw=fs.readFileSync(path.join(ROOT,'sw.js'),'utf8'),files=[...sw.match(/FILES=\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]).filter(f=>f!=='./');
 expect(files.length).toBeGreaterThan(8);
 for(const f of files)expect(fs.existsSync(path.join(ROOT,f)),f).toBe(true);
});

test('a level fought thoroughly is a sterile field, and one run through is not',async({game})=>{
 await game.open();
 for(const[kills,swept]of[[5,0],[5000,1]]){
  await game.play();
  await game.eval(`R.kills+=${kills};E=[];R.tissue=80;P.y=LV.exitY+5`);await game.step(3);
  expect(await game.eval('[room.swept,R.sweeps||0,R.tissue>80]')).toEqual([swept,swept,!!swept]);
 }
});

test('high contrast and both text sizes draw every reading screen',async({game})=>{
 await game.open({save:{hc:1,smalltext:1,codex:{neut:1,comp:1}}});
 const pages=await game.eval('HOW.length');
 for(const small of[1,0]){
  await game.eval(`save.smalltext=${small};S="howto"`);
  for(let i=0;i<pages;i++){await game.eval(`howPage=${i}`);await game.step(3)}
  await game.eval('S="codex";sel=cxSel=CX.findIndex(c=>c[0]==="comp")');await game.step(3);
 }
 await game.play();await game.eval('for(let i=0;i<8;i++)EB.push({type:"lk",x:P.x+i*8-30,y:P.y-60,vx:0,vy:5,r:2.6,life:5})');await game.seconds(1);
 expect(await game.eval('save.hc')).toBe(1);
});
