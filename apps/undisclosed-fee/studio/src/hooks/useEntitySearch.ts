import type { EntityHit } from '@/lib/api'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api, search } from '@/lib/api'

/** The value, once it has stopped changing for `ms`. */
export function useDebounced<T>(value: T, ms = 200): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(timer)
  }, [value, ms])
  return settled
}

/** People (or clubs...) whose name or alias has every word typed, best known first. */
export function useEntitySearch(query: string, options: { kind?: string, limit?: number, minChars?: number } = {}) {
  const { kind, limit = 12, minChars = 2 } = options
  const q = useDebounced(query.trim())
  return useQuery({
    queryKey: ['entities', q, kind, limit],
    queryFn: () => api<EntityHit[]>('GET', `/entities${search({ q, kind, limit })}`),
    enabled: q.length >= minChars,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
