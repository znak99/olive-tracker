// ========================================
// components/list/ListTab.tsx — 내역 탭 페이지
// ========================================

import { useState, useMemo } from 'react';
import type { Transaction } from '../../types';
import type { Translations } from '../../i18n/types';
import GlassCard from '../common/GlassCard';
import TransactionRow from '../common/TransactionRow';
import SearchBar from './SearchBar';

interface ListTabProps {
  transactions: Transaction[];
  t: Translations;
}

/** 내역 탭: 검색바 + 요약 + 전체 거래 리스트 */
export default function ListTab({ transactions, t }: ListTabProps) {
  const [search, setSearch] = useState('');

  // 이용처명으로 실시간 필터링
  const filtered = useMemo(() => {
    if (!search) return transactions;
    const q = search.toLowerCase();
    return transactions.filter((tx) => tx.store.toLowerCase().includes(q));
  }, [transactions, search]);

  // 합산 (승인거절 제외)
  const filteredTotal = useMemo(() => {
    return filtered
      .filter((tx) => !(tx.isDeclined === true || String(tx.isDeclined) === 'TRUE'))
      .reduce((s, tx) => s + Number(tx.amount), 0);
  }, [filtered]);

  return (
    <div className="fade-up">
      <h2 style={titleStyle}>{t.allTx}</h2>

      <SearchBar value={search} onChange={setSearch} placeholder={t.searchPlaceholder} />

      <GlassCard style={{ padding: '8px 14px', marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ color: 'rgba(255,255,255,0.25)' }}>{filtered.length}{t.count}</span>
          <span style={totalStyle}>{t.total}: ¥{filteredTotal.toLocaleString()}</span>
        </div>
      </GlassCard>

      <GlassCard style={{ padding: '4px 16px' }}>
        {filtered.length === 0 ? (
          <p style={emptyStyle}>{search ? t.noResults : t.noData}</p>
        ) : (
          filtered.map((tx, i) => (
            <TransactionRow key={tx.mailId + i} tx={tx} declinedLabel={t.declined} />
          ))
        )}
      </GlassCard>
    </div>
  );
}

const titleStyle: React.CSSProperties = { fontSize: 17, fontWeight: 700, marginBottom: 14, color: 'rgba(255,255,255,0.85)' };
const totalStyle: React.CSSProperties = { color: 'rgba(255,255,255,0.5)', fontFamily: "'DM Mono', monospace", fontWeight: 600 };
const emptyStyle: React.CSSProperties = { textAlign: 'center', padding: 36, color: 'rgba(255,255,255,0.15)' };
