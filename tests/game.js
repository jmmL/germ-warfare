/* The test harness. The game has no build step or test hooks of its own, so this:
   - serves the real files from the repository on a made-up origin (no web server needed),
   - adds one line to index.html *as served to the test* that lets tests read and set game state,
   - makes randomness seeded and the clock manual, so a test plays out the same way every time,
   - records the text drawn on the canvas, so tests can tap a button by its label. */
const fs=require('fs'),path=require('path');
const base=require('@playwright/test');

const ROOT=path.join(__dirname,'..'),ORIGIN='http://germ.test';
const FONTS=path.join(ROOT,'node_modules/@fontsource/silkscreen/files');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const HOOK='window.__eval=code=>eval(code);';
const FONT_CSS=[400,700].map(w=>`@font-face{font-family:'Silkscreen';font-weight:${w};src:url(${ORIGIN}/font-${w}.woff2) format('woff2')}`).join('');

function page_setup(seed){
 let s=seed>>>0;
 Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 let now=0,queue=[];
 performance.now=()=>now;
 window.requestAnimationFrame=cb=>queue.push(cb);
 window.__texts=[];
 const fill=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.fillText=function(str,x,y,...rest){
  if(this.canvas.id==='c'){const m=this.getTransform(),w=this.measureText(str).width,al=this.textAlign,
    left=al==='center'?x-w/2:al==='right'?x-w:x,size=parseFloat(this.font.match(/(\d+)px/)[1]);
   window.__texts.push({str:String(str),x:left*m.a+m.e,y:y*m.d+m.f,w:w*m.a,h:size*m.d})}
  return fill.call(this,str,x,y,...rest)};
 window.__step=frames=>{for(let i=0;i<frames;i++){now+=1000/60;const run=queue;queue=[];window.__texts=[];for(const cb of run)cb(now)}};
 // no sound in tests
 window.AudioContext=window.webkitAudioContext=undefined;
}

class Game{
 constructor(page){this.page=page;this.errors=[]}
 async open({seed=1,save,run}={}){
  const page=this.page;
  await page.addInitScript(page_setup,seed);
  if(save||run)await page.addInitScript(([save,run])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');
   if(save)localStorage.setItem('germwarfare.save.v1',JSON.stringify(save));if(run)localStorage.setItem('germwarfare.run.v1',JSON.stringify(run))},[save,run]);
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',headers:{'access-control-allow-origin':'*'},body:FONT_CSS});
   if(url.origin!==ORIGIN)return route.abort();
   const font=url.pathname.match(/^\/font-(\d+)\.woff2$/);
   if(font)return route.fulfill({contentType:'font/woff2',headers:{'access-control-allow-origin':'*'},path:path.join(FONTS,`silkscreen-latin-${font[1]}-normal.woff2`)});
   const file=path.join(ROOT,url.pathname==='/'?'index.html':url.pathname);
   if(!fs.existsSync(file)){this.errors.push('missing file: '+url.pathname);return route.fulfill({status:404,body:''})}
   let body=fs.readFileSync(file);
   if(file.endsWith('index.html')){
    const html=body.toString(),end=/\}\s*<\/script>\s*<\/body>/;
    if(!end.test(html))throw new Error('tests/game.js: cannot find the end of the game script in index.html');
    body=html.replace(end,m=>HOOK+'\n'+m);
   }
   route.fulfill({contentType:TYPES[path.extname(file)]||'application/octet-stream',body});
  });
  await this.load();
 }
 async load(){
  await this.page.goto(ORIGIN+'/');
  await this.page.evaluate(()=>Promise.all([document.fonts.load('8px Silkscreen'),document.fonts.load('700 8px Silkscreen')]));
  await this.step(2);
 }
 async reload(){await this.load()}
 /* read or change anything inside the game: game.eval('P.hp'), game.eval('R.res=0') */
 eval(code){return this.page.evaluate(c=>window.__eval(c),code)}
 step(frames=1){return this.page.evaluate(n=>window.__step(n),frames)}
 seconds(s){return this.step(Math.round(s*60))}
 screen(){return this.eval('S')}
 texts(){return this.page.evaluate(()=>window.__texts.map(t=>t.str))}
 /* where the label is on screen, in CSS pixels */
 async locate(label){
  const at=await this.page.evaluate(label=>{
   const t=window.__texts.find(t=>t.str===label)||window.__texts.find(t=>t.str.startsWith(label));if(!t)return null;
   const cv=document.getElementById('c'),r=cv.getBoundingClientRect();
   return{x:r.left+(t.x+t.w/2)*r.width/cv.width,y:r.top+(t.y+t.h/2)*r.height/cv.height}},label);
  if(!at)throw new Error(`"${label}" is not on screen. Drawn: ${(await this.texts()).join(' | ')}`);
  return at;
 }
 /* touch events in CSS pixels. Built by hand so several fingers work in every browser. */
 touch(type,id,x,y){return this.page.evaluate(([type,id,x,y])=>{
   const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'changedTouches',{value:[{identifier:id,clientX:x,clientY:y}]});
   document.getElementById('c').dispatchEvent(e)},[type,id,x,y])}
 /* tap a button by its label, with a finger or the mouse, then let a few frames pass */
 async tap(label){
  await this.step(40); // screens that arrive mid-fight ignore input for a moment
  const{x,y}=await this.locate(label);
  if(await this.eval('touchMode.on')){await this.touch('touchstart',99,x,y);await this.touch('touchend',99,x,y)}
  else await this.page.mouse.click(x,y);
  await this.step(2);
 }
 /* tap a button that is up mid-fight, without waiting. last: take the last label drawn with that text */
 async tapNow(label,{last}={}){
  const at=await this.page.evaluate(([label,last])=>{const all=window.__texts.filter(t=>t.str===label),t=last?all[all.length-1]:all[0];if(!t)return null;
   const cv=document.getElementById('c'),r=cv.getBoundingClientRect();return{x:r.left+(t.x+t.w/2)*r.width/cv.width,y:r.top+(t.y+t.h/2)*r.height/cv.height}},[label,!!last]);
  if(!at)throw new Error(`"${label}" is not on screen`);
  await this.touch('touchstart',99,at.x,at.y);await this.touch('touchend',99,at.x,at.y);await this.step(2);
 }
 /* straight into a level, skipping the menus. The cell cannot die unless the test says so. */
 async play({cell='neut',diff='hard',organ,room=0,immortal=true}={}){
  await this.eval(`save.diff=${JSON.stringify(diff)};startRun(${JSON.stringify(cell)})`);
  if(organ)await this.eval(`R.order=[${JSON.stringify(organ)},...R.order.filter(k=>k!==${JSON.stringify(organ)})]`);
  await this.eval(`R.room=${room};beginRoom();P.inv=${immortal?1e9:0}`);
  await this.step(2);
 }
 async sustain(){await this.eval(`R.tissue=100;R.inf=0;if(S==='play'){P.hp=P.max;R.res=3}`)}
}

const test=base.test.extend({
 game:async({page},use)=>{
  const game=new Game(page);
  page.on('pageerror',e=>game.errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error')game.errors.push(m.text())});
  await use(game);
  base.expect(game.errors,'errors while playing').toEqual([]);
 },
});
module.exports={test,expect:base.expect,ROOT};
