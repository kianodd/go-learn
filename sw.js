/* آموزش گولنگ — Service Worker واقعی (cache-first) */
// build: 1.5.1
const CACHE = 'go-learn-v1.5.1';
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
  'images/cover-100.jpg',
  'images/cover-101.jpg',
  'images/cover-102.jpg',
  'images/cover-103.jpg',
  'images/cover-104.jpg',
  'images/cover-105.jpg',
  'images/cover-106.jpg',
  'images/cover-107.jpg',
  'images/cover-108.jpg',
  'images/cover-109.jpg',
  'images/cover-11.jpg',
  'images/cover-110.jpg',
  'images/cover-111.jpg',
  'images/cover-112.jpg',
  'images/cover-113.jpg',
  'images/cover-114.jpg',
  'images/cover-115.jpg',
  'images/cover-116.jpg',
  'images/cover-117.jpg',
  'images/cover-118.jpg',
  'images/cover-119.jpg',
  'images/cover-12.jpg',
  'images/cover-120.jpg',
  'images/cover-121.jpg',
  'images/cover-122.jpg',
  'images/cover-123.jpg',
  'images/cover-124.jpg',
  'images/cover-125.jpg',
  'images/cover-126.jpg',
  'images/cover-127.jpg',
  'images/cover-128.jpg',
  'images/cover-129.jpg',
  'images/cover-13.jpg',
  'images/cover-130.jpg',
  'images/cover-131.jpg',
  'images/cover-132.jpg',
  'images/cover-133.jpg',
  'images/cover-134.jpg',
  'images/cover-135.jpg',
  'images/cover-136.jpg',
  'images/cover-137.jpg',
  'images/cover-138.jpg',
  'images/cover-139.jpg',
  'images/cover-14.jpg',
  'images/cover-140.jpg',
  'images/cover-141.jpg',
  'images/cover-142.jpg',
  'images/cover-143.jpg',
  'images/cover-144.jpg',
  'images/cover-145.jpg',
  'images/cover-146.jpg',
  'images/cover-147.jpg',
  'images/cover-148.jpg',
  'images/cover-149.jpg',
  'images/cover-15.jpg',
  'images/cover-150.jpg',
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
  'images/cover-51.jpg',
  'images/cover-52.jpg',
  'images/cover-53.jpg',
  'images/cover-54.jpg',
  'images/cover-55.jpg',
  'images/cover-56.jpg',
  'images/cover-57.jpg',
  'images/cover-58.jpg',
  'images/cover-59.jpg',
  'images/cover-60.jpg',
  'images/cover-61.jpg',
  'images/cover-62.jpg',
  'images/cover-63.jpg',
  'images/cover-64.jpg',
  'images/cover-65.jpg',
  'images/cover-66.jpg',
  'images/cover-67.jpg',
  'images/cover-68.jpg',
  'images/cover-69.jpg',
  'images/cover-70.jpg',
  'images/cover-71.jpg',
  'images/cover-72.jpg',
  'images/cover-73.jpg',
  'images/cover-74.jpg',
  'images/cover-75.jpg',
  'images/cover-76.jpg',
  'images/cover-77.jpg',
  'images/cover-78.jpg',
  'images/cover-79.jpg',
  'images/cover-80.jpg',
  'images/cover-81.jpg',
  'images/cover-82.jpg',
  'images/cover-83.jpg',
  'images/cover-84.jpg',
  'images/cover-85.jpg',
  'images/cover-86.jpg',
  'images/cover-87.jpg',
  'images/cover-88.jpg',
  'images/cover-89.jpg',
  'images/cover-90.jpg',
  'images/cover-91.jpg',
  'images/cover-92.jpg',
  'images/cover-93.jpg',
  'images/cover-94.jpg',
  'images/cover-95.jpg',
  'images/cover-96.jpg',
  'images/cover-97.jpg',
  'images/cover-98.jpg',
  'images/cover-99.jpg',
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
