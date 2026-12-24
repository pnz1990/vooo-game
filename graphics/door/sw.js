// The whole game is a few megabytes of code. Once it has been opened, every
// island is kept here, and it plays on without a connection. What is called by
// the name of its contents never changes, so it comes from here at once. Pages
// are asked for on the net first, and a new build is there straight away.
const CACHE='vooo-3d-'+'__BUILD__',FILES=__FILES__
const root=new URL('./',self.location).pathname
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(k=>k.startsWith('vooo-3d-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
const kept=(req,options)=>caches.open(CACHE).then(c=>c.match(req,options))
self.addEventListener('fetch',e=>{
   const {request:req}=e,url=new URL(req.url)
   if(req.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(root))return
   const path=url.pathname.slice(root.length)
   if(path.startsWith('isles/'))e.respondWith(kept(req).then(hit=>hit??fetch(req)))
   else if(req.mode==='navigate'&&/^((world|berry|volcano|cherry|banana)\/)?(index\.html)?$/.test(path))
      e.respondWith(fetch(req).catch(()=>kept(req,{ignoreSearch:true}).then(hit=>hit??Response.error())))
})
