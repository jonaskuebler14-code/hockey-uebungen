// Erst Netz, sonst die gemerkte Fassung. So läuft die App auch ohne Empfang.
const C='uebungen-1',A=['./','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(A)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!='GET'||!q.url.startsWith('http')||/firestore\.googleapis|identitytoolkit|securetoken|generativelanguage|version\.json|\?v=/.test(q.url))return;
 const own=new URL(q.url).origin==location.origin,hit=()=>caches.match(q,{ignoreSearch:own}).then(x=>x||(q.mode=='navigate'?caches.match('./'):undefined));
 const net=()=>(q.mode=='navigate'?fetch(q.url,{cache:'no-cache'}):fetch(q)).then(r=>{if(r.ok||r.type=='opaque'){const k=r.clone();caches.open(C).then(c=>c.put(q,k))}return r});
 e.respondWith(own?net().catch(async x=>await hit()||Promise.reject(x)):hit().then(x=>x||net()))});
