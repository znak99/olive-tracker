// ========================================
// services/api.ts — GAS API 호출 함수
// ========================================

import { API_BASE_URL } from '../constants';
import type { SummaryData, Transaction, MonthlyTotal, NotificationItem } from '../types';

/**
 * GAS JSON API를 호출하고 응답을 파싱한다
 * @param action - API 액션명
 * @param params - 추가 쿼리 파라미터
 */
async function fetchApi<T>(action: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(API_BASE_URL);
  url.searchParams.set('action', action);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`API 오류: ${response.status}`);
  }

  const data = await response.json();

  // GAS 에러 응답 처리
  if (data && data.error) {
    throw new Error(data.error);
  }

  return data as T;
}

/** summary 시트 조회 */
export async function fetchSummary(): Promise<SummaryData> {
  return fetchApi<SummaryData>('summary');
}

/** 특정 월의 거래 내역 조회 */
export async function fetchTransactions(month: string): Promise<Transaction[]> {
  return fetchApi<Transaction[]>('transactions', { month });
}

/** 전체 월별 합산 조회 */
export async function fetchMonthly(): Promise<MonthlyTotal[]> {
  return fetchApi<MonthlyTotal[]>('monthly');
}

/** 미확인 알림 조회 (lastChecked 이후 신규분) */
export async function fetchNotifications(lastChecked: string): Promise<NotificationItem[]> {
  return fetchApi<NotificationItem[]>('notifications', { lastChecked });
}
