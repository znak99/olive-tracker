// ========================================
// hooks/usePush.ts — 푸시 알림 구독 관리
// ========================================

import { useState, useCallback } from 'react';
import { VAPID_PUBLIC_KEY } from '../constants';
import { getAppToken } from '../services/token';

interface PushState {
  isSubscribed: boolean;
  isSupported: boolean;
}

/**
 * Web Push 구독을 관리하는 훅
 */
export function usePush(): PushState & { subscribe: () => Promise<void> } {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const isSupported = 'serviceWorker' in navigator && 'PushManager' in window;

  const subscribe = useCallback(async () => {
    if (!isSupported) return;

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;

      const registration = await navigator.serviceWorker.ready;

      const existing = await registration.pushManager.getSubscription();
      if (existing) {
        setIsSubscribed(true);
        return;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToArrayBuffer(VAPID_PUBLIC_KEY),
      });

      await sendSubscriptionToServer(subscription);
      setIsSubscribed(true);
    } catch (err) {
      console.error('푸시 구독 실패:', err);
    }
  }, [isSupported]);

  return { isSubscribed, isSupported, subscribe };
}

/** 구독 정보를 동일 오리진 게이트웨이에 전송 */
async function sendSubscriptionToServer(subscription: PushSubscription): Promise<void> {
  await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Olive-Token': getAppToken() ?? '',
    },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
    }),
  });
}

/** Base64 URL → ArrayBuffer 변환 (VAPID 키용) */
function urlBase64ToArrayBuffer(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);

  const bytes = Uint8Array.from(rawData, (c) => c.charCodeAt(0));
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);

  return buffer;
}
