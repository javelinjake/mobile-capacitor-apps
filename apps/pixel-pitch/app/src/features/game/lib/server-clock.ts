import type { GameResponse } from '@ld/pixel-pitch-core'
import { serverOffset, useServerNow as useSharedServerNow } from '@ld/react-utils'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { gameKeys } from '../queries/game.keys'

type Answer = Pick<GameResponse, 'now'> | null | undefined

/**
 * When a game answer arrived, the one place the app decides it. For the cached club it is the club query's
 * `dataUpdatedAt`, so a club restored from the persisted cache is not late by the cache's age. Any other answer (an
 * action's, just arrived) has no entry: the offset is then measured when it is first drawn, which is when it came.
 */
function useReceivedAt(game: Answer) {
  const client = useQueryClient()
  const cached = client.getQueryState<GameResponse | null>(gameKeys.club())
  return game && cached?.data?.now === game.now ? cached.dataUpdatedAt : undefined
}

/**
 * The server's idea of now for a game answer, ticking every `intervalMs`, so piles and countdowns follow the server's
 * clock and not a phone with the wrong time. Every reader shares the one interval. With no answer it is the device
 * clock.
 */
export function useServerNow(game: Answer, intervalMs = 1000) {
  return useSharedServerNow(game?.now, intervalMs, useReceivedAt(game))
}

const MINUTE = 60_000
const minuteAt = (offset: number) => Math.floor((Date.now() + offset) / MINUTE) * MINUTE

/**
 * The server's time to the minute, for badges. The per-second clock would redraw a whole tab bar every second for a
 * count that changes far less often, so this checks every few seconds and only changes (and so only redraws) when the
 * minute does. Never earlier than the answer itself.
 */
export function useServerMinute(game: Answer) {
  const receivedAt = useReceivedAt(game)
  const serverTime = game?.now
  const offset = useMemo(() => serverOffset(serverTime, receivedAt ?? Date.now()), [serverTime, receivedAt])
  const [minute, setMinute] = useState(() => minuteAt(offset))
  useEffect(() => {
    // The first tick comes from the interval: the state already starts at this minute, and a new offset only moves it
    // by the few seconds a sync corrects.
    const timer = setInterval(() => setMinute(minuteAt(offset)), 5_000)
    return () => clearInterval(timer)
  }, [offset])
  return serverTime === undefined ? minute : Math.max(serverTime, minute)
}
