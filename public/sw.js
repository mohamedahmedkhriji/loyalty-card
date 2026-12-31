// Runs in the background on the phone: shows the notification, then opens the card when it is touched.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch { /* shown with the default text */ }
  e.waitUntil(self.registration.showNotification(m.title || 'Carte de fidélité', { body: m.body || 'Ouvrez votre carte.', icon: m.icon, badge: '/public/icons/badge.png', tag: m.tag, lang: 'fr', data: { url: m.url || '/c' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/c', self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(w => new URL(w.url).pathname === '/c');
    if (open) { try { await open.navigate(url.href); return await open.focus(); } catch { /* open a new one */ } }
    return self.clients.openWindow(url.href);
  })());
});
