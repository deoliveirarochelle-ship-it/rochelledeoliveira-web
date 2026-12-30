// Command Centre service worker: shows push notifications and opens the app
// when one is tapped. No offline caching, so the app is always the live version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Command Centre', {
    body: d.body || '', tag: d.tag, icon: '/app/icon-192.png', badge: '/app/icon-192.png',
    data: { url: d.url || '/app/' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/app/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.includes('/app/')) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
