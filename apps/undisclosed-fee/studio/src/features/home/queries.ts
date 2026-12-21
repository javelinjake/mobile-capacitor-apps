import type { Summary } from '@/lib/api'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export function useSummary() {
  return useQuery({ queryKey: ['summary'], queryFn: () => api<Summary>('GET', '/summary'), staleTime: 0 })
}
