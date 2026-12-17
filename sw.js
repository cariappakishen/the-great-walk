/* The Great Walk: opens instantly from the copy on the phone, and quietly fetches the newest version.
   Requests with ?fresh go straight to the network, so the app can check for a new version and switch to it. */
var CACHE = 'gw-shell-v4';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];
function keyOf(url) { var p = url.pathname; if (p.slice(-1) === '/') p += 'index.html'; return url.origin + p; }
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  var key = keyOf(url);
  if (url.searchParams.has('fresh')) {
    e.respondWith(fetch(url.origin + url.pathname, { cache: 'no-store' }).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
      return r;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var fresh = fetch(url.origin + url.pathname, { cache: 'no-cache' }).then(function (r) { if (r && r.ok) c.put(key, r.clone()); return r; }).catch(function () { return hit; });
      return hit || fresh;
    });
  }));
});
