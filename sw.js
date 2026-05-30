// Scramjet Service Worker
// This imports the Scramjet SW bundle which handles all proxied requests.

importScripts("/scram/scramjet.sw.js");

const scramjet = new ScramjetServiceWorker();

self.addEventListener("fetch", (event) => {
  if (scramjet.route(event)) {
    event.respondWith(scramjet.fetch(event));
  }
});
