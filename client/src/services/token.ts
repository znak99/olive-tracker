// ========================================
// services/token.ts — 앱 접속 토큰 저장
// ========================================

const STORAGE_KEY = 'olive.appToken';

export function getAppToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAppToken(token: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, token.trim());
  } catch { /* 저장 실패는 무시 */ }
}

export function clearAppToken(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* noop */ }
}

/** ?token=... 로 열었을 때 토큰을 흡수하고 URL 에서 제거한다 */
export function absorbTokenFromUrl(): void {
  const url = new URL(window.location.href);
  const token = url.searchParams.get('token');
  if (!token) return;
  setAppToken(token);
  url.searchParams.delete('token');
  window.history.replaceState({}, '', url.toString());
}
