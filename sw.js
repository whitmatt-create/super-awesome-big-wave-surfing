/* Keeps a copy of the game, so it can be played without a connection after the first visit. When there is a connection the newest version is always used.
   If a file is added, list it here and raise the number in NAME. */
const NAME='super-awesome-surf-1';
const FILES=['./','css/style.css','manifest.webmanifest','icon-192.png','icon-512.png',...['500','700'].map(n=>`fonts/barlow-${n}.woff2`),...['600','800'].map(n=>`fonts/barlow-condensed-${n}.woff2`),...['audio','game','input','levels','main','math','ragdoll','render','rescue','ride','shaders','shapes','spots','spray','surfers','wave'].map(n=>`js/${n}.js`)];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('super-awesome-surf-')&&n!=NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!='GET'||u.origin!=location.origin)return;const key=q.mode=='navigate'?'./':q,saved=()=>caches.open(NAME).then(c=>c.match(key,{ignoreVary:true}));
 /* the page and its scripts have to be from the same version, so they all come from the network first */
 const net=fetch(q,/\.(js|css)$/.test(u.pathname)?{cache:'no-cache'}:undefined).then(r=>{if(r.ok){const k=r.clone();return caches.open(NAME).then(c=>c.put(key,k)).then(()=>r)}return r});e.waitUntil(net.catch(()=>{}));e.respondWith(net.catch(()=>saved().then(c=>c||Response.error())))});
