// ========================================
// components/home/RecentList.tsx — 최근 거래 5건 리스트
// ========================================

import GlassCard from '../common/GlassCard';
import TransactionRow from '../common/TransactionRow';
import Skeleton from '../common/Skeleton';
import { RECENT_TRANSACTION_COUNT } from '../../constants';
import type { Transaction } from '../../types';

interface RecentListProps {
  transactions: Transaction[];
  isLoading: boolean;
  onViewAll: () => void;
  labels: { recentTx: string; viewAll: string; declined: string };
}

/** 최근 거래 5건을 표시하고, 전체보기 링크로 내역 탭 이동 */
export default function RecentList({ transactions, isLoading, onViewAll, labels }: RecentListProps) {
  const recent = transactions.slice(0, RECENT_TRANSACTION_COUNT);
  const showSkeleton = recent.length === 0 && isLoading;

  return (
    <div>
      <div style={headerStyle}>
        <h2 style={titleStyle}>{labels.recentTx}</h2>
        <button onClick={onViewAll} style={linkStyle}>{labels.viewAll} →</button>
      </div>

      <GlassCard style={{ padding: '4px 16px' }}>
        {showSkeleton && Array.from({ length: RECENT_TRANSACTION_COUNT }, (_, index) => (
          <Skeleton key={index} height={61} radius={10} style={{ margin: '4px 0' }} />
        ))}
        {recent.map((tx) => (
          <TransactionRow key={tx.id} tx={tx} declinedLabel={labels.declined} />
        ))}
        {!showSkeleton && recent.length === 0 && (
          <p style={{ textAlign: 'center', padding: 24, color: 'rgba(255,255,255,0.15)' }}>—</p>
        )}
      </GlassCard>
    </div>
  );
}

const headerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 };
const titleStyle: React.CSSProperties = { fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.8)' };
const linkStyle: React.CSSProperties = {
  background: 'none', border: 'none', color: 'rgba(16,185,129,0.7)',
  fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
};
