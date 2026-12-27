/* A run from start to finish, what happens when it goes wrong, and what is kept between visits. */
const {test,expect,ROOT}=require('./game');
const fs=require('fs'),path=require('path');

test('the page and everything it links to is in the repository',async({game})=>{
 await game.open();
 expect(await game.screen()).toBe('title');
 const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'manifest.webmanifest'),'utf8'));
 const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
 const linked=[...html.matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)].map(m=>m[1]).concat(manifest.icons.map(i=>i.src));
 for(const file of linked)expect(fs.existsSync(path.join(ROOT,file)),file).toBe(true);
});

test('a new player can get from the title screen into the first level by tapping',async({game})=>{
 await game.open();
 await game.tap('START RUN');
 expect(await game.screen()).toBe('select');
 await game.tap('SELECT CELL');
 expect(await game.screen()).toBe('brief');
 await game.tap('START GAME');
 expect(await game.screen()).toBe('play');
 expect(await game.eval('[R.cell,R.diff,R.room,R.oi]')).toEqual(['neut','hard',0,0]);
 await game.seconds(3);
 expect(await game.eval('E.length'),'germs arrive').toBeGreaterThan(0);
});

test('a whole run can be won: nine levels, three bosses, every choice in between',async({game})=>{
 test.slow();
 await game.open();
 await game.play();
 const seen=[];
 for(let step=0;step<60;step++){
  const screen=await game.screen();
  if(screen==='end')break;
  if(screen==='play'){
   seen.push(await game.eval('org().name+" "+R.room'));
   await game.sustain();await game.seconds(2);await game.sustain();
   // finish the level: reach the exit, or bring the boss down
   await game.eval('if(LV.boss)kill(room.bossE);else P.y=LV.exitY+5');
   for(let i=0;i<20&&await game.screen()==='play';i++){await game.sustain();await game.seconds(.5)}
  }else if(screen==='upgrade'){await game.step(40);await game.eval('takeUpgrade(upChoices[0])');await game.step(2)}
  else if(screen==='route'){await game.step(40);await game.eval('takeRoute(ROUTES[R.rooms%2])');await game.eval('if(S==="play")P.inv=1e9');await game.step(2)}
  else if(screen==='organ'){await game.tap('ENTER');await game.eval('P.inv=1e9')}
  else throw new Error('unexpected screen '+screen);
 }
 expect(await game.screen()).toBe('end');
 expect(await game.eval('endInfo.why')).toBe('All three tissues saved');
 expect(await game.eval('endInfo.win')).toBe(true);
 expect(seen.length).toBe(9);
 expect(await game.eval('[R.rooms,save.wins,save.unl.helper,save.unl.macro,save.unl.plasma,Object.keys(save.mem).length]')).toEqual([9,1,1,1,1,3]);
 expect(await game.eval('localStorage.getItem(RKEY)'),'a finished run is not offered again').toBeNull();
});

test('losing a cell calls in a spare, and losing the last one ends the run',async({game})=>{
 await game.open();
 await game.play({immortal:false});
 const spares=await game.eval('R.res');
 await game.eval('dmgPlayer(1e6)');
 expect(await game.eval('[S,R.res,P.hp===P.max]')).toEqual(['play',spares-1,true]);
 await game.eval('R.res=0;P.inv=0;P.dash=0;dmgPlayer(1e6)');
 await game.step(2);
 expect(await game.eval('[S,endInfo.win]')).toEqual(['end',false]);
});

test('losing all the tissue ends the run',async({game})=>{
 await game.open();
 await game.play();
 await game.eval('R.tissue=0');
 await game.step(5);
 expect(await game.eval('[S,endInfo.win]')).toEqual(['end',false]);
});

test('a run in progress survives closing the page',async({game})=>{
 await game.open();
 await game.play({cell:'neut',diff:'easy',room:1});
 const before=await game.eval('[R.cell,R.diff,R.room,R.oi,R.order]');
 await game.reload();
 await game.tap('CONTINUE RUN');
 expect(await game.screen()).toBe('play');
 expect(await game.eval('[R.cell,R.diff,R.room,R.oi,R.order]')).toEqual(before);
});

/* These two files were written by the game as players have it now. If either test fails, a change
   would wipe or break real players' progress: make the game read the old shape, don't edit the file. */
const oldSave=require('./fixtures/save-v1.json'),oldRun=require('./fixtures/run-v1.json');

test('progress saved by an earlier version is still there',async({game})=>{
 await game.open({save:oldSave});
 expect(await game.eval('save')).toMatchObject(oldSave);
 expect(await game.texts()).toContain('5 to spend');
});

test('a run saved by an earlier version can be continued',async({game})=>{
 await game.open({save:oldSave,run:oldRun});
 await game.tap('CONTINUE RUN');
 expect(await game.screen()).toBe('upgrade');
 await game.step(40);
 await game.eval('takeUpgrade(upChoices[0])');
 expect(await game.screen()).toBe('route');
 await game.step(40);
 await game.eval('takeRoute(ROUTES[0]);P.inv=1e9');
 await game.seconds(3);
 expect(await game.eval('[S,R.cell,R.room,R.ups.length]')).toEqual(['play','macro',1,oldRun.R.ups.length+1]);
});

test('settings and difficulty are remembered',async({game})=>{
 await game.open();
 await game.tap('DIFFICULTY: HARD');
 await game.tap('SETTINGS');
 await game.tap('AUTO-AIM: OFF');
 await game.tap('SCREEN SHAKE: ON');
 await game.reload();
 expect(await game.eval('[save.diff,save.auto,save.noshake]')).toEqual(['easy',1,1]);
});

test('memory T cells buy permanent upgrades that apply to the next run',async({game})=>{
 await game.open({save:{marrow:3,unl:{neut:1}}});
 await game.tap('MEMORY T CELLS');
 await game.tap('HARDY STEM CELLS');
 await game.tap('HARDY STEM CELLS');
 expect(await game.eval('[save.marrow,save.perk.hp]')).toEqual([0,1]);
 await game.play();
 expect(await game.eval('P.max')).toBe(Math.round(await game.eval('CELLS.neut.hp')*1.1));
});
