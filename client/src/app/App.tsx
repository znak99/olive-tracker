// ========================================
// app/App.tsx — 루트 컴포넌트
// 탭 라우팅, 데이터 페칭, 레이아웃 조합
// ========================================

import { useState, useEffect } from 'react';
import type { TabId } from '../types';
import { useLang } from '../hooks/useLang';
import { useApi } from '../hooks/useApi';
import { useNotifications } from '../hooks/useNotifications';
import { fetchSummary, fetchTransactions, fetchMonthly } from '../services/api';

import Header from '../components/layout/Header';
import TabBar from '../components/layout/TabBar';
import AmbientOrbs from '../components/layout/AmbientOrbs';
import HomeTab from '../components/home/HomeTab';
import ListTab from '../components/list/ListTab';
import ChartTab from '../components/chart/ChartTab';

export default function App() {
  const [tab, setTab] = useState<TabId>('home');
  const { t, toggleLang } = useLang();

  // 알림 폴링 활성화 (60초 간격)
  useNotifications();

  // 최초 마운트 시 알림 권한 요청
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // API 데이터 페칭
  const summaryApi = useApi(fetchSummary, []);
  const txApi = useApi(() => fetchTransactions(''), []);
  const monthlyApi = useApi(fetchMonthly, []);

  // 최초 로딩 완료 여부 (한 번이라도 데이터를 받으면 true)
  const [initialLoaded, setInitialLoaded] = useState(false);
  const isLoading = summaryApi.isLoading || txApi.isLoading || monthlyApi.isLoading;

  useEffect(() => {
    if (!isLoading && !initialLoaded) {
      setInitialLoaded(true);
    }
  }, [isLoading, initialLoaded]);

  /** 새로고침: 모든 API 재호출 */
  const handleRefresh = () => {
    summaryApi.refetch();
    txApi.refetch();
    monthlyApi.refetch();
  };

  return (
    <div style={shellStyle}>
      <AmbientOrbs />

      {/* 최초 로딩 오버레이 — 데이터 도착 전까지 표시 */}
      {!initialLoaded && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <p className="loading-text">{t.loading}</p>
        </div>
      )}

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Header
          onRefresh={handleRefresh}
          onToggleLang={toggleLang}
          labels={{ appName: t.appName, refresh: t.refresh, langToggle: t.langToggle }}
        />

        <div style={contentStyle}>
          {tab === 'home' && (
            <HomeTab
              summary={summaryApi.data}
              transactions={txApi.data || []}
              monthly={monthlyApi.data || []}
              isLoading={isLoading}
              onViewAll={() => setTab('list')}
              t={t}
            />
          )}
          {tab === 'list' && (
            <ListTab transactions={txApi.data || []} t={t} />
          )}
          {tab === 'chart' && (
            <ChartTab
              monthly={monthlyApi.data || []}
              currentMonth={summaryApi.data?.current_month || ''}
              isLoading={isLoading}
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
