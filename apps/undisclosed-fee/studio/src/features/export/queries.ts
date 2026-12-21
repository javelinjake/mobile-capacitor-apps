import type { Exported, Preflight } from '@/lib/api'
import { useToast } from '@ld/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

/** Builds the whole bundle on the server to check it, so it is read only when the screen opens or asks again. */
export function usePreflight() {
  return useQuery({ queryKey: ['export', 'preflight'], queryFn: () => api<Preflight>('GET', '/export/preflight'), staleTime: 0 })
}

export function useExport() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: () => api<Exported>('POST', '/export'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['export'] })
      push('Files written.', 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}
