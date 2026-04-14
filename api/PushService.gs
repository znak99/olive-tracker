// ========================================
// PushService.gs — 알림 관리 서비스
//
// Web Push의 페이로드 암호화(ECDH+AES-GCM)는 GAS에서 네이티브 지원하지 않으므로,
// 대안으로 "알림 큐" 방식을 사용한다:
// 1. GAS가 신규 거래 감지 시 알림 데이터를 PropertiesService에 저장
// 2. PWA가 주기적으로 /api?action=notifications 엔드포인트를 폴링
// 3. 미확인 알림이 있으면 PWA가 로컬 Notification API로 표시
//
// 이 방식은 별도 서버 없이 GAS만으로 동작하며 비용 0원을 유지한다.
// ========================================

/** 알림 큐의 최대 보관 건수 */
var NOTIFICATION_QUEUE_MAX = 50;

/**
 * 신규 거래에 대한 알림을 큐에 추가한다
 * autoSync에서 새 거래 감지 시 호출
 * @param {Array<{ date: string, store: string, amount: number, isDeclined: boolean }>} transactions
 */
function sendPushForNewTransactions(transactions) {
  if (transactions.length === 0) {
    return;
  }

  var queue = loadNotificationQueue();

  for (var i = 0; i < transactions.length; i++) {
    var tx = transactions[i];
    var isDeclined = tx.isDeclined;
    var label = isDeclined ? '⚠ 承認拒否' : '💳 利用';

    queue.push({
      id: new Date().getTime() + '_' + i,
      timestamp: getNowIso(),
      title: 'Olive Tracker',
      body: label + ': ' + tx.store + ' ¥' + Math.abs(tx.amount).toLocaleString(),
      store: tx.store,
      amount: tx.amount,
      isDeclined: isDeclined
    });
  }

  // 큐 크기 제한 — 오래된 것부터 제거
  if (queue.length > NOTIFICATION_QUEUE_MAX) {
    queue = queue.slice(queue.length - NOTIFICATION_QUEUE_MAX);
  }

  saveNotificationQueue(queue);
  writeLog('PUSH_QUEUED', transactions.length + ' notifications queued', 0);
}

/**
 * PWA가 폴링할 미확인 알림 목록을 반환한다
 * lastChecked 이후에 추가된 알림만 반환
 * @param {string} lastChecked - ISO 8601 타임스탬프 (이전 폴링 시각)
 * @returns {Array<Object>}
 */
function getNewNotifications(lastChecked) {
  var queue = loadNotificationQueue();

  if (!lastChecked) {
    return queue;
  }

  var cutoff = new Date(lastChecked);
  var newItems = [];

  for (var i = 0; i < queue.length; i++) {
    var itemTime = new Date(queue[i].timestamp);
    if (itemTime > cutoff) {
      newItems.push(queue[i]);
    }
  }

  return newItems;
}

/**
 * PropertiesService에서 알림 큐를 로드한다
 * @returns {Array<Object>}
 */
function loadNotificationQueue() {
  var props = PropertiesService.getScriptProperties();
  var raw = props.getProperty('notification_queue');

  if (!raw) {
    return [];
  }

  try {
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

/**
 * PropertiesService에 알림 큐를 저장한다
 * @param {Array<Object>} queue
 */
function saveNotificationQueue(queue) {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('notification_queue', JSON.stringify(queue));
}
