// ========================================
// components/common/GlassCard.tsx — 글래스 카드 컨테이너
// ========================================

import type { ReactNode, CSSProperties } from 'react';

interface GlassCardProps {
  children: ReactNode;
  /** true이면 에메랄드 글로우 오버레이 추가 */
  glow?: boolean;
  style?: CSSProperties;
  className?: string;
}

/** 글래스모피즘 효과가 적용된 카드 컨테이너 */
export default function GlassCard({ children, glow = false, style, className }: GlassCardProps) {
  return (
    <div className={className} style={{ ...baseStyle, ...style }}>
      {/* 에메랄드 글로우 오버레이 */}
      {glow && <div style={glowStyle} />}
      {/* 상단 하이라이트 선 */}
      <div style={highlightStyle} />
      <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
    </div>
  );
}

const baseStyle: CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(24px)',
  WebkitBackdropFilter: 'blur(24px)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 18,
  position: 'relative',
  overflow: 'hidden',
};

const glowStyle: CSSProperties = {
  position: 'absolute',
  top: -40,
  right: -40,
  width: 120,
  height: 120,
  background: 'radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)',
  pointerEvents: 'none',
};

const highlightStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  height: 1,
  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1) 30%, rgba(255,255,255,0.06) 70%, transparent)',
  pointerEvents: 'none',
};
