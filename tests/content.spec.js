/* Runs everything the game can throw at you. A typo or a missing sprite anywhere in here
   would otherwise only show up deep into a run. The harness fails a test on any error. */
const {test,expect}=require('./game');

const everyCell=['neut','macro','plasma','helper'];

for(const cell of everyCell)test(`${cell}: firing, dashing, special and antibiotic`,async({game})=>{
 await game.open();
 await game.eval('save.auto=1');
 await game.play({cell});
 await game.eval('for(let i=0;i<30;i++)spawn("staph",180+i*4,P.y-60-(i%5)*12);R.abx=1');
 await game.eval('edge.Special=1');await game.seconds(1);
 await game.eval('edge.Dash=1');await game.seconds(1);
 await game.eval('edge.KeyE=1');await game.seconds(1);
 await game.sustain();await game.seconds(2);
 expect(await game.eval('R.kills')).toBeGreaterThan(0);
 expect(await game.eval('R.abx')).toBe(0);
});

test('every kind of germ can arrive, attack, be drawn and die',async({game})=>{
 await game.open();
 await game.play();
 const kinds=await game.eval('Object.keys(KD).filter(k=>!KD[k].boss)');
 expect(kinds.length).toBeGreaterThan(15);
 for(const kind of kinds){
  await game.eval(`E=[];EB=[];const e=spawn(${JSON.stringify(kind)},P.x,P.y-90);e.cd=.3;e.st=0;e.stt=0;e.side=1;if(e.kind==='worm'){e.a=Math.PI/2;e.trail=Array.from({length:10},(_,j)=>({x:e.x,y:e.y-j*5.5}))}`);
  await game.sustain();await game.seconds(2);
  await game.eval('for(const e of E)if(!e.friend){e.inv=0;e.shld=0;kill(e,"shot")}');
  await game.step(5);
  expect(game.errors,kind).toEqual([]);
 }
});

for(const organ of['skin','lung','gut'])test(`${organ} boss: every phase of the fight, then victory`,async({game})=>{
 await game.open();
 await game.play({organ,room:2});
 expect(await game.eval('room.bossE.kind')).toBe(await game.eval(`ORG.${organ}.boss`));
 for(const health of[1,.6,.3,.1]){
  await game.eval(`room.bossE.hp=room.bossE.max*${health}`);
  for(let i=0;i<8;i++){await game.sustain();await game.seconds(1)}
 }
 await game.eval('kill(room.bossE)');
 for(let i=0;i<10&&await game.screen()==='play';i++){await game.sustain();await game.seconds(.5)}
 expect(await game.screen()).toBe('upgrade');
});

test('every upgrade, mutation and combo at once, through every random event',async({game})=>{
 test.setTimeout(180_000);
 await game.open();
 await game.eval('save.auto=1');
 await game.play();
 await game.eval('for(const u of UPS)gain(u);for(const u of MUTS)gain(u)');
 expect(await game.eval('COMBOS.every(c=>combo(c[0]))')).toBe(true);
 const events=await game.eval('Object.keys(EVS)');
 for(const event of events){
  await game.eval(`startEvent(${JSON.stringify(event)})`);
  for(let i=0;i<3;i++){await game.sustain();await game.eval('edge.Dash=1;edge.Special=1');await game.seconds(1)}
  expect(game.errors,event).toEqual([]);
 }
 expect(await game.eval('R.kills')).toBeGreaterThan(20);
});

test('a player who only steers with auto-aim on gets going in the first level',async({game})=>{
 test.setTimeout(180_000);
 await game.open();
 await game.eval('save.auto=1');
 for(const cell of everyCell){
  await game.play({cell,diff:'easy',immortal:false});
  await game.seconds(20);
  expect(await game.eval('[S,R.tissue>50,R.kills>10]'),cell).toEqual(['play',true,true]);
 }
});
