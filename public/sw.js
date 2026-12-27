// Offline copy of the public application. Nothing under /api/ is ever stored, because it can hold personal data.
const CACHE="__CACHE__",FILES=[/*__FILES__*/];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("kad-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url),scope=new URL(self.registration.scope);
  if(event.request.method!=="GET"||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||url.pathname.slice(scope.pathname.length).startsWith("api/"))return;
  const store=(request,response)=>{if(response.ok&&response.type==="basic"){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));}return response;};
  // The page itself comes from the network first, so a new release arrives at once. The copy is for offline use.
  if(event.request.mode==="navigate"){event.respondWith(fetch(event.request).then(response=>store("./",response)).catch(()=>caches.match("./")));return;}
  event.respondWith(caches.match(event.request).then(saved=>saved||fetch(event.request).then(response=>store(event.request,response))));
});
