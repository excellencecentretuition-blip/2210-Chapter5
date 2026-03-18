/**
 * 2210 Ch5 Internet CBT - Service Worker
 * Designed by Adeel Kapasi
 */
'use strict';

const CACHE_NAME = '2210-ch5-internet-v1';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];

const isCacheableRequest = (request) => {
  if (request.method !== 'GET') return false;
  if (request.url.startsWith('chrome-extension:') || request.url.includes('extension')) return false;
  if (request.url.startsWith('moz-extension:')) return false;
  if (!/^https?:\/\//i.test(request.url)) return false;
  return true;
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
      .then(() => self.skipWaiting())
      .catch((err) => { console.error('[SW] Install failed:', err); throw err; })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .catch((err) => { console.error('[SW] Activate failed:', err); throw err; })
  );
});

self.addEventListener('fetch', (event) => {
  if (!isCacheableRequest(event.request)) return;
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchAndCache = () =>
        fetch(event.request)
          .then((fetchResponse) => {
            if (!fetchResponse || fetchResponse.status !== 200 || fetchResponse.type === 'opaque') return fetchResponse;
            const responseToCache = fetchResponse.clone();
            caches.open(CACHE_NAME).then((cache) => { try { cache.put(event.request, responseToCache); } catch (_) {} });
            return fetchResponse;
          })
          .catch(() => cachedResponse || caches.match('./index.html'));
      return cachedResponse || fetchAndCache();
    })
  );
});
