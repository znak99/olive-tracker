// ========================================
// components/chart/MonthlyDetail.tsx — 월별 상세 리스트 (게이지 바)
// ========================================

import GlassCard from '../common/GlassCard';
import type { MonthlyTotal } from '../../types';

interface MonthlyDetailProps {
  data: MonthlyTotal[];
  currentMonth: string;
  labels: { now: string };
}

/** 월별 금액 + 비율 게이지 바를 리스트로 표시 */
export default function MonthlyDetail({ data, currentMonth, labels }: MonthlyDetailProps) {
  const reversed = [...data].reverse();
  const maxVal = Math.max(...data.map((d) => Math.abs(d.totalAmount)), 1);

  return (
    <GlassCard style={{ padding: '6px 18px' }}>
      {reversed.map((m, i) => {
        const isCurrent = String(m.month) === String(currentMonth);
        const pct = Math.min((Math.abs(m.totalAmount) / maxVal) * 100, 100);

        return (
          <div key={String(m.month)} style={{
            padding: '14px 0',
            borderBottom: i < reversed.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none',
          }}>
            {/* 월 라벨 + 금액 */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  fontSize: 13, fontWeight: 600,
                  color: isCurrent ? 'rgba(16,185,129,0.9)' : 'rgba(255,255,255,0.5)',
                }}>
                  {formatMonthDisplay(m.month)}
                </span>
                {isCurrent && <span style={nowBadgeStyle}>{labels.now}</span>}
              </div>
              <span style={{
                fontSize: 14, fontWeight: 600, fontFamily: "'DM Mono', monospace",
                color: isCurrent ? 'rgba(16,185,129,0.9)' : 'rgba(255,255,255,0.6)',
              }}>
                ¥{m.totalAmount.toLocaleString()}
              </span>
            </div>

            {/* 게이지 바 */}
            <div style={{ width: '100%', height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.03)' }}>
              <div style={{
                width: `${pct}%`, height: '100%', borderRadius: 3,
                background: isCurrent
                  ? 'linear-gradient(90deg, rgba(16,185,129,0.5), rgba(16,185,129,0.3))'
                  : 'rgba(255,255,255,0.06)',
                boxShadow: isCurrent ? '0 0 8px rgba(16,185,129,0.15)' : 'none',
                transition: 'width 0.8s cubic-bezier(0.22,1,0.36,1)',
              }} />
            </div>
          </div>
        );
      })}
    </GlassCard>
  );
}

/** "202604" → "2026/04" */
function formatMonthDisplay(yyyyMM: string | number): string {
  const s = String(yyyyMM);
  return s.substring(0, 4) + '/' + s.substring(4);
}

const nowBadgeStyle: React.CSSProperties = {
  fontSize: 9, padding: '2px 7px', borderRadius: 5,
  background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.15)',
  color: 'rgba(16,185,129,0.8)', fontWeight: 600,
};
