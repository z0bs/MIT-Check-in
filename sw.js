self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {};
  const title = d.title || 'MIT StudySpace';
  e.waitUntil(self.registration.showNotification(title, {body: d.body || '', icon: 'icon-192.png', data: d.url || 'studyspace.html', vibrate: [300, 150, 300]}));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow(e.notification.data)); });
