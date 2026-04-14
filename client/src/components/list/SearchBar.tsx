// ========================================
// components/list/SearchBar.tsx — 이용처 검색 입력
// ========================================

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

/** 글래스 스타일 검색 입력 필드 */
export default function SearchBar({ value, onChange, placeholder }: SearchBarProps) {
  return (
    <div style={{ position: 'relative', marginBottom: 12 }}>
      <span style={iconStyle}>⌕</span>
      <input
        style={inputStyle}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button onClick={() => onChange('')} style={clearStyle}>✕</button>
      )}
    </div>
  );
}

const iconStyle: React.CSSProperties = {
  position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
  color: 'rgba(255,255,255,0.15)', fontSize: 15, pointerEvents: 'none',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 14px 11px 38px',
  border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14,
  background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(12px)',
  color: 'rgba(255,255,255,0.85)', fontSize: 16, outline: 'none',
  fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
  // iOS에서 16px 미만 input은 자동 확대되므로 최소 16px 유지
};

const clearStyle: React.CSSProperties = {
  position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)',
  background: 'rgba(255,255,255,0.06)', border: 'none', color: 'rgba(255,255,255,0.3)',
  width: 20, height: 20, borderRadius: 10, cursor: 'pointer', fontSize: 10,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
};
