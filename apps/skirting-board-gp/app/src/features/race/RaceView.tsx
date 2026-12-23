import type { QualityTier } from '@ld/game'
import type { LayoutId } from '@ld/skirting-board-gp-core'
import type { CarLook, FieldSnapshot, RaceScene, StageInsets } from '@/lib/race'
import { TRACK } from '@ld/skirting-board-gp-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { canDrawRace, RaceStage } from '@/lib/race'

/** Times the race is rebuilt after the phone takes the graphics away, before settling for the plain view. */
const MAX_REBUILDS = 4
/** A pause before rebuilding: straight after losing its graphics a phone often refuses new ones. */
const REBUILD_AFTER_MS = 400
/** How long after the last change the next circuit is built: between frames that matter, or before a race is started. */
const PREPARE_AFTER_MS = 2500
const PREPARE_SOON_MS = 350
/** A race that has run this long is healthy again, and earlier losses are forgotten. */
const HEALTHY_AFTER_MS = 60_000

export interface RaceViewProps {
  layout: LayoutId
  /** The circuit that comes next, built ahead of time so that showing it is instant. */
  nextLayout: LayoutId | null
  /** The next circuit is about to be needed: a race on it is being planned. */
  soon: boolean
  field: FieldSnapshot
  look: CarLook
  /** The race on now, in place of the day's running. */
  race: RaceScene | null
  tier: QualityTier
  reducedMotion: boolean
  insets: StageInsets
  /** Whether the app is in front: the stage stops drawing while it is not. */
  active: boolean
  onStepDown?: (tier: QualityTier, fps: number) => void
  /** Hands the live stage out, or null while there is none. */
  onStage?: (stage: RaceStage | null) => void
}

/**
 * The race behind everything else on the house screen, drawn with three.js. If the phone takes its graphics away the
 * race is built again on a fresh canvas and carries on from the save; the game itself never stops. Where it cannot be
 * drawn at all, a plain message stands in and the game plays the same.
 */
export function RaceView(props: RaceViewProps) {
  const { layout, nextLayout, soon, field, look, race, tier, reducedMotion, insets, active } = props
  const [stage, setStage] = useState<RaceStage | null>(null)
  const [canvasKey, setCanvasKey] = useState(0)
  const [failed, setFailed] = useState(() => !canDrawRace())
  const losses = useRef(0)
  // Callbacks change every render; the stage is built once and reads the latest through this.
  const latest = useRef(props)
  latest.current = props

  // The stage lives exactly as long as its canvas.
  const attach = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas)
      return
    let built: RaceStage | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    const lost = () => {
      setStage(null)
      latest.current.onStage?.(null)
      losses.current++
      if (timer)
        clearTimeout(timer)
      timer = setTimeout(() => losses.current > MAX_REBUILDS ? setFailed(true) : setCanvasKey(key => key + 1), REBUILD_AFTER_MS)
    }
    try {
      const first = latest.current
      built = new RaceStage(canvas, {
        track: TRACK,
        look: first.look,
        tier: first.tier,
        reducedMotion: first.reducedMotion,
        onStepDown: (next, fps) => latest.current.onStepDown?.(next, fps),
        onLost: lost,
      }, first.layout)
      setStage(built)
      first.onStage?.(built)
      timer = setTimeout(() => {
        losses.current = 0
      }, HEALTHY_AFTER_MS)
    }
    catch {
      lost()
    }
    return () => {
      if (timer)
        clearTimeout(timer)
      latest.current.onStage?.(null)
      setStage(null)
      built?.dispose()
    }
  }, [])

  useEffect(() => stage?.setTier(tier), [stage, tier])
  useEffect(() => stage?.setReducedMotion(reducedMotion), [stage, reducedMotion])
  useEffect(() => stage?.setInsets(insets), [stage, insets])
  useEffect(() => stage?.showLayout(layout, true), [stage, layout])
  useEffect(() => stage?.setLook(look), [stage, look])
  useEffect(() => {
    if (!stage || !race)
      return
    stage.startRace(race)
    return () => stage.endRace()
  }, [stage, race])
  useEffect(() => stage?.setField(field), [stage, field])
  useEffect(() => {
    if (active)
      stage?.start()
    else
      stage?.stop()
  }, [stage, active])
  // Built a moment after the last change, between frames that matter.
  useEffect(() => {
    if (!stage || !nextLayout)
      return
    const timer = setTimeout(() => stage.prepare(nextLayout), soon ? PREPARE_SOON_MS : PREPARE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [stage, nextLayout, soon])

  if (failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center px-8 text-center" data-testid="race-fallback">
        <p className="text-base-content/70">{race ? `This phone can't draw the track, but the race is on. Keep tapping.` : `This phone can't draw the track, but your ${field.phases.length === 1 ? 'car is' : `${field.phases.length} cars are`} racing. Keep tapping.`}</p>
      </div>
    )
  }

  return <canvas key={canvasKey} ref={attach} className="absolute inset-0 block size-full" aria-hidden="true" />
}
