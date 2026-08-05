// ========================================
// components/auth/TokenGate.tsx — 접속 토큰 입력 화면
// ========================================

import { useState, type FormEvent } from 'react';
import GlassCard from '../common/GlassCard';

interface TokenGateProps {
  invalid: boolean;
  onSubmit: (token: string) => void;
  labels: { prompt: string; invalid: string };
}

/** 토큰이 없거나 인증에 실패했을 때 앱 본문 대신 표시한다 */
export default function TokenGate({ invalid, onSubmit, labels }: TokenGateProps) {
  const [token, setToken] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = token.trim();
    if (value) onSubmit(value);
  };

  return (
    <main style={containerStyle}>
      <GlassCard glow style={cardStyle}>
        <div style={logoStyle}>◆</div>
        <h1 style={titleStyle}>Olive Tracker</h1>
        <p style={promptStyle}>{labels.prompt}</p>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Access token"
            aria-label={labels.prompt}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            style={inputStyle}
          />
          {invalid && <p style={errorStyle}>{labels.invalid}</p>}
          <button type="submit" disabled={!token.trim()} style={buttonStyle}>
            접속
          </button>
        </form>
      </GlassCard>
    </main>
  );
}

const containerStyle: React.CSSProperties = {
  minHeight: '100vh', padding: '24px', display: 'flex',
  alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 1,
};

const cardStyle: React.CSSProperties = {
  width: '100%', maxWidth: 360, padding: '32px 24px', textAlign: 'center',
};

const logoStyle: React.CSSProperties = {
  width: 44, height: 44, margin: '0 auto 14px', borderRadius: 13,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'linear-gradient(135deg, rgba(16,185,129,0.5), rgba(16,185,129,0.15))',
  border: '1px solid rgba(16,185,129,0.2)', color: 'rgba(255,255,255,0.9)',
};

const titleStyle: React.CSSProperties = {
  fontSize: 22, color: 'rgba(255,255,255,0.9)', letterSpacing: '-0.02em',
};

const promptStyle: React.CSSProperties = {
  margin: '8px 0 22px', color: 'rgba(255,255,255,0.45)', fontSize: 13,
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '12px 14px', borderRadius: 11,
  border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)',
  color: 'rgba(255,255,255,0.9)', fontFamily: "'DM Mono', monospace",
  fontSize: 14, outline: 'none',
};

const errorStyle: React.CSSProperties = {
  marginTop: 10, color: '#f87171', fontSize: 12, textAlign: 'left',
};

const buttonStyle: React.CSSProperties = {
  width: '100%', marginTop: 14, padding: '12px 14px', border: 0, borderRadius: 11,
  background: '#10b981', color: '#04110c', fontWeight: 700, fontSize: 14,
  fontFamily: "'Outfit', sans-serif", cursor: 'pointer',
};
