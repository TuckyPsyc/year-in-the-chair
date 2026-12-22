// Newest version first; the saved copy is used only when offline.
const C='chair-1',F=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/version.json'))return;
 if(/\/stt\/.*\.(ort|txt)$/.test(u.pathname))return; // the voice reader keeps its own copies
 if(/\/(voices|stt)\//.test(u.pathname)){e.respondWith(caches.open('voices').then(c=>c.match(u.pathname).then(m=>m||fetch(e.request).then(r=>{if(r.status===200)c.put(u.pathname,r.clone());return r}))));return} // recordings never change, so keep them
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||(e.request.mode==='navigate'?caches.match('./'):Response.error()))));
});
