// ========================================
// constants/index.ts — 디자인 토큰, 앱 상수
// ========================================

/** 카드 종류별 뱃지 색상 */
export const CARD_COLORS: Record<string, string> = {
  GENERAL: '#9ca3af',
  GOLD: '#f59e0b',
};

/** 카드 종류별 표시 라벨 */
export const CARD_LABELS: Record<string, string> = {
  GENERAL: '一般',
  GOLD: 'GOLD',
};

/** VAPID 공개키 — generate-vapid-keys.js로 생성한 값으로 교체 */
export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

/** 홈 탭에서 표시할 최근 거래 건수 */
export const RECENT_TRANSACTION_COUNT = 5;

/** 월별 추이 차트에 표시할 최근 월수 */
export const MONTHLY_CHART_COUNT = 6;

/** 내역 탭의 월 선택기에 표시할 최근 월수 */
export const MONTH_SELECTOR_COUNT = 6;
