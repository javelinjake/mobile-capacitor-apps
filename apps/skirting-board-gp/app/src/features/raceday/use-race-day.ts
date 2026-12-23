import type { Outcome, PerkKind, Plan, RaceId, RoomId } from '@ld/skirting-board-gp-core'
import type { RaceScene } from '@/lib/race'
import { patchesOf, perkOf, raceById, ROOM_IDS, roomWon, teamLevel } from '@ld/skirting-board-gp-core'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { renderNow } from '@/lib/clock'
import { haptics } from '@/lib/feedback'
import { BALANCE, CAREER, game } from '@/lib/game/game'
import { LIGHTS, RaceRun } from '@/lib/game/race-run'
import { playSound } from '@/lib/sounds'

/** A finished race, as its result is shown. Everything in it has been paid and saved already. */
export interface RaceDayResult {
  outcome: Outcome
  prize: number
  /** The perk won with the room's first medal. */
  perk: PerkKind | null
  /** The room that medal opened. */
  opened: RoomId | null
}

/** One race at a time: starting it, stopping its clock while the app is away, and what came of it. */
export function useRaceDay(active: boolean) {
  const [run, setRun] = useState<RaceRun | null>(null)
  const [result, setResult] = useState<RaceDayResult | null>(null)

  const start = useCallback((race: RaceId, plan: Plan) => {
    const { room } = raceById(CAREER, race)
    const next = new RaceRun({
      career: CAREER,
      race,
      plan,
      level: teamLevel(game.getView().save.economy),
      clock: renderNow,
      onLight: light => playSound(light > LIGHTS ? 'go' : 'light'),
      onFinish: (taps) => {
        const before = game.getView().save.economy
        const settled = game.finishRace(race, plan, next.level, taps)
        setRun(null)
        if (!settled.ok)
          return
        const won = !roomWon(before, room) && roomWon(settled.state, room)
        const medal = settled.outcome.medal !== null
        playSound(medal ? 'medal' : 'flag')
        haptics.buzz(medal ? 'success' : 'warning')
        setResult({ outcome: settled.outcome, prize: settled.prize, perk: won ? perkOf(BALANCE, room) : null, opened: won ? ROOM_IDS[ROOM_IDS.indexOf(room) + 1] ?? null : null })
      },
    })
    setResult(null)
    setRun(next)
  }, [])

  useEffect(() => {
    if (!run)
      return
    if (active)
      run.resume()
    else
      run.pause()
    return () => run.pause()
  }, [run, active])

  const leave = useCallback(() => {
    setRun((current) => {
      current?.leave()
      return null
    })
  }, [])
  const dismiss = useCallback(() => setResult(null), [])

  const scene: RaceScene | null = useMemo(() => run && { layout: run.race.layout, patches: patchesOf(run.race), laps: run.race.laps, cars: now => run.cars(now) }, [run])

  return { run, scene, result, start, leave, dismiss }
}
