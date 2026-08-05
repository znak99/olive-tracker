// ========================================
// components/layout/Header.tsx — 앱 헤더
// ========================================

interface HeaderProps {
  onRefresh: () => void;
  onToggleLang: () => void;
  isRefreshing: boolean;
  labels: { appName: string; refresh: string; langToggle: string };
}

/** 앱 로고 + 새로고침 버튼 + 언어 토글 */
export default function Header({ onRefresh, onToggleLang, isRefreshing, labels }: HeaderProps) {
  return (
    <div style={containerStyle}>
      {/* 로고 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <div style={logoStyle}>◆</div>
        <span style={nameStyle}>{labels.appName}</span>
      </div>

      {/* 버튼 그룹 */}
      <div style={{ display: 'flex', gap: 6 }}>
        <button style={btnStyle} onClick={onRefresh}>
          <span style={{
            display: 'inline-block',
            animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none',
            fontSize: 14,
          }}>↻</span>
          {!isRefreshing && <span>{labels.refresh}</span>}
        </button>
        <button style={{ ...btnStyle, fontSize: 11, padding: '5px 10px' }} onClick={onToggleLang}>
          {labels.langToggle}
        </button>
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  padding: '14px 20px 10px', display: 'flex',
  justifyContent: 'space-between', alignItems: 'center',
};

const logoStyle: React.CSSProperties = {
  width: 30, height: 30, borderRadius: 9,
  background: 'linear-gradient(135deg, rgba(16,185,129,0.5), rgba(16,185,129,0.15))',
  border: '1px solid rgba(16,185,129,0.2)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 13, color: 'rgba(255,255,255,0.9)',
  boxShadow: '0 2px 12px rgba(16,185,129,0.15)',
};

const nameStyle: React.CSSProperties = {
  fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em', color: 'rgba(255,255,255,0.9)',
};

const btnStyle: React.CSSProperties = {
  padding: '6px 14px', border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 10, background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(8px)', color: 'rgba(255,255,255,0.5)',
  fontSize: 12, cursor: 'pointer', fontFamily: "'Outfit', sans-serif",
  display: 'flex', alignItems: 'center', gap: 5,
  WebkitTapHighlightColor: 'transparent',
};
