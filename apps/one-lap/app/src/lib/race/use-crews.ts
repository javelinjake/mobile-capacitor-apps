import type { Crew, CrewResponse, Me, Pace, TrackTable } from '@ld/one-lap-core'
import type { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@ld/api-client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { count } from '@/lib/telemetry/counts'
import { chooseCrew } from './crew-choice'
import { raceApi } from './race-api'
import { raceKeys } from './race-keys'

/** Who you are and which groups you are in, wherever a table has been kept. */
function changeTables(client: QueryClient, change: (table: TrackTable) => Partial<TrackTable>) {
  client.setQueriesData<TrackTable>({ queryKey: raceKeys.all }, old => (old && 'crews' in old && 'me' in old ? { ...old, ...change(old) } : old))
}

function takeCrews(client: QueryClient, crews: Crew[]) {
  changeTables(client, () => ({ crews }))
  // Their names and times come with the next table.
  void client.invalidateQueries({ queryKey: raceKeys.all })
}

/** The same press sent twice, such as after a timeout, must not make two groups: it carries one key until it is answered. */
function useKey() {
  const key = useRef<string | null>(null)
  const done = () => {
    key.current = null
  }
  return {
    get: () => (key.current ??= crypto.randomUUID()),
    done,
    onError: (error: Error) => {
      if (isApiError(error) && error.status < 500)
        done()
    },
  }
}

export function useCrewChanges() {
  const client = useQueryClient()
  const { get, done, onError } = useKey()
  const onSuccess = ({ crewId, crews }: CrewResponse) => {
    done()
    if (crews.some(crew => crew.id === crewId))
      chooseCrew(crewId)
    takeCrews(client, crews)
  }
  const start = useMutation({ mutationFn: ({ name, myName }: { name: string, myName?: string }) => raceApi.startCrew(name, myName, get()), onSuccess, onError })
  const join = useMutation({
    mutationFn: ({ code, myName }: { code: string, myName?: string }) => raceApi.joinCrew(code, myName, get()),
    onSuccess: (answer: CrewResponse) => {
      count('crew_joined')
      onSuccess(answer)
    },
    onError,
  })
  const leave = useMutation({ mutationFn: (crewId: string) => raceApi.leaveCrew(crewId, get()), onSuccess, onError })
  return { start, join, leave }
}

export function useMeChange() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: raceApi.saveMe,
    onSuccess: ({ me }: { me: Me }) => changeTables(client, ({ drivers }) => ({ me, drivers: drivers.map(driver => (driver.id === me.id ? { id: me.id, name: me.name, colour: me.colour } : driver)) })),
  })
}

export function useWeek(crewId: string | undefined, pace: Pace) {
  return useQuery({ queryKey: raceKeys.week(crewId ?? '', pace), queryFn: () => raceApi.week(crewId!, pace), enabled: crewId !== undefined, refetchInterval: 5 * 60_000 })
}

export const usePast = (season?: string) => useQuery({ queryKey: raceKeys.past(season), queryFn: () => raceApi.past(season) })

const retryUnlessRefused = (failures: number, error: Error) => !('status' in error) && failures < 2

/** What a link to a group, or to a lap, opens. Asked once: what it said when you opened it is what you decide on. */
export const useInvite = (code: string) => useQuery({ queryKey: raceKeys.invite(code), queryFn: () => raceApi.previewCrew(code), retry: retryUnlessRefused, gcTime: 0 })
export const useSharedLap = (token: string) => useQuery({ queryKey: raceKeys.shared(token), queryFn: () => raceApi.sharedLap(token), retry: retryUnlessRefused, gcTime: 0 })
