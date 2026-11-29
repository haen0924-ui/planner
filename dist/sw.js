const CACHE='harugyeol-shell-20261129-3';
const ASSETS=['./','./index.html','./app.css','./app.js','./core.js','./store.js','./cloud.js','./migrate.js','./cloud-config.js','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable.png','./assets/share.png'];
const names=new Set(ASSETS.map(path=>new URL(path,self.location).pathname));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('harugyeol-shell-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url);
  if(event.request.method!=='GET'||u.origin!==self.location.origin) return;
  if(event.request.mode==='navigate'){
    // OAuth callbacks must reach the host when online. The offline copy is the app shell.
    event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));
    return;
  }
  if(names.has(u.pathname)) event.respondWith(caches.match(event.request,{ignoreSearch:true}).then(response=>response||fetch(event.request)));
});
