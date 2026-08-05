// ========================================
// hooks/usePush.ts — 푸시 알림 구독 관리
// ========================================

import { useState, useEffect, useCallback } from 'react';
import { VAPID_PUBLIC_KEY } from '../constants';
import { getAppToken } from '../services/token';

interface PushState {
  permission: NotificationPermission;
  isSubscribed: boolean;
  isSupported: boolean;
  isStandalone: boolean;
}

/**
 * Web Push 구독을 관리하는 훅
 */
export function usePush(): PushState & { subscribe: () => Promise<void> } {
  const [permission, setPermission] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'default'
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const isSupported = 'serviceWorker' in navigator && 'PushManager' in window;

  useEffect(() => {
    if (!isSupported) return;

    let active = true;
    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (active) setIsSubscribed(subscription !== null);
      })
      .catch(() => { /* 초기 상태 확인 실패는 구독 버튼에서 재시도한다 */ });

    return () => { active = false; };
  }, [isSupported]);

  // 반드시 사용자 클릭 핸들러에서 호출한다.
  const subscribe = useCallback(async () => {
    if (!isSupported) return;

    const nextPermission = await Notification.requestPermission();
    setPermission(nextPermission);
    if (nextPermission !== 'granted') return;

    await navigator.storage?.persist?.();

    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing ?? await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });

    await postSubscription(subscription);
    setIsSubscribed(true);
  }, [isSupported]);

  return { permission, isSubscribed, isSupported, isStandalone, subscribe };
}

/** 구독 정보를 동일 오리진 게이트웨이에 전송 */
async function postSubscription(subscription: PushSubscription): Promise<void> {
  const response = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Olive-Token': getAppToken() ?? '',
    },
    body: JSON.stringify(subscription.toJSON()),
  });

  if (!response.ok) {
    throw new Error(`Push subscription failed: ${response.status}`);
  }
}

/** Base64 URL → Uint8Array 변환 (VAPID 키용) */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from(rawData, (character) => character.charCodeAt(0));
}
