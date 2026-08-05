// ========================================
// app/App.tsx — 루트 컴포넌트
// 탭 라우팅, 데이터 페칭, 레이아웃 조합
// ========================================

import { useState, useEffect, useMemo, useRef } from 'react';
import type { TabId, Transaction } from '../types';
import type { Translations } from '../i18n/types';
import { useLang } from '../hooks/useLang';
import { useApi } from '../hooks/useApi';
import { useNotifications } from '../hooks/useNotifications';
import { fetchSummary, fetchTransactions, fetchMonthly, UnauthorizedError } from '../services/api';
import { absorbTokenFromUrl, getAppToken, setAppToken } from '../services/token';

import Header from '../components/layout/Header';
import TabBar from '../components/layout/TabBar';
import AmbientOrbs from '../components/layout/AmbientOrbs';
import HomeTab from '../components/home/HomeTab';
import ListTab from '../components/list/ListTab';
import ChartTab from '../components/chart/ChartTab';
import TokenGate from '../components/auth/TokenGate';
import { MONTH_SELECTOR_COUNT } from '../constants';

export default function App() {
  const { t, toggleLang } = useLang();
  const [auth, setAuth] = useState(() => {
    absorbTokenFromUrl();
    return { token: getAppToken(), invalid: false };
  });

  const handleTokenSubmit = (token: string) => {
    setAppToken(token);
    setAuth({ token, invalid: false });
  };

  if (!auth.token) {
    return (
      <div style={shellStyle}>
        <AmbientOrbs />
        <TokenGate
          invalid={auth.invalid}
          onSubmit={handleTokenSubmit}
          labels={{ prompt: t.tokenPrompt, invalid: t.tokenInvalid }}
        />
      </div>
    );
  }

  return (
    <AuthenticatedApp
      t={t}
      toggleLang={toggleLang}
      onUnauthorized={() => setAuth({ token: null, invalid: true })}
    />
  );
}

interface AuthenticatedAppProps {
  t: Translations;
  toggleLang: () => void;
  onUnauthorized: () => void;
}

