import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { decide, readSangati } from '../api/sangati';
import type { Decision } from '../types/sangati';

export function useSangati<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: ['sangati', path],
    queryFn: () => readSangati<T>(path),
    enabled,
    retry: false,
    staleTime: 0,
  });
}

export function useDecision(id: string) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: Decision) => decide(id, body),
    onSuccess: async () => {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('sangati-decisions');
        channel.postMessage(id);
        channel.close();
      }
      await Promise.all(
        ['sangati', 'krithi', 'krithi-audit', 'mobile-preview'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
}
