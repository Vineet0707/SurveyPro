import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => (f.parentPath + '/' + f.name).replaceAll('\\', '/').replace(/^dist\//, ''))
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
const version = hash.update(readFileSync('offline.mjs')).digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  `
const prefix='surveypro:'+self.registration.scope+':'
const name=prefix+'${version}'
const files=${JSON.stringify(files)}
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
`,
)
