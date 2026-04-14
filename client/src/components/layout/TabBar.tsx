// ========================================
// components/layout/TabBar.tsx — 하단 탭 내비게이션
// ========================================

import type { TabId } from '../../types';

interface TabBarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  labels: { tabHome: string; tabList: string; tabChart: string };
}

const tabs: { id: TabId; icon: string; labelKey: 'tabHome' | 'tabList' | 'tabChart' }[] = [
  { id: 'home', icon: '◇', labelKey: 'tabHome' },
  { id: 'list', icon: '☰', labelKey: 'tabList' },
  { id: 'chart', icon: '◫', labelKey: 'tabChart' },
];

/** 하단 고정 탭바. 글래스 효과 + iOS safe-area 대응 */
export default function TabBar({ activeTab, onTabChange, labels }: TabBarProps) {
  return (
    <div style={containerStyle}>
      {/* 상단 하이라이트 선 */}
      <div style={highlightStyle} />

      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            style={{
              ...btnStyle,
              color: isActive ? 'rgba(16,185,129,0.9)' : 'rgba(255,255,255,0.25)',
            }}
            onClick={() => onTabChange(tab.id)}
          >
            <span style={{ fontSize: 17, lineHeight: 1 }}>{tab.icon}</span>
            <span>{labels[tab.labelKey]}</span>
            <span style={{
              width: 3, height: 3, borderRadius: '50%',
              background: isActive ? '#10b981' : 'transparent',
              boxShadow: isActive ? '0 0 6px rgba(16,185,129,0.5)' : 'none',
              transition: 'all 0.25s',
            }} />
          </button>
        );
      })}
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
  width: '100%', maxWidth: 430,
  background: 'rgba(6,8,13,0.75)',
  backdropFilter: 'blur(30px)', WebkitBackdropFilter: 'blur(30px)',
  borderTop: '1px solid rgba(255,255,255,0.05)',
  display: 'flex', padding: '5px 0 env(safe-area-inset-bottom, 10px)', zIndex: 100,
};

const highlightStyle: React.CSSProperties = {
  position: 'absolute', top: 0, left: 0, right: 0, height: 1,
  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.06) 40%, rgba(255,255,255,0.06) 60%, transparent)',
};

const btnStyle: React.CSSProperties = {
  flex: 1, padding: '10px 0', border: 'none', background: 'transparent',
  fontSize: 11, fontWeight: 500, cursor: 'pointer',
  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
  fontFamily: "'Outfit', sans-serif",
  WebkitTapHighlightColor: 'transparent', transition: 'color 0.25s',
};
