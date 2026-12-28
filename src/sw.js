// Offline support. The app page is network-first so updates show at once; everything else is cache-first.
const C='planner-v__APP_VERSION__';
const SHELL=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-512-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// The page from the network, or the saved copy when the network fails, answers with an error page, or takes over WAIT ms.
// Only a good page is ever saved, and only once all of it has arrived.
const WAIT=4000;
async function openPage(e){
 const net=fetch(e.request,{cache:'no-store'}).then(async res=>{if(res.ok)try{await(await caches.open(C)).put('index.html',res.clone())}catch(x){}return res});
 e.waitUntil(net.catch(()=>{})); // a page that arrives late is still saved for next time
 const saved=await caches.match('index.html');if(!saved)return net;
 const late=new Promise(ok=>setTimeout(ok,WAIT));
 const res=await Promise.race([net.catch(()=>null),late]);
 return res&&res.ok?res:saved}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const own=u.origin===location.origin,lib=/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.host);if(!own&&!lib)return;
 const page=r.mode==='navigate'||(own&&/\/(index\.html)?$/.test(u.pathname));
 if(page){e.respondWith(openPage(e));return}
 e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(r,{ignoreSearch:own});if(hit)return hit;const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}))});
// Alerts sent by your Supabase orbit-push function while the app is closed
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
 e.waitUntil(self.registration.showNotification(d.title||'Orbit',{body:d.body||'',tag:d.tag||undefined,icon:'icon-192.png',badge:'icon-192.png',data:{url:'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>cs[0]?cs[0].focus():self.clients.openWindow('./')))});
