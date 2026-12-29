
const prefix='surveypro:'+self.registration.scope+':'
const name=prefix+'e874c2b0c1393221'
// Native launch images are device-specific. Cache only the ones requested.
const files=["LICENSE.txt","THIRD-PARTY-NOTICES.txt","assets/index-D--Zy_tk.js","assets/index-DTkIGFIw.css","assets/inter-cyrillic-ext-wght-normal-msQlbvh4.woff2","assets/inter-cyrillic-wght-normal-2agz58b6.woff2","assets/inter-greek-ext-wght-normal-B3KD7d9_.woff2","assets/inter-greek-wght-normal-Cya7PFu9.woff2","assets/inter-latin-ext-wght-normal-D1UEuuI2.woff2","assets/inter-latin-wght-normal-B-_oQOMI.woff2","assets/inter-vietnamese-wght-normal-DhWuCktV.woff2","icons/app-192.png","icons/app-512.png","icons/apple-180.png","icons/maskable-512.png","index.html","manifest.webmanifest","survey.svg","wordmark.svg"]
const launch=new URL('startup/',self.registration.scope).href
self.addEventListener('install',e=>{
 const requests=files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'}))
 e.waitUntil(caches.open(name).then(cache=>cache.addAll(requests)))
})
// Keep the current app usable until all its windows close. Never reload an open field book.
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
 const hit=await c.match(url,{ignoreVary:true})
 if(hit)return hit
 const response=await fetch(e.request)
 if(response.ok&&e.request.url.startsWith(launch)&&!new URL(e.request.url).search&&response.headers.get('Content-Type')?.startsWith('image/png')){
   await c.put(e.request,response.clone()).catch(()=>{})
 }
 return response
 })())
})
