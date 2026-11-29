// Service worker for the site: the landing page at / and the web app at /app
// with its routes (/event-invite/x, /payments/<id>, ...). Registered by the
// landing (web/landing/landing.js) and by
// src/shared/components/AppServiceWorker.web.tsx in production builds only.
//
// scripts/stamp-sw.js sets BUILD_ID and PRECACHE in the export:
// the id is a hash of the exported files, so every deployment that changes
// anything changes this file too. That is how the browser notices an update.
// The new worker installs, precaches its build, and waits until the page asks
// it to take over (SKIP_WAITING), so a running tab never mixes two builds.
//
// Each build has its own cache, "swipee-<BUILD_ID>". Activating deletes the
// caches of earlier builds.

const BUILD_ID = 'dev';
const PRECACHE = [];

const CACHE = `swipee-${BUILD_ID}`;
const LANDING = '/';
const APP_SHELL = '/app';
const OFFLINE = '/offline.html';

// Bundles and assets have content hashes in their names: a URL never changes
// what it serves, so the cached copy is always right.
const IMMUTABLE = ['/_expo/static/', '/assets/'];
// Static pages next to the app; offline they get offline.html, not the app.
const STATIC_PAGES = ['/help', '/terms', '/privacy', '/offline.html'];

const isStaticPage = (pathname) => STATIC_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
// Every other page is the web app's: /app and its link routes.
const isAppPage = (pathname) => pathname !== LANDING && !isStaticPage(pathname);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('swipee-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // The API is on another origin and is never cached; nor are the app-link files.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/.well-known/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request, url));
  } else if (IMMUTABLE.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(cacheFirst(request));
  }
  // Everything else (the manifest, icons, sw.js) goes to the network as usual.
});

// Network first, so a reload always gets the latest page. Offline, the
// landing gets this build's landing, an app route this build's app shell,
// and a static page offline.html.
async function navigate(request, url) {
  try {
    return await fetch(request);
  } catch (err) {
    const cache = await caches.open(CACHE);
    const page = url.pathname === LANDING ? LANDING : isAppPage(url.pathname) ? APP_SHELL : OFFLINE;
    const cached = (await cache.match(page)) || (await cache.match(OFFLINE));
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

// Web push. The app gets its FCM token with this worker's registration
// (src/services/notifications/webPush.ts), so Firebase pushes arrive here as
// plain push events: { notification?: { title, body }, data?: {...} }.
// Nothing about push is cached.

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = (event.data && event.data.json()) || {};
  } catch {
    // Not JSON: still show something, browsers require a notification per push.
  }
  const data = payload.data || {};
  const tag = data.conversation_id || data.event_id || data.notification_type;
  const notification = payload.notification || {};
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(notification.title || 'Swipee', {
        body: notification.body || '',
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        data,
        ...(tag ? { tag, renotify: true } : {}),
      }),
      // The open app updates its badges and lists (NotificationHandler.web.tsx).
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((windows) => windows.forEach((client) => client.postMessage({ type: 'push', data }))),
    ])
  );
});

// A tapped notification opens its screen: in the open app if there is one
// (a window on an app page, not the landing or a static page), otherwise in
// a new window that reads the "notification" query parameter.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const client = windows.find((w) => {
        const url = new URL(w.url);
        return url.origin === self.location.origin && isAppPage(url.pathname);
      });
      if (client) {
        client.postMessage({ type: 'notification-click', data });
        return client.focus();
      }
      return self.clients.openWindow(`/app?notification=${encodeURIComponent(JSON.stringify(data))}`);
    })
  );
});
