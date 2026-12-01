/* DOMUS v1.0.6 — кэш оболочки; запросы к облачному шлюзу НИКОГДА не кэшируются.
   Новая версия сама докачивает свежие файлы в фоне и ждёт: страница показывает плашку «Доступно обновление». */
const CACHE = 'domus-v1.0.6';
const SHELL = ['./', './index.html', './style.css', './app.js', './admin.js', './ctor.js', './staff.js', './changelog.json', './config.json', './manifest.json', './favicon.ico', './apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/icon-maskable-512.png', './assets/logo_domus_green.png', './assets/logo_domus_light.png', './assets/logo_domus_dark.png', './assets/logo_domus_green_wide.png', './assets/logo_domus_light_wide.png', './assets/logo_domus_dark_wide.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok ? c.put(u, r) : null).catch(() => null)))));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('domus-') || k.startsWith('shar-') || k.startsWith('domus-')) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(x => x || caches.match('./index.html'))));
});

/* Приём push-сообщений (для будущего внешнего ретранслятора Web Push) — показываем баннер с иконкой DOMUS */
self.addEventListener('push', e => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {} e.waitUntil(self.registration.showNotification(d.title || 'DOMUS', { body: d.body || 'Новое событие по заказу', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'domus-job' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./'))); });
