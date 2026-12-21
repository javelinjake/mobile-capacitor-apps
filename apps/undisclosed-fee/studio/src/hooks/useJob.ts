import type { JobView } from '@/lib/api'
import { useToast } from '@ld/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { api } from '@/lib/api'

const KEY = ['job'] as const

/** The latest background job and its log, followed every second while it runs. */
export function useJob() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  const query = useQuery({
    queryKey: KEY,
    queryFn: () => api<JobView | null>('GET', '/jobs/current'),
    refetchInterval: q => (q.state.data?.status === 'running' ? 1000 : false),
    staleTime: 0,
  })
  const was = useRef<string | undefined>(undefined)
  const status = query.data?.status
  useEffect(() => {
    // When a job ends, everything it touched is read again, and the person is told how it went.
    if (was.current === 'running' && status && status !== 'running') {
      void queryClient.invalidateQueries({ predicate: q => q.queryKey[0] !== 'job' })
      push(status === 'done' ? `${query.data!.label}: done.` : `${query.data!.label} failed: ${query.data!.error}`, status === 'done' ? 'success' : 'error')
    }
    was.current = status
  }, [status, query.data, queryClient, push])
  return query
}

/** Starts a job by name (see JOBS in the pipeline's studio routes). */
export function useStartJob() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: (name: string) => api<JobView>('POST', `/jobs/${name}`),
    onSuccess: job => queryClient.setQueryData(KEY, job),
    onError: error => push(error.message, 'error'),
  })
}
