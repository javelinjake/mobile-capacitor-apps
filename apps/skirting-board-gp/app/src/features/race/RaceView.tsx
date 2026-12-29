import type { QualityTier } from '@ld/game'
import type { CarLook, FieldSnapshot, RaceScene, Spot, StageInsets } from '@/lib/race'
import { useStageCanvas } from '@ld/game'
import { TRACK } from '@ld/skirting-board-gp-core'
import { useEffect, useRef } from 'react'
import { RaceStage } from '@/lib/race'

/** How long after the last change the next circuit is built: between frames that matter, or before a race is started. */
const PREPARE_AFTER_MS = 2500
const PREPARE_SOON_MS = 350

export interface RaceViewProps {
  /** The circuit in use, kept by identity: a new object is a new circuit. */
  spot: Spot
  /** The circuit that comes next, built ahead of time so that showing it is instant. */
  nextSpot: Spot | null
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
  const { spot, nextSpot, soon, field, look, race, tier, reducedMotion, insets, active } = props
  // The stage is built once and calls back through this, so it always reaches the latest screen.
  const latest = useRef(props)
  latest.current = props
  const { stage, canvas } = useStageCanvas({
    build: (element, onLost) => new RaceStage(element, {
      track: TRACK,
      look,
      tier,
      reducedMotion,
      onStepDown: (next, fps) => latest.current.onStepDown?.(next, fps),
      onLost,
    }, spot),
    onStage: props.onStage,
  })

  useEffect(() => stage?.setTier(tier), [stage, tier])
  useEffect(() => stage?.setReducedMotion(reducedMotion), [stage, reducedMotion])
  useEffect(() => stage?.setInsets(insets), [stage, insets])
  useEffect(() => stage?.show(spot, true), [stage, spot])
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
    if (!stage || !nextSpot)
      return
    const timer = setTimeout(() => stage.prepare(nextSpot), soon ? PREPARE_SOON_MS : PREPARE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [stage, nextSpot, soon])

  if (!canvas) {
    return (
      <div className="absolute inset-0 flex items-center justify-center px-8 text-center" data-testid="race-fallback">
        <p className="text-base-content/70">{race ? `This phone can't draw the track, but the race is on. Keep tapping.` : `This phone can't draw the track, but your ${field.phases.length === 1 ? 'car is' : `${field.phases.length} cars are`} racing. Keep tapping.`}</p>
      </div>
    )
  }

  return <canvas key={canvas.key} ref={canvas.ref} className="absolute inset-0 block size-full" aria-hidden="true" />
}
