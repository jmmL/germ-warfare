/* The rules that make the game what it is. A change that breaks one of these may look fine on screen. */
const {test,expect}=require('./game');

test.beforeEach(async({game})=>{await game.open();await game.play();await game.eval('E=[];Q=[]')});

/* damage one shot of strength 1 does to a fresh germ */
const hit=(game,kind,setup='')=>game.eval(`{const e=spawn(${JSON.stringify(kind)},240,P.y-80);e.hp=e.max=1000;${setup};hurt(e,1,'shot');1000-e.hp}`);

test('a capsule blunts shots until the germ is opsonised',async({game})=>{
 const plain=await hit(game,'staph'),capsule=await hit(game,'pneumo'),coated=await hit(game,'pneumo','opsonize(e,5)');
 expect(capsule).toBeLessThan(plain);
 expect(coated).toBeGreaterThan(plain);
});

test('gut flora cannot be hurt by your shots',async({game})=>{
 expect(await hit(game,'comm')).toBe(0);
});

test('easy takes less out of your cell and your tissue than hard',async({game})=>{
 const lost=diff=>game.eval(`R.diff=${JSON.stringify(diff)};P.inv=0;P.dash=0;P.hp=P.max;R.tissue=100;dmgPlayer(10);harm(10);[P.max-P.hp,100-R.tissue]`);
 const [hard,easy]=[await lost('hard'),await lost('easy')];
 expect(hard).toEqual([10,10]);
 expect(easy[0]).toBeLessThan(hard[0]);
 expect(easy[1]).toBeLessThan(hard[1]);
});

test('a hit gives a moment of safety, and a dash passes through harm',async({game})=>{
 expect(await game.eval('P.inv=0;P.hp=P.max;dmgPlayer(5);dmgPlayer(5);P.max-P.hp')).toBe(5);
 expect(await game.eval('P.inv=0;P.dash=.1;P.hp=P.max;dmgPlayer(5);P.max-P.hp')).toBe(0);
});

test('germs that slip off the bottom harm the tissue',async({game})=>{
 await game.eval('P.y=LV.len/2;camUpdate(0,true);R.tissue=100;R.inf=0;spawn("staph",240,CAM.y+H+40)');
 await game.step(2);
 expect(await game.eval('[R.leak,R.tissue<100]')).toEqual([1,true]);
});

test('antibiotics kill bacteria and friendly flora, but not MRSA',async({game})=>{
 await game.eval('R.abx=1;for(let i=0;i<20;i++)spawn("staph",150+i*9,P.y-100);spawn("comm",240,P.y-60);spawn("mrsa",240,P.y-130)');
 const hp=await game.eval('E.find(e=>e.kind==="mrsa").hp');
 await game.eval('useAbx()');
 expect(await game.eval('E.filter(e=>e.kind==="staph"&&!e.dead&&!e.res).length'),'the survivors are resistant').toBe(0);
 expect(await game.eval('E.filter(e=>e.kind==="staph"&&!e.dead).length')).toBeLessThan(20);
 expect(await game.eval('E.filter(e=>e.kind==="comm"&&!e.dead).length')).toBe(0);
 expect(await game.eval('E.find(e=>e.kind==="mrsa").hp')).toBe(hp);
});

test('early levels are shorter than later ones',async({game})=>{
 const len=room=>game.eval(`R.oi=0;R.room=${room};R.order[0]="skin";makeLevel(ORG.skin,false).len`);
 const first=await len(0);
 await game.eval('R.oi=2');
 expect(first).toBeLessThan(await game.eval('R.room=0;makeLevel(ORG.skin,false).len'));
});
