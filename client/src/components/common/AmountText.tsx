// ========================================
// components/common/AmountText.tsx — 금액 표시 (부호·색상·승인거절 처리)
// ========================================

import type { CSSProperties } from 'react';

interface AmountTextProps {
  amount: number;
  isDeclined?: boolean;
  size?: number;
}

/** 금액을 서식화하여 표시한다. 환불은 적색, 승인거절은 취소선 */
export default function AmountText({ amount, isDeclined = false, size = 14 }: AmountTextProps) {
  const isNegative = amount < 0;
  const formatted = `¥${Math.abs(amount).toLocaleString()}`;
  const display = isNegative ? `−${formatted}` : formatted;

  const color = isDeclined
    ? 'rgba(255,255,255,0.3)'
    : isNegative
      ? 'rgba(239,68,68,0.8)'
      : 'rgba(255,255,255,0.8)';

  const style: CSSProperties = {
    fontSize: size,
    fontWeight: 600,
    fontFamily: "'DM Mono', monospace",
    color,
    flexShrink: 0,
    textDecoration: isDeclined ? 'line-through' : 'none',
  };

  return <span style={style}>{display}</span>;
}
