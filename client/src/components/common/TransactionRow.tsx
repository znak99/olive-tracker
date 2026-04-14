// ========================================
// components/common/TransactionRow.tsx — 거래 행 표시
// ========================================

import type { Transaction } from '../../types';
import AmountText from './AmountText';
import CardBadge from './CardBadge';

interface TransactionRowProps {
  tx: Transaction;
  /** 승인거절 라벨 텍스트 */
  declinedLabel?: string;
}

/** 1건의 거래를 아이콘 + 이용처 + 날짜 + 뱃지 + 금액으로 표시 */
export default function TransactionRow({ tx, declinedLabel = '承認拒否' }: TransactionRowProps) {
  const isNegative = tx.amount < 0;
  const isDeclined = tx.isDeclined === true || String(tx.isDeclined) === 'TRUE';

  // 날짜를 "2026.04.13 14:32" 형식으로 변환
  const dd = new Date(String(tx.date));
  const dateDisplay = isNaN(dd.getTime())
    ? String(tx.date)
    : dd.getFullYear() + '.'
      + String(dd.getMonth() + 1).padStart(2, '0') + '.'
      + String(dd.getDate()).padStart(2, '0') + ' '
      + String(dd.getHours()).padStart(2, '0') + ':'
      + String(dd.getMinutes()).padStart(2, '0');

  return (
    <div style={rowStyle}>
      {/* 아이콘 */}
      <div style={{
        ...iconStyle,
        background: isDeclined
          ? 'rgba(251,191,36,0.08)'
          : isNegative
            ? 'rgba(239,68,68,0.07)'
            : 'rgba(255,255,255,0.03)',
        borderColor: isDeclined
          ? 'rgba(251,191,36,0.15)'
          : isNegative
            ? 'rgba(239,68,68,0.12)'
            : 'rgba(255,255,255,0.05)',
        color: isDeclined
          ? 'rgba(251,191,36,0.6)'
          : isNegative
            ? 'rgba(239,68,68,0.6)'
            : 'rgba(255,255,255,0.25)',
      }}>
        {isDeclined ? '✕' : isNegative ? '↩' : '→'}
      </div>

      {/* 이용처 + 날짜 + 뱃지 */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={storeStyle}>{tx.store}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
          <span style={dateStyle}>{dateDisplay}</span>
          <CardBadge cardType={tx.cardType} />
          {isDeclined && <span style={declinedBadgeStyle}>{declinedLabel}</span>}
        </div>
      </div>

      {/* 금액 */}
      <AmountText amount={tx.amount} isDeclined={isDeclined} />
    </div>
  );
}

const rowStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', padding: '13px 0',
  borderBottom: '1px solid rgba(255,255,255,0.03)', gap: 12,
};

const iconStyle: React.CSSProperties = {
  width: 34, height: 34, borderRadius: 10, flexShrink: 0,
  border: '1px solid', display: 'flex', alignItems: 'center',
  justifyContent: 'center', fontSize: 13,
};

const storeStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.75)',
  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
};

const dateStyle: React.CSSProperties = {
  fontSize: 11, color: 'rgba(255,255,255,0.2)', fontFamily: "'DM Mono', monospace",
};

const declinedBadgeStyle: React.CSSProperties = {
  fontSize: 9, padding: '1px 5px', borderRadius: 3,
  background: 'rgba(251,191,36,0.1)', color: 'rgba(251,191,36,0.7)',
  border: '1px solid rgba(251,191,36,0.15)', fontWeight: 600,
};
