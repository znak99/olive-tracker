// ========================================
// components/common/Skeleton.tsx — 로딩 자리표시자
// ========================================

interface SkeletonProps {
  height?: number;
  width?: number | string;
  radius?: number;
  style?: React.CSSProperties;
}

/** 로딩 자리표시자. global.css 의 shimmer 애니메이션을 사용한다 */
export default function Skeleton({ height = 14, width = '100%', radius = 6, style }: SkeletonProps) {
  return <div className="skeleton" style={{ height, width, borderRadius: radius, ...style }} />;
}
