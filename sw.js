/* آموزش گولنگ — Service Worker واقعی (cache-first) */
// build: 1.2.2
const CACHE = 'go-learn-v1.2.2';
const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'lessons.js',
  'js/version.js',
  'manifest.webmanifest',
  'fonts/Vazirmatn-Bold.woff2',
  'fonts/Vazirmatn-Medium.woff2',
  'fonts/Vazirmatn-Regular.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'images/cover-01.jpg',
  'images/cover-02.jpg',
  'images/cover-03.jpg',
  'images/cover-04.jpg',
  'images/cover-05.jpg',
  'images/cover-06.jpg',
  'images/cover-07.jpg',
  'images/cover-08.jpg',
  'images/cover-09.jpg',
  'images/cover-10.jpg',
  'images/cover-11.jpg',
  'images/cover-12.jpg',
  'images/cover-13.jpg',
  'images/cover-14.jpg',
  'images/cover-15.jpg',
  'images/cover-16.jpg',
  'images/cover-17.jpg',
  'images/cover-18.jpg',
  'images/cover-19.jpg',
  'images/cover-20.jpg',
  'images/cover-21.jpg',
  'images/cover-22.jpg',
  'images/cover-23.jpg',
  'images/cover-24.jpg',
  'images/cover-25.jpg',
  'images/cover-26.jpg',
  'images/cover-27.jpg',
  'images/cover-28.jpg',
  'images/cover-29.jpg',
  'images/cover-30.jpg',
  'images/cover-31.jpg',
  'images/cover-32.jpg',
  'images/cover-33.jpg',
  'images/cover-34.jpg',
  'images/cover-35.jpg',
  'images/cover-36.jpg',
  'images/cover-37.jpg',
  'images/cover-38.jpg',
  'images/cover-39.jpg',
  'images/cover-40.jpg',
  'images/cover-41.jpg',
  'images/cover-42.jpg',
  'images/cover-43.jpg',
  'images/cover-44.jpg',
  'images/cover-45.jpg',
  'images/cover-46.jpg',
  'images/cover-47.jpg',
  'images/cover-48.jpg',
  'images/cover-49.jpg',
  'images/cover-50.jpg',
  'images/gopher-official.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // فقط فایل‌های خود اپ
  // version.json همیشه اول از شبکه خوانده می‌شود تا بررسی به‌روزرسانی نسخه کش‌شده را نبیند
  if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json') {
    event.respondWith(
      fetch(event.request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => {
        if (event.request.mode === 'navigate') return caches.match('index.html');
        return new Response('آفلاین', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
