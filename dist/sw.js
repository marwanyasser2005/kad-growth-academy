const CACHE="kad-elevate-294c30f5b3ff";
const SHELL=["./","./manifest.webmanifest","./assets/kad-logo.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("kad-elevate-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=="GET"||url.origin!==self.location.origin||url.pathname.includes("/api/"))return;
 const save=response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request.mode==="navigate"?"./":event.request,copy)));}return response;};
 // Pages come from the network first, so people get new releases. The saved copy is for offline use.
 if(event.request.mode==="navigate"){event.respondWith(fetch(event.request).then(save).catch(()=>caches.match("./")));return;}
 event.respondWith(caches.match(event.request).then(saved=>saved||fetch(event.request).then(save)));
});
