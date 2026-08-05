// ========================================
// components/list/ListTab.tsx — 내역 탭 페이지
// ========================================

import { useState, useMemo } from 'react';
import type { Transaction } from '../../types';
import type { Translations } from '../../i18n/types';
import GlassCard from '../common/GlassCard';
import TransactionRow from '../common/TransactionRow';
import Skeleton from '../common/Skeleton';
import SearchBar from './SearchBar';

interface ListTabProps {
  transactions: Transaction[];
  months: string[];
  selectedMonth: string;
  isLoading: boolean;
  onMonthChange: (month: string) => void;
  t: Translations;
}

/** 내역 탭: 검색바 + 요약 + 전체 거래 리스트 */
export default function ListTab({ transactions, months, selectedMonth, isLoading, onMonthChange, t }: ListTabProps) {
  const [search, setSearch] = useState('');
  const showSkeleton = transactions.length === 0 && isLoading;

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

      <label style={monthLabelStyle}>
        <span>{t.selectMonth}</span>
        <select value={selectedMonth} onChange={(event) => onMonthChange(event.target.value)} style={monthSelectStyle}>
          {months.map((month) => (
            <option key={month} value={month}>{formatMonth(month)}</option>
          ))}
        </select>
      </label>

      <SearchBar value={search} onChange={setSearch} placeholder={t.searchPlaceholder} />

      <GlassCard style={{ padding: '8px 14px', marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ color: 'rgba(255,255,255,0.25)' }}>{filtered.length}{t.count}</span>
          <span style={totalStyle}>{t.total}: ¥{filteredTotal.toLocaleString()}</span>
        </div>
      </GlassCard>

      <GlassCard style={{ padding: '4px 16px' }}>
        {showSkeleton ? (
          Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} height={61} radius={10} style={{ margin: '4px 0' }} />
          ))
        ) : filtered.length === 0 ? (
          <p style={emptyStyle}>{search ? t.noResults : t.noData}</p>
        ) : (
          filtered.map((tx) => (
            <TransactionRow key={tx.id} tx={tx} declinedLabel={t.declined} />
          ))
        )}
      </GlassCard>
    </div>
  );
}

/** yyyyMM 값을 선택기에 표시할 yyyy.MM 형식으로 변환한다 */
function formatMonth(month: string): string {
  return month.length === 6 ? month.slice(0, 4) + '.' + month.slice(4) : month;
}

const titleStyle: React.CSSProperties = { fontSize: 17, fontWeight: 700, marginBottom: 14, color: 'rgba(255,255,255,0.85)' };
const monthLabelStyle: React.CSSProperties = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  marginBottom: 10, color: 'rgba(255,255,255,0.35)', fontSize: 12,
};
const monthSelectStyle: React.CSSProperties = {
  minWidth: 118, padding: '8px 28px 8px 12px', borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)',
  color: 'rgba(255,255,255,0.75)', fontFamily: "'DM Mono', monospace", fontSize: 12,
};
const totalStyle: React.CSSProperties = { color: 'rgba(255,255,255,0.5)', fontFamily: "'DM Mono', monospace", fontWeight: 600 };
const emptyStyle: React.CSSProperties = { textAlign: 'center', padding: 36, color: 'rgba(255,255,255,0.15)' };
