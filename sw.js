// 서비스워커: 화면 파일은 네트워크 먼저(새 버전), 안 되면 저장본. 평면도·글꼴·지도 라이브러리는 버전이 바뀌어도 남는 'cy-static' 에
const CACHE='cy-v45', STATIC='cy-static-1';
const SHELL=['./','index.html','manifest.json','icons/icon.svg','icons/icon-192.png','assets/fonts/pretendard/pretendardvariable-dynamic-subset.css','data/notices.json','data/wait.json'];
const isStatic=u=>/\/assets\/(plans|fonts|c)\//.test(u.pathname)||/unpkg\.com$/.test(u.hostname);
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==STATIC).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const u=new URL(e.request.url);
  if(/basemaps\.cartocdn\.com|tile\.openstreetmap/.test(u.hostname)) return;   // 지도 조각은 OSM 정책상 저장하지 않음
  if(isStatic(u)){ e.respondWith(caches.open(STATIC).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r})))); return; }
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c))}return r}).catch(()=>caches.match(e.request)));
});
// 앱이 보낸 주소 목록을 미리 받아 둔다 (오프라인 저장). 끝나면 몇 개 받았는지 알려줌
self.addEventListener('message',e=>{
  if(e.data?.type!=='warm') return;
  const urls=e.data.urls||[];
  e.waitUntil(caches.open(STATIC).then(async c=>{let n=0;for(const u of urls){try{if(!(await c.match(u))){const r=await fetch(u);if(r.ok||r.type==='opaque'){await c.put(u,r);}}n++;}catch{}}e.source?.postMessage({type:'warmed',n,total:urls.length});}));
});
// 폰 알림을 누르면 앱을 열고 알림 창을 띄운다
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(ws=>{const w=ws[0];if(w){w.focus();w.navigate?.('./#alerts');}else self.clients.openWindow('./#alerts');}))});
