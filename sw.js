// Guarda a app para funcionar sem internet
const V='gp-v2';
const CORE=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
// ao ativar: apagar tudo o que versões anteriores (incluindo a app antiga) guardaram e recarregar as janelas abertas
self.addEventListener('activate',e=>{e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())
  .then(()=>self.clients.matchAll({type:'window'}))
  .then(cs=>Promise.all(cs.map(c=>c.navigate(c.url).catch(()=>{}))))
)});
self.addEventListener('message',e=>{
  // descarregar todas as imagens para jogar sem internet
  if(e.data&&e.data.type==='precache')caches.open(V).then(c=>Promise.all(e.data.urls.map(u=>c.match(u).then(r=>r||c.add(u).catch(()=>{})))));
});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const url=new URL(r.url);
  // página: rede primeiro (para receber atualizações), cache se não houver rede
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html')));return}
  // resto (imagens, ícones, letras): cache primeiro
  if(url.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
  }
});
