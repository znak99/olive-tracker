// ========================================
// public/sw-push.js — 푸시 알림 수신 Service Worker
// vite-plugin-pwa의 기본 SW와 별도로 push 이벤트를 처리
// ========================================

// 푸시 이벤트 수신 시 알림 표시
self.addEventListener('push', function(event) {
  if (!event.data) return;

  var data;
  try {
    data = event.data.json();
  } catch (e) {
    // JSON 파싱 실패 시 텍스트로 표시
    data = { title: 'Olive Tracker', body: event.data.text() };
  }

  var title = data.title || 'Olive Tracker';
  var options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    // 알림 클릭 시 앱으로 이동하기 위한 데이터
    data: { url: data.url || '/' },
    // 진동 패턴 (모바일)
    vibrate: [100, 50, 100],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// 알림 클릭 시 앱으로 포커스 이동
self.addEventListener('notificationclick', function(event) {
  event.notification.close();

  var targetUrl = event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(function(clientList) {
        // 이미 열려있는 탭이 있으면 포커스
        for (var i = 0; i < clientList.length; i++) {
          if (clientList[i].url.includes(self.location.origin) && 'focus' in clientList[i]) {
            return clientList[i].focus();
          }
        }
        // 없으면 새 탭 열기
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      })
  );
});
