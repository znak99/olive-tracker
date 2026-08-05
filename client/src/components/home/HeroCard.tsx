// ========================================
// components/home/HeroCard.tsx — 이번 달 총 사용금액 카드
// ========================================

import GlassCard from '../common/GlassCard';
import Skeleton from '../common/Skeleton';
import type { SummaryData } from '../../types';

interface HeroCardProps {
  summary: SummaryData | null;
  isLoading: boolean;
  labels: {
    thisMonth: string;
    projected: string;
    dailyAvg: string;
    remaining: string;
    dayUnit: string;
  };
}

/** 총 사용금액 + 월말 예상 / 일평균 / 남은 일수 3분할 */
export default function HeroCard({ summary, isLoading, labels }: HeroCardProps) {
  const showSkeleton = summary === null && isLoading;
  const stats = [
    { label: labels.projected, value: summary ? `¥${summary.projected_month_total.toLocaleString()}` : '' },
    { label: labels.dailyAvg, value: summary ? `¥${summary.daily_average.toLocaleString()}` : '' },
    { label: labels.remaining, value: summary ? `${summary.days_remaining}${labels.dayUnit}` : '' },
  ];

  return (
    <GlassCard glow style={{ padding: '26px 22px 22px', marginBottom: 10 }}>
      <p style={labelStyle}>{labels.thisMonth}</p>
      {showSkeleton ? (
        <Skeleton height={40} width="72%" radius={10} />
      ) : (
        <span style={amountStyle}>¥{summary?.total_amount.toLocaleString()}</span>
      )}

      <div style={statsGridStyle}>
        {stats.map((item, i) => (
          <div key={i} style={{
            textAlign: 'center',
            padding: '12px 0',
            borderLeft: i > 0 ? '1px solid rgba(255,255,255,0.05)' : 'none',
          }}>
            <p style={statLabelStyle}>{item.label}</p>
            {showSkeleton ? (
              <Skeleton height={14} width="68%" style={{ margin: '0 auto' }} />
            ) : (
              <p style={statValueStyle}>{item.value}</p>
            )}
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

const labelStyle: React.CSSProperties = {
  fontSize: 12, color: 'rgba(255,255,255,0.35)', fontWeight: 500, marginBottom: 10, letterSpacing: '0.02em',
};
const amountStyle: React.CSSProperties = {
  fontSize: 40, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1,
  background: 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.6))',
  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
};
const statsGridStyle: React.CSSProperties = { marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' };
const statLabelStyle: React.CSSProperties = { fontSize: 10, color: 'rgba(255,255,255,0.25)', marginBottom: 5, fontWeight: 500 };
const statValueStyle: React.CSSProperties = { fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.55)', fontFamily: "'DM Mono', monospace" };
