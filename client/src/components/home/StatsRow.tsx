// ========================================
// components/home/StatsRow.tsx — 거래 건수 + 마지막 업데이트 시각
// ========================================

import GlassCard from '../common/GlassCard';

interface StatsRowProps {
  transactionCount: number;
  lastUpdated: string;
  labels: { txCount: string; count: string; lastUpdate: string };
}

/** 거래 건수와 마지막 업데이트 시각을 가로 2분할로 표시 */
export default function StatsRow({ transactionCount, lastUpdated, labels }: StatsRowProps) {
  // ISO 8601 또는 기타 날짜 형식 → "2026.04.13 14:32" 로 변환
  const d = new Date(String(lastUpdated));
  const displayTime = isNaN(d.getTime())
    ? String(lastUpdated)
    : d.getFullYear() + '.'
      + String(d.getMonth() + 1).padStart(2, '0') + '.'
      + String(d.getDate()).padStart(2, '0') + ' '
      + String(d.getHours()).padStart(2, '0') + ':'
      + String(d.getMinutes()).padStart(2, '0');

  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
      <GlassCard style={{ flex: 1, padding: '13px 15px' }}>
        <p style={labelStyle}>{labels.txCount}</p>
        <p style={{ fontSize: 22, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>
          {transactionCount}
          <span style={unitStyle}>{labels.count}</span>
        </p>
      </GlassCard>

      <GlassCard style={{ flex: 2, padding: '13px 15px' }}>
        <p style={labelStyle}>{labels.lastUpdate}</p>
        <p style={monoStyle}>{displayTime}</p>
      </GlassCard>
    </div>
  );
}

const labelStyle: React.CSSProperties = { fontSize: 10, color: 'rgba(255,255,255,0.25)', marginBottom: 4 };
const unitStyle: React.CSSProperties = { fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: 400, marginLeft: 3 };
const monoStyle: React.CSSProperties = { fontSize: 13, fontFamily: "'DM Mono', monospace", color: 'rgba(255,255,255,0.45)' };
