// ========================================
// hooks/useNotifications.ts — 알림 폴링 및 표시
// ========================================

import { useEffect, useRef } from 'react';
import { fetchNotifications } from '../services/api';
import type { NotificationItem } from '../types';

/** 폴링 간격 (밀리초) */
const POLL_INTERVAL_MS = 60 * 1000;

/**
 * 알림 폴링 훅.
 * 60초 간격으로 GAS를 폴링하고, 신규 알림을 브라우저 Notification으로 표시
 */
export function useNotifications(): void {
  const lastCheckedRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    if (!('Notification' in window)) return;

    const poll = async () => {
      try {
        if (Notification.permission !== 'granted') return;

        const items = await fetchNotifications(lastCheckedRef.current);

        if (items.length > 0) {
          showNotifications(items);
          // 마지막 알림의 타임스탬프로 업데이트
          const lastItem = items[items.length - 1];
          if (lastItem) {
            lastCheckedRef.current = lastItem.timestamp;
          }
        }
      } catch {
        // 폴링 실패 시 무시 (다음 주기에 재시도)
      }
    };

    const initialTimer = setTimeout(poll, 10 * 1000);
    const interval = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);
}

/** 알림 항목을 브라우저 Notification으로 표시 */
function showNotifications(items: NotificationItem[]): void {
  for (const item of items) {
    new Notification(item.title, {
      body: item.body,
      icon: '/icon-192.png',
      tag: item.id,
    });
  }
}
