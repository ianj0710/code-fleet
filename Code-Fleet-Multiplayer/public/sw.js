self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const prefix='ij-planner:'+self.registration.scope+':';
  for(const key of await caches.keys()) if(key.startsWith(prefix)) await caches.delete(key);
  await self.clients.claim();
  await self.registration.unregister();
})()));
