import type { Day, Evening, Wants } from '@ld/half-time-core'
import { createRenderLoop } from '@ld/game'
import { dailyFinished, dailyPutDown, dayFinished, dayStarted, letItRun, openUp, recordOf, reportOn } from '@ld/half-time-core'
import { useAppState, useKeepAwake } from '@ld/native/react'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { findDaily, isDaily } from '@/lib/days'
import { rememberEvening } from '@/lib/last-evening'
import { paceFor } from '@/lib/pace'
import { setPlaying } from '@/lib/playing'
import { game } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'
import { createPlayLoop } from './play-loop'

/** `waiting`: not started yet, with the card up. `paused`: with the menu up. */
export type Phase = 'waiting' | 'running' | 'paused'

/** A daily grid is written down this often, in seconds of play, so a flat battery costs next to nothing. */
const WRITE_DOWN_EVERY = 5

function goAhead(day: Day): { evening: Evening, phase: Phase } {
  const { save } = game.getView()
  if (save.underWay?.date === day.id)
    return { evening: save.underWay.evening, phase: 'paused' }
  // Everybody gets the same wind on a daily grid. One of the twelve has its own wind for each go.
  const seed = isDaily(day.id) ? day.id : `${day.id} go ${recordOf(save, day.id).tries + 1}`
  return { evening: openUp(day, seed), phase: 'waiting' }
}

/**
 * Only one daily grid is kept half played. Starting another lets an older one run to its end without the player, and
 * that is its result.
 */
function finishTheOther(date: string) {
  game.change((save) => {
    const other = save.underWay
    const day = other && other.date !== date ? findDaily(other.date) : undefined
    if (!other || !day)
      return save
    const end = letItRun(day, other.evening)
    return dailyFinished(save, day.id, reportOn(day, end), end)
  })
}

export interface Play {
  phase: Phase
  evening: Evening
  /** GW, at this moment. */
  making: number
  wind: number
  ask: (change: Partial<Wants>) => void
  begin: () => void
  pause: () => void
  carryOn: () => void
  /** Before walking away. A daily grid is kept for later, and one of the twelve is let go. */
  putDown: () => void
}

/** One go at a day, from the first press to the last second: time, pausing, writing it down, and the result. */
export function usePlay(day: Day, { isKickedOff, onOver }: { isKickedOff: boolean, onOver: () => void }): Play {
  const [start] = useState(() => goAhead(day))
  const [loop] = useState(() => createPlayLoop(day, start.evening))
  const [phase, setPhase] = useState(start.phase)
  const evening = useSyncExternalStore(loop.subscribe, loop.getEvening)
  const hasBegun = useRef(start.phase === 'paused')
  const hasEnded = useRef(false)
  const { isActive } = useAppState()
  useKeepAwake(phase === 'running')

  const writeDown = useCallback(() => {
    if (isDaily(day.id) && hasBegun.current && !hasEnded.current)
      game.change(save => dailyPutDown(save, day.id, loop.getEvening()))
  }, [day, loop])

  const begin = useCallback(() => {
    if (hasBegun.current)
      return
    hasBegun.current = true
    if (isDaily(day.id))
      finishTheOther(day.id)
    else
      game.change(save => dayStarted(save, day.id))
    writeDown()
    const attempt = isDaily(day.id) ? 1 : recordOf(game.getView().save, day.id).tries
    telemetry.track('day_started', { day: day.id, attempt })
    setPhase('running')
  }, [day, writeDown])

  const pause = useCallback(() => {
    // The finger has left the button, so the water stops. On a tap it was meant to stay on.
    if (!game.getView().save.settings.tapHydro)
      loop.ask({ hydro: false })
    writeDown()
    setPhase(now => now === 'running' ? 'paused' : now)
  }, [loop, writeDown])

  useEffect(() => {
    if (isKickedOff)
      begin()
  }, [isKickedOff, begin])

  useEffect(() => {
    if (!isActive)
      pause()
  }, [isActive, pause])

  useEffect(() => {
    if (phase !== 'running')
      return
    const frames = createRenderLoop({
      tier: 'standard',
      render: ({ delta }) => loop.pass(delta * paceFor(game.getView().save.settings)),
    })
    frames.start()
    return () => frames.stop()
  }, [phase, loop])

  useEffect(() => {
    setPlaying(true)
    return () => setPlaying(false)
  }, [])

  const written = Math.floor(evening.grid.second / WRITE_DOWN_EVERY)
  useEffect(() => writeDown(), [written, writeDown])

  const isOver = loop.isOver()
  useEffect(() => {
    if (!isOver || hasEnded.current)
      return
    hasEnded.current = true
    const end = loop.getEvening()
    const report = reportOn(day, end)
    game.change(save => isDaily(day.id) ? dailyFinished(save, day.id, report, end) : dayFinished(save, day.id, report))
    telemetry.track('day_finished', { day: day.id, lights: report.won, blackouts: report.score.blackouts })
    rememberEvening(day.id, end)
    onOver()
  }, [isOver, day, loop, onOver])

  return {
    phase,
    evening,
    making: loop.getMaking(),
    wind: loop.getWind(),
    ask: loop.ask,
    begin,
    pause,
    carryOn: () => setPhase('running'),
    putDown() {
      writeDown()
      if (hasBegun.current && !isDaily(day.id))
        telemetry.track('day_left', { day: day.id, second: Math.round(evening.grid.second) })
    },
  }
}
