// ========================================
// types/index.ts — 모든 타입 정의
// ========================================

/** GAS summary API 응답 */
export interface SummaryData {
  current_month: string;
  total_amount: number;
  transaction_count: number;
  last_updated: string;
  last_txn_date: string;
  last_txn_store: string;
  last_txn_amount: number;
  daily_average: number;
  projected_month_total: number;
  days_remaining: number;
}

/** GAS transactions API 응답의 각 항목 */
export interface Transaction {
  id: string;
  date: string;
  store: string;
  amount: number;
  cardType: 'GENERAL' | 'GOLD';
  mailId: string;
  parseStatus: 'OK' | 'PARTIAL';
  isDeclined: boolean;
}

/** GAS monthly API 응답의 각 항목 */
export interface MonthlyTotal {
  month: string;
  totalAmount: number;
}

/** GAS notifications API 응답의 각 항목 */
export interface NotificationItem {
  id: string;
  timestamp: string;
  title: string;
  body: string;
  store: string;
  amount: number;
  isDeclined: boolean;
}

/** 탭 식별자 */
export type TabId = 'home' | 'list' | 'chart';

/** 지원 언어 */
export type Lang = 'ko' | 'ja';

/** API 호출 상태 */
export interface ApiState<T> {
  data: T | null;
  isLoading: boolean;
  hasError: boolean;
  errorMessage: string;
}
