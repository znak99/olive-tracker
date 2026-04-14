// ========================================
// components/common/CardBadge.tsx — 카드 종류 뱃지
// ========================================

import { CARD_COLORS, CARD_LABELS } from '../../constants';

interface CardBadgeProps {
  cardType: string;
}

/** 카드 종류에 따른 색상 뱃지를 표시한다 */
export default function CardBadge({ cardType }: CardBadgeProps) {
  const color = CARD_COLORS[cardType] || CARD_COLORS.GENERAL;
  const label = CARD_LABELS[cardType] || CARD_LABELS.GENERAL;

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '1px 6px',
        borderRadius: 4,
        fontSize: 9,
        fontWeight: 600,
        letterSpacing: '0.02em',
        fontFamily: "'DM Mono', monospace",
        background: `${color}12`,
        color: color,
        border: `1px solid ${color}22`,
        backdropFilter: 'blur(4px)',
      }}
    >
      {label}
    </span>
  );
}
