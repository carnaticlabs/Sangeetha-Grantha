import { useQuery } from '@tanstack/react-query';
import { getRagas } from '../api/client';

export const ragaKey = ['ragas'] as const;
export function useRagas(enabled = true) {
    return useQuery({ queryKey: ragaKey, queryFn: getRagas, staleTime: 60 * 60 * 1000, enabled });
}
