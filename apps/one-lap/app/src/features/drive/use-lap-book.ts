import type { Result } from './result-words'
import type { FinishedLap } from './use-drive'
import type { WaitingLap } from '@/lib/race/lap-queue'
import type { Race } from '@/lib/race/use-race'
import { useState } from 'react'
import { useOutbox } from '@/app/use-outbox'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { countLap, lapsDriven } from '@/lib/race/lap-count'
import { queueLap, withLap } from '@/lib/race/lap-queue'
import { useRival, useSender } from '@/lib/race/rival'
import { myBest, standingsOf } from '@/lib/race/standings'
import { useSettings } from '@/lib/settings'
import { count } from '@/lib/telemetry/counts'

/**
 * Your laps of one track while you are on it: the best, the tables it goes in, and what the last one changed. A quicker
 * lap counts here the moment it is finished, and goes to the server when it can.
 */
export function useLapBook(race: Race, now: number) {
  const outbox = useOutbox()
  const { pace } = useSettings()
  const { day } = race.track
  const sender = useSender(day)
  const rival = useRival(day)
  const [driven, setDriven] = useState<readonly WaitingLap[]>([])
  const [result, setResult] = useState<Result | null>(null)

  const table = driven.reduce(withLap, race)
  const crew = useChosenCrew(table.crews)
  const best = myBest(table, pace)
  const standings = standingsOf(table, crew, pace, sender)

  function finish({ steps, changes }: FinishedLap) {
    countLap(day)
    count('lap_finished', { number: lapsDriven(day) })
    const lap: WaitingLap = { day, pace, steps, changes, drivenAt: new Date(now).toISOString(), isAfter: !race.isToday }
    const isBest = best === null || steps < best.steps
    setResult({ steps, before: best?.steps ?? null, was: standings, is: standingsOf(withLap(table, lap), crew, pace, sender) })
    if (!isBest)
      return
    setDriven([...driven, lap])
    if (best)
      count('best_beaten')
    if (outbox)
      void queueLap(outbox, lap)
  }

  return { table, crew, pace, best, rival, standings, result, finish }
}
