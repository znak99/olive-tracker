// ========================================
// components/chart/MonthlyChart.tsx — 월별 바 차트
// ========================================

import type { MonthlyTotal } from '../../types';
import { MONTHLY_CHART_COUNT } from '../../constants';
import Skeleton from '../common/Skeleton';

interface MonthlyChartProps {
  data: MonthlyTotal[];
  isLoading?: boolean;
  labels: { monthlyTrend: string; average: string };
}

/** 최근 N개월의 월별 사용금액을 바 차트로 표시 */
export default function MonthlyChart({ data, isLoading = false, labels }: MonthlyChartProps) {
  if (data.length === 0 && isLoading) {
    return <Skeleton height={210} radius={12} />;
  }

  // 최근 N개월만 표시
  const recent = data.slice(-MONTHLY_CHART_COUNT);
  const maxVal = Math.max(...recent.map((d) => Math.abs(d.totalAmount)), 1);
  const avg = recent.length > 0
    ? Math.round(recent.reduce((s, d) => s + d.totalAmount, 0) / recent.length)
    : 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>{labels.monthlyTrend}</h2>
        <span style={avgStyle}>
          {labels.average} ¥{avg.toLocaleString()}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 170, padding: '0 4px' }}>
        {recent.map((d, i) => {
          const h = Math.max((Math.abs(d.totalAmount) / maxVal) * 140, 8);
          const isLast = i === recent.length - 1;
          const monthLabel = String(d.month).substring(4) + '月';

          return (
            <div key={String(d.month)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span style={{
                fontSize: 9, fontFamily: "'DM Mono', monospace",
                color: isLast ? 'rgba(16,185,129,0.9)' : 'rgba(255,255,255,0.25)',
                fontWeight: isLast ? 700 : 400,
              }}>
                {(Math.abs(d.totalAmount) / 10000).toFixed(1)}万
              </span>

              <div style={{
                width: '100%', maxWidth: 38, height: h,
                borderRadius: '8px 8px 3px 3px',
                background: isLast
                  ? 'linear-gradient(180deg, rgba(16,185,129,0.6), rgba(16,185,129,0.2))'
                  : 'rgba(255,255,255,0.04)',
                border: `1px solid ${isLast ? 'rgba(16,185,129,0.25)' : 'rgba(255,255,255,0.04)'}`,
                boxShadow: isLast ? '0 4px 20px rgba(16,185,129,0.15)' : 'none',
                transition: 'height 0.8s cubic-bezier(0.22,1,0.36,1)',
                transitionDelay: `${i * 70}ms`,
              }} />

              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', fontFamily: "'DM Mono', monospace" }}>
                {monthLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const avgStyle: React.CSSProperties = {
  fontSize: 11, color: 'rgba(255,255,255,0.3)', fontFamily: "'DM Mono', monospace",
};
