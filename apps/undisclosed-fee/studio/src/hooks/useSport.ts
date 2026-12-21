import type { Facets, Sport } from '@/lib/api'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

/** Plain words, until the server has said which sport Studio is open on. */
const WAITING: Sport = { id: '', roles: [], kinds: [], career: 'career', noCareer: 'Nothing on record.', examplePrompt: '', lookup: false, api: '', jobs: [] }

/** The sport Studio is open on: its roles, its kinds of answer and the words its screens use. */
export function useSport(): Sport {
  const facets = useQuery({ queryKey: ['facets'], queryFn: () => api<Facets>('GET', '/facets'), staleTime: 5 * 60_000 })
  return facets.data?.sport ?? WAITING
}
