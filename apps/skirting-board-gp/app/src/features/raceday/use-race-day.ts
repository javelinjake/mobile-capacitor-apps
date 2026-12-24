import type { Outcome, Plan, Race, RaceId } from '@ld/skirting-board-gp-core'
import type { GadgetSaving } from '@/lib/career/gadgets'
import type { Spoils } from '@/lib/career/spoils'
import type { RaceScene } from '@/lib/race'
import { houseOfRace, patchesOf, placeOf, raceById, teamLevel } from '@ld/skirting-board-gp-core'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { betterGadget } from '@/lib/career/gadgets'
import { spoilsOf } from '@/lib/career/spoils'
import { renderNow } from '@/lib/clock'
import { haptics } from '@/lib/feedback'
import { game } from '@/lib/game/game'
import { LIGHTS, RaceRun } from '@/lib/game/race-run'
import { inkOf } from '@/lib/race'
import { playSound } from '@/lib/sounds'

/** A finished race, as its result is shown. Everything in it has been paid and saved already. */
export interface RaceDayResult extends Spoils {
  outcome: Outcome
  race: Race
  prize: number
  cogs: number
  /** The gadget that would have saved the most, had it been on. */
  gadget: GadgetSaving | null
}

/** One race at a time: starting it, stopping its clock while the app is away, and what came of it. */
export function useRaceDay(active: boolean) {
  const [run, setRun] = useState<RaceRun | null>(null)
  const [result, setResult] = useState<RaceDayResult | null>(null)

  const start = useCallback((id: RaceId, plan: Plan) => {
    const { economy } = game.getView().save
    const { career } = placeOf(economy)
    const race = raceById(career, id)
    const next = new RaceRun({
      career,
      race: id,
      plan,
      level: teamLevel(economy),
      clock: renderNow,
      onLight: light => playSound(light > LIGHTS ? 'go' : 'light'),
      onFinish: (taps) => {
        const before = game.getView().save.economy
        const settled = game.finishRace(id, plan, next.level, taps)
        setRun(null)
        if (!settled.ok)
          return
        const { outcome, prize, cogs } = settled
        const medal = outcome.medal !== null
        playSound(medal ? 'medal' : 'flag')
        haptics.buzz(medal ? 'success' : 'warning')
        setResult({ outcome, race, prize, cogs, ...spoilsOf(before, settled.state, race), gadget: betterGadget(before, career, race, plan) })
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
    run?.leave()
    setRun(null)
  }, [run])
  const dismiss = useCallback(() => setResult(null), [])

  const scene: RaceScene | null = useMemo(() => run && {
    // A race of the season is run at home, wherever the van is.
    spot: { layout: run.race.layout, ink: inkOf(houseOfRace(run.race.id)) },
    patches: patchesOf(run.race),
    laps: run.race.laps,
    cars: now => run.cars(now),
  }, [run])

  return { run, scene, result, start, leave, dismiss }
}
