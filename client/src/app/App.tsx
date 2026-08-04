// ========================================
// app/App.tsx — 루트 컴포넌트
// 탭 라우팅, 데이터 페칭, 레이아웃 조합
// ========================================

import { useState, useEffect } from 'react';
import type { TabId } from '../types';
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
        <TokenGate invalid={auth.invalid} onSubmit={handleTokenSubmit} />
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

  useEffect(() => {
    const errors = [summaryApi.errorMessage, txApi.errorMessage, monthlyApi.errorMessage];
    if (errors.includes(new UnauthorizedError().message)) {
      onUnauthorized();
    }
  }, [summaryApi.errorMessage, txApi.errorMessage, monthlyApi.errorMessage, onUnauthorized]);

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
