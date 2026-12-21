import type { EntityHit, JobView, PersonHit, PersonView } from '@/lib/api'
import { useToast } from '@ld/ui'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDebounced } from '@/hooks/useEntitySearch'
import { api, search } from '@/lib/api'

export function usePeopleSearch(query: string) {
  const q = useDebounced(query.trim())
  return useQuery({
    queryKey: ['people', q],
    queryFn: () => api<EntityHit[]>('GET', `/people${search({ q, limit: 40 })}`),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  })
}

export function usePerson(id: string | undefined) {
  return useQuery({ queryKey: ['person', id], queryFn: () => api<PersonView>('GET', `/people/${encodeURIComponent(id!)}`), enabled: Boolean(id) })
}

export interface PersonPatch {
  name?: string
  aliases?: string[]
  fameOverride?: number | null
  birthDate?: string | null
  role?: string | null
}

export function useEditPerson(id: string) {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: (patch: PersonPatch) => api<PersonView>('PATCH', `/people/${encodeURIComponent(id)}`, patch),
    onSuccess: (person) => {
      queryClient.setQueryData(['person', id], person)
      for (const key of ['people', 'entities', 'history', 'question', 'questions'])
        void queryClient.invalidateQueries({ queryKey: [key] })
      push('Saved', 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}

export interface NewPerson { name: string, role: string, fame: number, birthDate?: string, aliases?: string[] }

export function useCreatePerson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewPerson) => api<{ id: string }>('POST', '/people', input),
    onSuccess: () => {
      for (const key of ['people', 'entities', 'history', 'summary'])
        void queryClient.invalidateQueries({ queryKey: [key] })
    },
  })
}

/** Wikidata's own search. Slow on purpose (Wikidata asks callers to space requests out), so only on demand. */
export function useWikidataSearch(query: string) {
  return useQuery({
    queryKey: ['wikidata', query],
    queryFn: () => api<PersonHit[]>('GET', `/wikidata/search${search({ q: query })}`),
    enabled: query.trim().length >= 2,
    staleTime: 10 * 60_000,
  })
}

export function useImportWikidata() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: (ids: string[]) => api<JobView>('POST', '/wikidata/import', { ids }),
    onSuccess: (job) => {
      queryClient.setQueryData(['job'], job)
      push('Adding from Wikidata. Follow it in the top bar.', 'info')
    },
    onError: error => push(error.message, 'error'),
  })
}
