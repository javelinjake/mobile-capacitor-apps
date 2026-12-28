import type { LevelsResponse, StarsOn } from '@ld/one-lap-core'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useOutbox } from '@/app/use-outbox'
import { waitingLaps } from './lap-queue'
import { starsOnLevels, withWaitingLevels } from './level-list'
import { raceApi } from './race-api'
import { raceKeys } from './race-keys'

export interface LevelsView {
  /** Null until it has come once. After that it is kept on the phone. */
  list: LevelsResponse | null
  starsOn: StarsOn
  problem: unknown
  askAgain: () => void
}

/** Every level, with your stars on them. `isWanted` is false on a track that is not one. */
export function useLevels(isWanted = true): LevelsView {
  const { items } = useOutboxSnapshot(useOutbox())
  const { data, error, refetch } = useQuery({ queryKey: raceKeys.levels, queryFn: raceApi.levels, enabled: isWanted, staleTime: 60_000 })
  const list = useMemo(() => data ? withWaitingLevels(data, waitingLaps(items)) : null, [data, items])
  const starsOn = useMemo(() => starsOnLevels(list?.levels ?? []), [list])
  return { list, starsOn, problem: error, askAgain: () => void refetch() }
}
