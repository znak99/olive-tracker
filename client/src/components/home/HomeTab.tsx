// ========================================
// components/home/HomeTab.tsx — 홈 탭 페이지
// ========================================

import type { SummaryData, Transaction, MonthlyTotal } from '../../types';
import type { Translations } from '../../i18n/types';
import GlassCard from '../common/GlassCard';
import HeroCard from './HeroCard';
import StatsRow from './StatsRow';
import RecentList from './RecentList';
import MonthlyChart from '../chart/MonthlyChart';
import PushSetupCard from './PushSetupCard';

interface HomeTabProps {
  summary: SummaryData | null;
  transactions: Transaction[];
  monthly: MonthlyTotal[];
  summaryLoading: boolean;
  transactionsLoading: boolean;
  monthlyLoading: boolean;
  onViewAll: () => void;
  t: Translations;
}

/** 홈 탭: 총 사용금액 + 통계 + 최근 거래 + 미니 차트 */
export default function HomeTab({
  summary,
  transactions,
  monthly,
  summaryLoading,
  transactionsLoading,
  monthlyLoading,
  onViewAll,
  t,
}: HomeTabProps) {
  return (
    <div>
      <PushSetupCard t={t} />

      {(summary || summaryLoading) ? (
        <>
          <div className="fade-up">
            <HeroCard
              summary={summary}
              isLoading={summaryLoading}
              labels={{ thisMonth: t.thisMonth, projected: t.projected, dailyAvg: t.dailyAvg, remaining: t.remaining, dayUnit: t.dayUnit }}
            />
          </div>
          <div className="fade-up fade-up-d1">
            <StatsRow
              transactionCount={summary?.transaction_count ?? null}
              lastUpdated={summary?.last_updated ?? null}
              isLoading={summaryLoading}
              labels={{ txCount: t.txCount, count: t.count, lastUpdate: t.lastUpdate }}
            />
          </div>
        </>
      ) : (
        <GlassCard style={{ padding: '40px 20px', marginBottom: 16, textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>{t.error}</p>
        </GlassCard>
      )}

      <div className="fade-up fade-up-d2">
        <RecentList
          transactions={transactions}
          isLoading={transactionsLoading}
          onViewAll={onViewAll}
          labels={{ recentTx: t.recentTx, viewAll: t.viewAll, declined: t.declined }}
        />
      </div>

      {(monthly.length > 0 || monthlyLoading) && (
        <div className="fade-up fade-up-d3" style={{ marginTop: 14 }}>
          <GlassCard style={{ padding: 20 }}>
            <MonthlyChart data={monthly} isLoading={monthlyLoading} labels={{ monthlyTrend: t.monthlyTrend, average: t.average }} />
          </GlassCard>
        </div>
      )}
    </div>
  );
}
