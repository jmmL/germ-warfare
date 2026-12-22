const {test,expect}=require('./game');

test.describe('touch',()=>{
 let size;
 test.beforeEach(async({game,page})=>{await game.open();await game.play();size=page.viewportSize()});

 test('left thumb moves while right thumb aims and fires',async({game})=>{
  const x=await game.eval('P.x'),y=size.height*.7;
  await game.touch('touchstart',1,60,y);await game.touch('touchmove',1,110,y);
  await game.touch('touchstart',2,size.width-60,y);await game.touch('touchmove',2,size.width-60,y-50);
  await game.seconds(.5);
  expect(await game.eval('P.x')).toBeGreaterThan(x+20);
  expect(await game.eval('P.dir')).toBeCloseTo(-Math.PI/2,1);
  expect(await game.eval('PB.filter(b=>!b.ally).length')).toBeGreaterThan(0);
 });

 test('firing carries on while the right thumb taps DASH',async({game})=>{
  const y=size.height*.7,x=size.width-60;
  await game.touch('touchstart',2,x,y);await game.touch('touchmove',2,x,y-50);await game.seconds(.3);
  await game.touch('touchend',2,x,y-50);await game.step(2);
  await game.tapNow('DASH');
  expect(await game.eval('P.dcd')).toBeGreaterThan(0);
  await game.seconds(.5);
  expect(await game.eval('PB.filter(b=>!b.ally&&b.life>.3).length'),'still firing').toBeGreaterThan(0);
 });

 test('the special button and a quick tap on the right both set off the special',async({game})=>{
  await game.tapNow(await game.eval('CELLS[R.cell].btn'),{last:true});
  expect(await game.eval('NETS.length')).toBe(1);
  await game.eval('P.scd=0');
  await game.touch('touchstart',3,size.width-90,size.height*.55);await game.touch('touchend',3,size.width-90,size.height*.55);
  await game.step(2);
  expect(await game.eval('NETS.length')).toBe(2);
 });

 test('II pauses and RESUME counts back in',async({game})=>{
  await game.tap('II');
  expect(await game.screen()).toBe('pause');
  const t=await game.eval('P.t');await game.seconds(1);
  expect(await game.eval('P.t')).toBe(t);
  await game.tap('RESUME');
  expect(await game.eval('[S,countT>0]')).toEqual(['play',true]);
 });
});

test.describe('keyboard and mouse @desktop',()=>{
 test.skip(({isMobile})=>isMobile,'desktop only');
 test.beforeEach(async({game})=>{await game.open();await game.play()});

 test('move, dash, fire, special and pause',async({game,page})=>{
  const x=await game.eval('P.x');
  await page.keyboard.down('KeyD');await game.seconds(.3);
  await page.keyboard.press('ShiftLeft');await game.seconds(.2);
  await page.keyboard.up('KeyD');
  expect(await game.eval('P.x')).toBeGreaterThan(x+30);
  expect(await game.eval('P.dcd')).toBeGreaterThan(0);
  await page.mouse.move(640,100);await page.mouse.down();await game.seconds(.2);await page.mouse.up();
  expect(await game.eval('PB.length')).toBeGreaterThan(0);
  await page.keyboard.press('Space');await game.step(2);
  expect(await game.eval('NETS.length')).toBe(1);
  await page.keyboard.press('KeyP');await game.step(2);
  expect(await game.screen()).toBe('pause');
 });
});
