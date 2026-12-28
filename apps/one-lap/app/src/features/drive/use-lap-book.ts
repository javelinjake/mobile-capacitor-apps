import type { Result } from './result-words'
import type { StarNews } from './star-news'
import type { FinishedLap } from './use-drive'
import type { WaitingLap } from '@/lib/race/lap-queue'
import type { Race } from '@/lib/race/use-race'
import { starsFor } from '@ld/one-lap-core'
import { useState } from 'react'
import { useOutbox } from '@/app/use-outbox'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { countLap, lapsDriven } from '@/lib/race/lap-count'
import { queueLap, withLap } from '@/lib/race/lap-queue'
import { useRival, useSender } from '@/lib/race/rival'
import { everyMate, myBest, standingsOf } from '@/lib/race/standings'
import { useSettings } from '@/lib/settings'
import { count } from '@/lib/telemetry/counts'
import { starNews } from './star-news'

/**
 * Your laps of one track while you are on it: the best, the tables it goes in, and what the last one changed. A quicker
 * lap counts here the moment it is finished, and goes to the server when it can.
 */
export function useLapBook(race: Race, now: number) {
  const outbox = useOutbox()
  const { pace } = useSettings()
  const { id: track, stars } = race.track
  const sender = useSender(track)
  const rival = useRival(track)
  const [driven, setDriven] = useState<readonly WaitingLap[]>([])
  const [result, setResult] = useState<Result & { stars: StarNews } | null>(null)

  const table = driven.reduce(withLap, race)
  const chosen = useChosenCrew(table.crews)
  // A level belongs to no one group, so everybody you race anywhere is in its table.
  const crew = race.kind === 'level' ? everyMate(table.crews) : chosen
  const best = myBest(table, pace)
  const held = best ? starsFor(best.steps, stars[pace]) : 0
  const standings = standingsOf(table, crew, pace, sender)

  /** Takes a finished lap in, and says what it did for your stars. */
  function finish({ steps, changes }: FinishedLap): StarNews {
    countLap(track)
    count('lap_finished', { number: lapsDriven(track) })
    const lap: WaitingLap = { track, pace, steps, changes, drivenAt: new Date(now).toISOString(), isAfter: race.kind === 'past' }
    const isBest = best === null || steps < best.steps
    const news = starNews(steps, best?.steps ?? null, stars[pace])
    setResult({ steps, before: best?.steps ?? null, stars: news, was: standings, is: standingsOf(withLap(table, lap), crew, pace, sender) })
    if (!isBest)
      return news
    setDriven([...driven, lap])
    if (best)
      count('best_beaten')
    if (outbox)
      void queueLap(outbox, lap)
    return news
  }

  return { table, crew, pace, best, held, rival, standings, result, finish }
}