/** 인증된 경우에만 API 호출과 앱 본문을 활성화한다 */
function AuthenticatedApp({ t, toggleLang, onUnauthorized }: AuthenticatedAppProps) {
  const [tab, setTab] = useState<TabId>('home');
  const initialMonth = useRef(getCurrentJstYearMonth());
  const [selectedMonth, setSelectedMonth] = useState(initialMonth.current);
  const hasSelectedMonth = useRef(false);
  const transactionCache = useRef<Record<string, Transaction[]>>({});
  const forceSelectedRefresh = useRef(false);

  // 알림 폴링 활성화 (60초 간격)
  useNotifications();

  // 최초 마운트 시 알림 권한 요청
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // 요약과 월별 합계 API 데이터 페칭
  const summaryApi = useApi(fetchSummary, []);
  const monthlyApi = useApi(fetchMonthly, []);

  const currentMonth = String(summaryApi.data?.current_month || initialMonth.current);

  // 홈 탭은 항상 당월 거래를 조회하고 캐시에 저장한다.
  const homeTxApi = useApi(async () => {
    const data = await fetchTransactions(currentMonth);
    transactionCache.current[currentMonth] = data;
    return { month: currentMonth, data };
  }, [currentMonth]);

  // 내역 탭은 선택한 월만 조회한다. 캐시된 월은 다시 요청하지 않는다.
  const selectedTxApi = useApi(async () => {
    if (selectedMonth === currentMonth) {
      return { month: selectedMonth, data: transactionCache.current[selectedMonth] || [] };
    }

    const cached = transactionCache.current[selectedMonth];
    if (cached && !forceSelectedRefresh.current) {
      return { month: selectedMonth, data: cached };
    }

    forceSelectedRefresh.current = false;
    const data = await fetchTransactions(selectedMonth);
    transactionCache.current[selectedMonth] = data;
    return { month: selectedMonth, data };
  }, [selectedMonth, currentMonth]);

  useEffect(() => {
    if (!hasSelectedMonth.current && selectedMonth !== currentMonth) {
      setSelectedMonth(currentMonth);
    }
  }, [currentMonth, selectedMonth]);

  useEffect(() => {
    const errors = [
      summaryApi.errorMessage,
      homeTxApi.errorMessage,
      selectedTxApi.errorMessage,
      monthlyApi.errorMessage,
    ];
    if (errors.includes(new UnauthorizedError().message)) {
      onUnauthorized();
    }
  }, [
    summaryApi.errorMessage,
    homeTxApi.errorMessage,
    selectedTxApi.errorMessage,
    monthlyApi.errorMessage,
    onUnauthorized,
  ]);

  const monthly = monthlyApi.data || [];
  const monthOptions = useMemo(() => {
    const months = monthly.map((item) => String(item.month));
    return Array.from(new Set(months))
      .sort((a, b) => b.localeCompare(a))
      .slice(0, MONTH_SELECTOR_COUNT);
  }, [monthly]);

  const homeTransactions = transactionCache.current[currentMonth]
    || (homeTxApi.data?.month === currentMonth ? homeTxApi.data.data : []);
  const selectedTransactions = selectedMonth === currentMonth
    ? homeTransactions
    : transactionCache.current[selectedMonth]
      || (selectedTxApi.data?.month === selectedMonth ? selectedTxApi.data.data : []);

  const selectedTransactionsLoading = selectedMonth === currentMonth
    ? homeTxApi.isLoading
    : selectedTxApi.isLoading;
  const isRefreshing = summaryApi.isLoading
    || homeTxApi.isLoading
    || monthlyApi.isLoading
    || (selectedMonth !== currentMonth && selectedTxApi.isLoading);

  /** 새로고침: 모든 API 재호출 */
  const handleRefresh = () => {
    summaryApi.refetch();
    homeTxApi.refetch();
    monthlyApi.refetch();
    if (selectedMonth !== currentMonth) {
      forceSelectedRefresh.current = true;
      selectedTxApi.refetch();
    }
  };

  const handleMonthChange = (month: string) => {
    hasSelectedMonth.current = true;
    setSelectedMonth(month);
  };

  return (
    <div style={shellStyle}>
      <AmbientOrbs />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Header
          onRefresh={handleRefresh}
          onToggleLang={toggleLang}
          isRefreshing={isRefreshing}
          labels={{ appName: t.appName, refresh: t.refresh, langToggle: t.langToggle }}
        />

        <div style={contentStyle}>
          {tab === 'home' && (
            <HomeTab
              summary={summaryApi.data}
              transactions={homeTransactions}
              monthly={monthly}
              summaryLoading={summaryApi.isLoading}
              transactionsLoading={homeTxApi.isLoading}
              monthlyLoading={monthlyApi.isLoading}
              onViewAll={() => setTab('list')}
              t={t}
            />
          )}
          {tab === 'list' && (
            <ListTab
              transactions={selectedTransactions}
              months={monthOptions}
              selectedMonth={selectedMonth}
              isLoading={selectedTransactionsLoading}
              onMonthChange={handleMonthChange}
              t={t}
            />
          )}
          {tab === 'chart' && (
            <ChartTab
              monthly={monthly}
              currentMonth={summaryApi.data?.current_month || ''}
              isLoading={monthlyApi.isLoading}
              t={t}
            />
          )}
        </div>

        <TabBar
          activeTab={tab}
          onTabChange={setTab}
          labels={{ tabHome: t.tabHome, tabList: t.tabList, tabChart: t.tabChart }}
        />
      </div>
    </div>
  );
}

const shellStyle: React.CSSProperties = {
  minHeight: '100vh', maxWidth: 430, margin: '0 auto',
  position: 'relative', overflow: 'hidden',
};

const contentStyle: React.CSSProperties = {
  padding: '0 16px 110px',
  minHeight: 'calc(100vh - 130px)',
};

/** Asia/Tokyo 기준 현재 yyyyMM을 반환한다 */
function getCurrentJstYearMonth(): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value || '';
  const month = parts.find((part) => part.type === 'month')?.value || '';
  return year + month;
}
