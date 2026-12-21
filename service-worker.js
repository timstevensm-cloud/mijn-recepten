const cacheName = "mijn-recepten-v6";
const appShell = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./basisproducten.json",
  "./basisrecepten.json",
  "./extra-producten.json",
  "./extra-recepten.json",
  "./manifest.json",
  "./icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(cacheName)
      .then((cache) => cache.addAll(appShell))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((name) => name.startsWith("mijn-recepten-") && name !== cacheName)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(request).then((networkResponse) => {
      if (!networkResponse.ok || networkResponse.type !== "basic") {
        return networkResponse;
      }
      return caches.open(cacheName)
        .then((cache) => cache.put(request, networkResponse.clone()))
        .then(() => networkResponse);
    }).catch((error) => caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      if (request.mode === "navigate") {
        return caches.match(new URL("./index.html", self.registration.scope).href)
          .then((fallback) => fallback || Promise.reject(error));
      }
      throw error;
    }))
  );
});
