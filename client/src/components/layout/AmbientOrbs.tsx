// ========================================
// components/layout/AmbientOrbs.tsx — 배경 부유 오브
// 글래스 카드 뒤로 비치며 깊이감을 생성한다
// ========================================

/** 3개의 원형 그라데이션이 배경에서 천천히 떠다닌다 */
export default function AmbientOrbs() {
  return (
    <div style={containerStyle}>
      <div style={{ ...orbBase, ...orb1 }} />
      <div style={{ ...orbBase, ...orb2 }} />
      <div style={{ ...orbBase, ...orb3 }} />
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
  pointerEvents: 'none', overflow: 'hidden', zIndex: 0,
};

const orbBase: React.CSSProperties = {
  position: 'absolute', borderRadius: '50%',
};

const orb1: React.CSSProperties = {
  top: -60, right: -80, width: 260, height: 260,
  background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 65%)',
  animation: 'orbFloat1 12s ease-in-out infinite', filter: 'blur(40px)',
};

const orb2: React.CSSProperties = {
  bottom: 100, left: -60, width: 200, height: 200,
  background: 'radial-gradient(circle, rgba(16,185,129,0.05) 0%, transparent 65%)',
  animation: 'orbFloat2 15s ease-in-out infinite', filter: 'blur(50px)',
};

const orb3: React.CSSProperties = {
  top: '40%', right: -30, width: 160, height: 160,
  background: 'radial-gradient(circle, rgba(59,130,246,0.04) 0%, transparent 65%)',
  animation: 'orbFloat2 18s ease-in-out infinite', filter: 'blur(45px)',
};
