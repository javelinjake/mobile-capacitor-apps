import type { MatchGroup } from '@/lib/api'
import { useToast } from '@ld/ui'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, search } from '@/lib/api'

export const PAGE = 20

export type MatchState = 'waiting' | 'decided'

export function useMatches(state: MatchState, offset: number) {
  return useQuery({
    queryKey: ['matches', state, offset],
    queryFn: () => api<{ total: number, groups: MatchGroup[] }>('GET', `/matches${search({ state, offset: offset || undefined, limit: PAGE })}`),
    placeholderData: keepPreviousData,
  })
}

function refresh(queryClient: ReturnType<typeof useQueryClient>) {
  for (const key of ['matches', 'summary', 'history'])
    void queryClient.invalidateQueries({ queryKey: [key] })
}

export interface Decision { source: string, externalId: string, status: 'same' | 'different' | 'pending' }

export function useDecide() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: ({ candidate, decisions }: { candidate: string, decisions: Decision[] }) => api<MatchGroup>('POST', `/matches/${encodeURIComponent(candidate)}`, { decisions }),
    onSuccess: () => refresh(queryClient),
    onError: error => push(error.message, 'error'),
  })
}

export function useAcceptLikely() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: () => api<{ decided: number }>('POST', '/matches/likely'),
    onSuccess: ({ decided }) => {
      push(`${decided} marked as the same person.`, 'success')
      refresh(queryClient)
    },
    onError: error => push(error.message, 'error'),
  })
}
