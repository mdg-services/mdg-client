import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import type {
  DsrMonthTotalSaveResult,
  DsrMonthTotalView,
  SaveDsrMonthTotalInput,
} from '@dk/shared/types';

/**
 * The month total box as it stands NOW — what the box in the chat draws
 * (`message.dsrMonthTotal`). The message carries nothing of its own, so an old
 * box always shows the current figures, and one closes by itself once the month
 * is over.
 */
export const dsrMonthTotalKey = ['dsrMonthTotal'] as const;

const PATH = '/v1/me/dsr-month-total';

export function useDsrMonthTotal() {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  return useQuery({
    queryKey: dsrMonthTotalKey,
    enabled: !!token && role !== 'admin',
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    queryFn: () => api.get<DsrMonthTotalView>(PATH),
  });
}

export function invalidateDsrMonthTotal(qc: QueryClient): void {
  void qc.invalidateQueries({ queryKey: dsrMonthTotalKey });
}

/**
 * Save the figures. A reply with `saved: false` carries doubts for the dealer to
 * look at; the same figures sent again with `confirm` go through. Never retried.
 */
export function useSaveDsrMonthTotal() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (input: SaveDsrMonthTotalInput) => api.put<DsrMonthTotalSaveResult>(PATH, input),
    onSuccess: (data) => {
      if (data && typeof data === 'object' && 'view' in data) qc.setQueryData(dsrMonthTotalKey, data.view);
      else invalidateDsrMonthTotal(qc);
    },
    onError: () => invalidateDsrMonthTotal(qc),
  });
}
