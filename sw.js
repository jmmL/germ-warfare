/* Germ Warfare offline copy. The network is always tried first, so a new version shows up as soon as it is published;
   the saved copy is only used when the network cannot be reached. */
const CACHE='germ-warfare-1';
const FILES=['./','index.html','art.js','bosses.js','germs.js','demo.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',
 'fonts/silkscreen-latin-400-normal.woff2','fonts/silkscreen-latin-700-normal.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res})
  .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./'))))});
