import type { LogEntry } from '@/lib/api'
import { useToast } from '@ld/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export function useHistory(limit = 100) {
  return useQuery({ queryKey: ['history', limit], queryFn: () => api<LogEntry[]>('GET', `/history?limit=${limit}`) })
}

/** Undoes one change (or the latest), then reads everything again: an undo can touch any screen. */
export function useUndo() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: (id?: number) => api<{ undone: LogEntry }>('POST', '/undo', id === undefined ? {} : { id }),
    onSuccess: ({ undone }) => {
      push(`Undone: ${undone.summary}`, 'success')
      void queryClient.invalidateQueries({ predicate: q => q.queryKey[0] !== 'job' })
    },
    onError: error => push(error.message, 'error'),
  })
}
