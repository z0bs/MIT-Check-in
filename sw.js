self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function(e){
  var d = {};
  try{ d = e.data ? e.data.json() : {}; }catch(err){ d = { body: e.data && e.data.text ? e.data.text() : '' }; }
  var title = d.title || 'MIT StudySpace';
  var opts = {
    body: d.body || '',
    icon: d.icon || 'icon-192.png',
    badge: d.badge || 'icon-192.png',
    data: d.url || 'studyspace.html',
    vibrate: [300, 150, 300],
    requireInteraction: false
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var target = (e.notification.data && typeof e.notification.data === 'string')
    ? e.notification.data
    : 'studyspace.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
      for(var i = 0; i < list.length; i++){
        if(list[i].url && 'focus' in list[i]) return list[i].focus();
      }
      if(self.clients.openWindow) return self.clients.openWindow(target);
    })
  );
});
