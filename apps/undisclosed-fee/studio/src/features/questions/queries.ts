import type { Facets, QuestionSummary, QuestionView } from '@/lib/api'
import { useToast } from '@ld/ui'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, search } from '@/lib/api'

export const PAGE = 50

export interface ListFilter {
  status?: string
  topic?: string
  difficulty?: string
  kind?: string
  template?: string
  flag?: string
  search?: string
  /** "no": only questions no person has decided; "yes": only those a person has. */
  decided?: string
  offset?: number
}

export function useQuestionList(filter: ListFilter) {
  return useQuery({
    queryKey: ['questions', filter],
    queryFn: () => api<{ total: number, rows: QuestionSummary[] }>('GET', `/questions${search({ ...filter, limit: PAGE })}`),
    placeholderData: keepPreviousData,
  })
}

export function useFacets() {
  return useQuery({ queryKey: ['facets'], queryFn: () => api<Facets>('GET', '/facets'), staleTime: 5 * 60_000 })
}

export function useQuestion(id: string | undefined) {
  return useQuery({
    queryKey: ['question', id],
    queryFn: () => api<QuestionView>('GET', `/questions/${encodeURIComponent(id!)}`),
    enabled: Boolean(id),
  })
}

export interface Change {
  method: 'POST' | 'PATCH' | 'DELETE'
  /** After `/questions/<id>`, such as `/answers/abc`. */
  path?: string
  body?: unknown
  /** Said in a toast when it worked. */
  done?: string
}

/**
 * Every change to one question goes through here. The server answers with the question as it now is, which replaces
 * what the screen shows; the lists and counts are read again. A refusal is shown as the server worded it.
 */
export function useChangeQuestion(id: string) {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: (change: Change) => api<QuestionView>(change.method, `/questions/${encodeURIComponent(id)}${change.path ?? ''}`, change.body),
    onSuccess: (view, change) => {
      queryClient.setQueryData(['question', id], view)
      for (const key of ['questions', 'summary', 'history', 'facets'])
        void queryClient.invalidateQueries({ queryKey: [key] })
      if (change.done)
        push(change.done, 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}

export interface NewQuestion {
  prompt: string
  topic: string
  answerKind: string
  difficulty: string
  notes?: string
}

export function useCreateQuestion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewQuestion) => api<{ id: string }>('POST', '/questions', input),
    onSuccess: () => {
      for (const key of ['questions', 'summary', 'history', 'facets'])
        void queryClient.invalidateQueries({ queryKey: [key] })
    },
  })
}
