/**
 * The small script a browser keeps after someone turns notifications on. It shows them, opens the site when one is
 * tapped and, in browsers that allow it, checks now and then whether the drop is open while the tab is closed.
 */
const SCRIPT = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((tabs) => {
    const tab = tabs[0];
    return tab ? tab.navigate('/').catch(() => null).then(() => tab.focus()) : self.clients.openWindow('/');
  }));
});
self.addEventListener('periodicsync', (e) => {
  if (e.tag !== 'stunna-drop') return;
  e.waitUntil(fetch('/status').then((r) => r.json()).then(async ({open}) => {
    const box = await caches.open('stunna-line');
    if (!open) return box.put('/waiting', new Response('1'));
    if (!(await box.match('/waiting'))) return null;
    await box.delete('/waiting');
    return self.registration.showNotification('Starfault is open', {body: 'The line is moving. Get in before it sells out.', tag: 'stunna-open', icon: '/img/notify.png', badge: '/img/notify.png'});
  }).catch(() => null));
});
`;

export const loader = () =>
  new Response(SCRIPT, {headers: {'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache'}});
