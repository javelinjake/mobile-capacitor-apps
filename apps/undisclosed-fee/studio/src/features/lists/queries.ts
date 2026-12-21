import type { Facets, ListSummary, ListTemplate, ListView } from '@/lib/api'
import { useToast } from '@ld/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export function useLists() {
  return useQuery({ queryKey: ['lists'], queryFn: () => api<ListSummary[]>('GET', '/lists') })
}

export function useList(id: string | undefined) {
  return useQuery({ queryKey: ['list', id], queryFn: () => api<ListView>('GET', `/lists/${encodeURIComponent(id!)}`), enabled: Boolean(id) })
}

export function useListTemplates() {
  return useQuery({ queryKey: ['list-templates'], queryFn: () => api<ListTemplate[]>('GET', '/list-templates'), staleTime: Infinity })
}

/** A member as the editor holds it: naming the entity meant pins the member to them on save. */
export interface DraftMember {
  /** Only for the screen: a row's key. The server ignores it. */
  uid?: number
  name: string
  detail?: { relevance?: number, note?: string, article?: string }
  entityId?: string
}

export interface DraftList {
  id: string
  title: string
  templateId: string
  subject: string
  topic: string
  memberKind: ListView['memberKind']
  sourceUrl: string
  checkedOn: string | null
  notes: string | null
  members: DraftMember[]
}

function useSaved() {
  const queryClient = useQueryClient()
  return (list: ListView) => {
    queryClient.setQueryData(['list', list.id], list)
    for (const key of ['lists', 'summary', 'history'])
      void queryClient.invalidateQueries({ queryKey: [key] })
  }
}

export function useSaveList(id: string) {
  const saved = useSaved()
  const { push } = useToast()
  return useMutation({
    mutationFn: (list: DraftList) => api<ListView>('PUT', `/lists/${encodeURIComponent(id)}`, list),
    onSuccess: (list) => {
      saved(list)
      push('Saved to the list file.', 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}

export function useCheckList(id: string) {
  const saved = useSaved()
  const { push } = useToast()
  return useMutation({
    mutationFn: (checked: boolean) => api<ListView>('POST', `/lists/${encodeURIComponent(id)}/check`, { checked }),
    onSuccess: (list) => {
      saved(list)
      push(list.checkedOn ? 'Marked as checked against the source.' : 'Marked as not checked.', 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}

export function useCreateList() {
  const saved = useSaved()
  return useMutation({
    mutationFn: (list: DraftList) => api<ListView>('POST', '/lists', list),
    onSuccess: saved,
  })
}

/** The topics a question can have (shared with the question screens through the same cache entry). */
export function useTopics() {
  return useQuery({ queryKey: ['facets'], queryFn: () => api<Facets>('GET', '/facets'), select: facets => facets.topics })
}
