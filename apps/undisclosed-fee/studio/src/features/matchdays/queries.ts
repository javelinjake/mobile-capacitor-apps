import type { Calendar, DayQuestion } from '@/lib/api'
import { useToast } from '@ld/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, search } from '@/lib/api'

export function useCalendar() {
  return useQuery({ queryKey: ['matchdays'], queryFn: () => api<Calendar>('GET', '/matchdays') })
}

export function useSwaps(day: string, replace: string | null) {
  return useQuery({
    queryKey: ['matchdays', 'swaps', day, replace],
    queryFn: () => api<DayQuestion[]>('GET', `/matchdays/${day}/swaps${search({ replace })}`),
    enabled: Boolean(replace),
  })
}

/** Every calendar change answers with the whole calendar, which replaces what the screen holds. */
function useCalendarChange<T>(run: (input: T) => Promise<Calendar>, said: (input: T) => string) {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: run,
    onSuccess: (calendar, input) => {
      queryClient.setQueryData(['matchdays'], calendar)
      for (const key of ['summary', 'history', 'questions', 'question'])
        void queryClient.invalidateQueries({ queryKey: [key] })
      void queryClient.invalidateQueries({ queryKey: ['matchdays', 'swaps'] })
      push(said(input), 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}

export function useSetDay() {
  return useCalendarChange(
    ({ day, questions }: { day: string, questions: string[] }) => api<Calendar>('PUT', `/matchdays/${day}`, { questions }),
    ({ day }) => `${day} changed.`,
  )
}

export function useReshuffle() {
  return useCalendarChange((day: string) => api<Calendar>('POST', `/matchdays/${day}/reshuffle`), day => `${day} reshuffled.`)
}

export function useClear() {
  return useCalendarChange(
    ({ day, onwards }: { day: string, onwards: boolean }) => api<Calendar>('DELETE', `/matchdays/${day}`, { onwards }),
    ({ day, onwards }) => (onwards ? `Cleared every day from ${day}.` : `Cleared ${day}.`),
  )
}

export function useFill() {
  const queryClient = useQueryClient()
  const { push } = useToast()
  return useMutation({
    mutationFn: (days: number) => api<{ calendar: Calendar, notes: string[] }>('POST', '/matchdays/fill', { days }),
    onSuccess: ({ calendar, notes }) => {
      queryClient.setQueryData(['matchdays'], calendar)
      for (const key of ['summary', 'history', 'questions'])
        void queryClient.invalidateQueries({ queryKey: [key] })
      push(notes[0] ?? 'Filled.', notes.length > 0 ? 'info' : 'success')
    },
    onError: error => push(error.message, 'error'),
  })
}
