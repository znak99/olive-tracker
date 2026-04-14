// ========================================
// hooks/useLang.ts — 언어 상태 관리
// ========================================

import { useState, useCallback } from 'react';
import type { Lang } from '../types';
import type { Translations } from '../i18n/types';
import ko from '../i18n/ko';
import ja from '../i18n/ja';

const translations: Record<Lang, Translations> = { ko, ja };

/** 언어 토글 훅. 현재 번역 객체와 토글 함수를 반환 */
export function useLang() {
  const [lang, setLang] = useState<Lang>('ko');

  const t: Translations = translations[lang];

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'ko' ? 'ja' : 'ko'));
  }, []);

  return { lang, t, toggleLang };
}
