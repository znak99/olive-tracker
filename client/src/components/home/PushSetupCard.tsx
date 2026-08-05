// ========================================
// components/home/PushSetupCard.tsx — Web Push 구독 안내
// ========================================

import { useState } from 'react';
import type { Translations } from '../../i18n/types';
import { usePush } from '../../hooks/usePush';
import GlassCard from '../common/GlassCard';

interface PushSetupCardProps {
  t: Translations;
}

/** 홈 화면 설치와 알림 구독 상태에 따라 필요한 안내만 표시한다 */
export default function PushSetupCard({ t }: PushSetupCardProps) {
  const { isSubscribed, isSupported, isStandalone, subscribe } = usePush();
  const [isSubscribing, setIsSubscribing] = useState(false);

  if (isSubscribed) return null;

  if (!isStandalone) {
    return (
      <GlassCard style={cardStyle}>
        <p style={messageStyle}>{t.installPrompt}</p>
      </GlassCard>
    );
  }

  if (!isSupported) return null;

  const handleSubscribe = async () => {
    setIsSubscribing(true);
    try {
      await subscribe();
    } catch (error) {
      console.error('푸시 구독 실패:', error);
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <GlassCard style={cardStyle}>
      <p style={messageStyle}>{t.enableNotifications}</p>
      <button type="button" onClick={handleSubscribe} disabled={isSubscribing} style={buttonStyle}>
        {t.enableNotifications}
      </button>
    </GlassCard>
  );
}

const cardStyle: React.CSSProperties = {
  padding: '14px 16px', marginBottom: 12, display: 'flex',
  alignItems: 'center', justifyContent: 'space-between', gap: 12,
};

const messageStyle: React.CSSProperties = {
  color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 1.5,
};

const buttonStyle: React.CSSProperties = {
  flexShrink: 0, padding: '8px 12px', border: '1px solid rgba(16,185,129,0.3)',
  borderRadius: 9, background: 'rgba(16,185,129,0.12)', color: 'rgba(16,185,129,0.9)',
  fontFamily: 'inherit', fontSize: 11, fontWeight: 600, cursor: 'pointer',
};
