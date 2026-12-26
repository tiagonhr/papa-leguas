import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'; import { join, relative } from 'node:path'
const d = 'dist', all = []; const walk = p => readdirSync(p).forEach(f => { const x = join(p, f); statSync(x).isDirectory() ? walk(x) : all.push(relative(d, x).replaceAll('\\', '/')) }); walk(d)
const files = all.filter(f => !/^(sw\.js|\.nojekyll)$|\.map$|cyrillic|vietnamese/.test(f)), h = createHash('sha1'); files.forEach(f => h.update(f).update(readFileSync(join(d, f))))
const big = files.filter(f => f.startsWith('models/')), core = files.filter(f => !big.includes(f)); const v = h.digest('hex').slice(0, 10)
writeFileSync(join(d, 'sw.js'), `const V='pl-${v}',M='pl-modelos-1',CORE=${JSON.stringify(['./', ...core])},BIG=${JSON.stringify(big)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==M).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>caches.open(M)).then(async c=>{for(const u of BIG)if(!await c.match(u))await c.add(u).catch(()=>{})}))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
e.respondWith(caches.match(r,{ignoreSearch:true,ignoreVary:true}).then(m=>m||fetch(r).catch(()=>r.mode==='navigate'?caches.match('./',{ignoreVary:true}):Response.error())))});`)
writeFileSync(join(d, '.nojekyll'), ''); console.log('sw', v, core.length, 'ficheiros,', big.length, 'modelos')
