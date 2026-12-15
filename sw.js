/* فين إمتى كام — التطبيق اتنقل على https://attendance-payroll.web.app
   الـ worker ده بيمسح أي كاش قديم ويلغي نفسه، عشان الأيقونات القديمة تفتح على اللينك الجديد */
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys()
      .then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); })
      .then(function(){ return self.clients.claim(); })
      .then(function(){ try { return self.registration.unregister(); } catch(err){ return null; } })
      .catch(function(){})
  );
});
