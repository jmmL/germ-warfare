const {defineConfig,devices}=require('@playwright/test');

// Portrait phone is the main way the game is played, so it runs every test.
// BROWSER=webkit runs the same tests in Safari's engine.
const browserName=process.env.BROWSER||'chromium';
const on=(name,device,extra)=>({name,...extra,use:{...device,browserName,defaultBrowserType:browserName}});
const landscape=devices['iPhone 13 landscape'];

module.exports=defineConfig({
  testDir:'tests',
  fullyParallel:true,
  forbidOnly:!!process.env.CI,
  workers:process.env.CI?2:undefined,
  // WebKit draws the canvas several times more slowly on a test machine
 timeout:browserName==='webkit'?180_000:90_000,
  reporter:process.env.CI?[['github'],['html',{open:'never'}]]:'list',
  projects:[
    on('portrait',devices['iPhone 13']),
    on('small-phone',devices['iPhone SE'],{grep:/@screens/}),
    on('landscape',landscape,{grep:/@screens/}),
    on('desktop',{viewport:{width:1280,height:800}},{grep:/@screens|@desktop/}),
  ],
});
