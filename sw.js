
const prefix='surveypro:'+self.registration.scope+':'
const name=prefix+'cc6060ed25a3f843'
const files=["LICENSE.txt","THIRD-PARTY-NOTICES.txt","assets/index-BquE4rzr.js","assets/index-CVfaMUf0.css","assets/inter-cyrillic-ext-wght-normal-msQlbvh4.woff2","assets/inter-cyrillic-wght-normal-2agz58b6.woff2","assets/inter-greek-ext-wght-normal-B3KD7d9_.woff2","assets/inter-greek-wght-normal-Cya7PFu9.woff2","assets/inter-latin-ext-wght-normal-D1UEuuI2.woff2","assets/inter-latin-wght-normal-B-_oQOMI.woff2","assets/inter-vietnamese-wght-normal-DhWuCktV.woff2","index.html","manifest.webmanifest","survey.svg"]
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(name)
 const path=new URL(e.request.url).pathname
 const home=new URL(self.registration.scope).pathname
 const url=e.request.mode==='navigate'&&path===home?'index.html':e.request
 return (await c.match(url,{ignoreVary:true}))||fetch(e.request)
 })())
})
