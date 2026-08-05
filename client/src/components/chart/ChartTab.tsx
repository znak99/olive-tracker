// ========================================
// components/chart/ChartTab.tsx — 추이 탭 페이지
// ========================================

import type { MonthlyTotal } from '../../types';
import type { Translations } from '../../i18n/types';
import GlassCard from '../common/GlassCard';
import MonthlyChart from './MonthlyChart';
import MonthlyDetail from './MonthlyDetail';

interface ChartTabProps {
  monthly: MonthlyTotal[];
  currentMonth: string;
  isLoading: boolean;
  t: Translations;
}

/** 추이 탭: 월별 바 차트 + 월별 상세 리스트 */
export default function ChartTab({ monthly, currentMonth, isLoading, t }: ChartTabProps) {
  if (monthly.length === 0) {
    if (isLoading) {
      return (
        <GlassCard style={{ padding: 20 }}>
          <MonthlyChart data={monthly} isLoading labels={{ monthlyTrend: t.monthlyTrend, average: t.average }} />
        </GlassCard>
      );
    }

    return (
      <GlassCard style={{ padding: '40px 20px', textAlign: 'center' }}>
        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>
          {t.noData}
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="fade-up">
      <GlassCard style={{ padding: 20, marginBottom: 14 }}>
        <MonthlyChart data={monthly} isLoading={isLoading} labels={{ monthlyTrend: t.monthlyTrend, average: t.average }} />
      </GlassCard>

      <h3 style={sectionStyle}>{t.monthlyTrend}</h3>

      <MonthlyDetail data={monthly} currentMonth={currentMonth} labels={{ now: t.now }} />
    </div>
  );
}

const sectionStyle: React.CSSProperties = {
  fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.4)',
  marginBottom: 10, marginLeft: 2,
};
