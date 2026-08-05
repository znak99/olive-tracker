// ========================================
// hooks/useApi.ts — 범용 API 호출 훅
// ========================================

import { useState, useEffect, useCallback } from 'react';
import type { ApiState } from '../types';

/**
 * 비동기 함수를 호출하고 로딩/에러 상태를 관리한다
 * @param fetcher - 데이터를 가져오는 비동기 함수
 * @param deps - fetcher를 재실행할 의존성 배열
 */
export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = []
): ApiState<T> & { refetch: () => void } {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    isLoading: true,
    hasError: false,
    errorMessage: '',
  });

  const execute = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, hasError: false }));

    try {
      const data = await fetcher();
      setState({ data, isLoading: false, hasError: false, errorMessage: '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setState((prev) => ({ ...prev, isLoading: false, hasError: true, errorMessage: message }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    execute();
  }, [execute]);

  return { ...state, refetch: execute };
}
