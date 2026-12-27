import type { Scoop, Tide } from '@ld/high-tide-core'
import type { Ground } from '@/lib/ground'
import type { Dug, PlaySession, PlayView } from '@/lib/tide/session'
import { starsFor } from '@ld/high-tide-core'
import { useAppState, useKeepAwake } from '@ld/native/react'
import { useMediaQuery } from '@ld/react-utils'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { finishHere, keepHere, nameForCounts, scoopsLeftHere, tidesHere } from '@/lib/ground'
import { setPlaying } from '@/lib/playing'
import { game } from '@/lib/save/game'
import { telemetry } from '@/lib/services/telemetry'
import { createPlaySession } from '@/lib/tide/session'

/** With less movement, how long each wave's picture stays up. */
const PICTURE_MS = 1600

export interface Play {
  view: PlayView
  getTide: () => Tide
  /** The tide is on its way in, on a phone that is happy for things to move. */
  isMoving: boolean
  /** The sea may ripple while somebody is digging. Nothing hangs on it. */
  isLively: boolean
  isPaused: boolean
  setPaused: (paused: boolean) => void
  onFrame: (milliseconds: number) => void
  dig: (scoop: Scoop) => Dug
  undo: () => void
  clear: () => void
  letIn: () => void
  goBack: () => void
  onMoment: PlaySession['onMoment']
}

/** One visit to a beach: the digging is written down as it is done, and every tide as it ends. */
export function usePlay(ground: Ground, { isFaster }: { isFaster: boolean }): Play {
  const [session] = useState(() => {
    const { save } = game.getView()
    return createPlaySession(ground.beach, scoopsLeftHere(save, ground), tidesHere(save, ground))
  })
  const view = useSyncExternalStore(session.subscribe, session.getView)
  const [isPaused, setPaused] = useState(false)
  const wantsStill = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { isActive } = useAppState()
  const isRunning = view.phase === 'tide' && !isPaused && isActive
  useKeepAwake(view.phase === 'tide')

  const { phase, scoops, ending } = view
  useEffect(() => {
    if (phase === 'digging')
      game.change(save => keepHere(save, ground, scoops))
  }, [ground, phase, scoops])

  useEffect(() => {
    telemetry.track('beach_started', { beach: nameForCounts(ground) })
  }, [ground])

  useEffect(() => {
    if (!ending)
      return
    game.change(save => finishHere(save, ground, scoops, ending))
    const beach = nameForCounts(ground)
    if (ending.left > 0)
      telemetry.track('beach_won', { beach, stars: starsFor(ground.beach, ending.left, ending.scoops) })
    else
      telemetry.track('beach_lost', { beach, wave: ending.wave })
  }, [ending, ground, scoops])

  useEffect(() => {
    setPlaying(phase === 'tide')
    return () => setPlaying(false)
  }, [phase])

  useEffect(() => {
    if (!isRunning || !wantsStill)
      return
    const timer = setInterval(() => session.passToNextPicture(), PICTURE_MS)
    return () => clearInterval(timer)
  }, [isRunning, session, wantsStill])

  const letIn = useCallback(() => {
    if (session.getView().phase !== 'digging')
      return
    telemetry.track('tide_started', { beach: nameForCounts(ground), scoops: session.getView().scoops.length })
    session.letIn()
  }, [ground, session])

  return {
    view,
    getTide: session.getTide,
    isMoving: isRunning && !wantsStill,
    isLively: isActive && !isPaused && !wantsStill,
    isPaused,
    setPaused,
    onFrame: milliseconds => session.pass(milliseconds, isFaster),
    dig: session.dig,
    undo: session.undo,
    clear: session.clear,
    letIn,
    goBack: session.goBack,
    onMoment: session.onMoment,
  }
}
