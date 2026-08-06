// Minimal service worker: exists only to satisfy installability requirements.
// It caches nothing and never rewrites responses, so it can't serve stale HTML.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  // Pass-through handler (required by Chrome for install eligibility).
  event.respondWith(fetch(event.request));
});
