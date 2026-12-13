/* Attendance & Payroll — service worker
   BUILD is rewritten on every deploy by tools/deploy.mjs, so the browser always
   sees a byte-different sw.js and installs the new version immediately. */
var BUILD = '20261213T193000';
var CACHE = 'hudur-' + BUILD;
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE)
      .then(function(c){ return Promise.all(ASSETS.map(function(u){ return c.add(u).catch(function(){}); })); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function isBypass(url){
  try{
    var u = new URL(url);
    // Firebase / Google endpoints: never cached by the app shell
    if(/(^|\.)googleapis\.com$/.test(u.hostname) || /(^|\.)firebaseio\.com$/.test(u.hostname)) return true;
    // the worker itself and version probes must always hit the network
    if(/\/sw\.js$/.test(u.pathname)) return true;
    if(u.search.indexOf('t=') >= 0) return true;
  }catch(e){}
  return false;
}

self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  if(isBypass(e.request.url)) return;

  var isPage = e.request.mode === 'navigate' || (e.request.headers.get('accept') || '').indexOf('text/html') >= 0;

  if(isPage){
    // network first: a new deploy lands on the next open, cache is only the offline fallback
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put('./index.html', copy); }).catch(function(){});
        return res;
      }).catch(function(){
        return caches.match(e.request).then(function(hit){ return hit || caches.match('./index.html'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function(hit){
      if(hit) return hit;
      return fetch(e.request).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); }).catch(function(){});
        return res;
      }).catch(function(){ return caches.match('./index.html'); });
    })
  );
});

self.addEventListener('message', function(e){
  if(e.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for(var i = 0; i < list.length; i++){ if('focus' in list[i]) return list[i].focus(); }
    if(clients.openWindow) return clients.openWindow('./index.html');
  }));
});
