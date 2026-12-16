import type { QualityTier } from '@ld/game'
import type { LayoutId } from '@ld/skirting-board-gp-core'
import type { FieldSnapshot, StageInsets } from '@/lib/race'
import { HOUSE, TRACK } from '@ld/skirting-board-gp-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { canDrawRace, RaceStage } from '@/lib/race'
import { carClass, carNumber } from '@/lib/roster'

export interface RaceViewProps {
  layout: LayoutId
  /** Whether a change of layout plays the drawing reveal (a room opening while watched) or cuts. */
  revealLayout: boolean
  field: FieldSnapshot
  tier: QualityTier
  reducedMotion: boolean
  insets: StageInsets
  /** Whether the app is in front: the stage stops drawing while it is not. */
  active: boolean
  /** The car the camera follows, or null for the room view. Taps on the track change it through `onFollow`. */
  follow: number | null
  onFollow: (slot: number | null) => void
  /** A sign for the next room this build does not draw yet. */
  sign: string | null
  onStepDown?: (tier: QualityTier, fps: number) => void
  /** Hands the stage out for the playtest frame-rate readout. */
  onStage?: (stage: RaceStage | null) => void
}

/**
 * The race behind everything else on the house screen. Draws with three.js when it can; otherwise lists the cars, and
 * the game plays the same.
 */
export function RaceView(props: RaceViewProps) {
  const { layout, field, tier, reducedMotion, insets, active, follow, sign } = props
  const [stage, setStage] = useState<RaceStage | null>(null)
  const [failed, setFailed] = useState(() => !canDrawRace())
  // Callbacks change every render; the stage is built once and reads the latest through this.
  const latest = useRef(props)
  latest.current = props

  // The stage lives exactly as long as its canvas.
  const attach = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas)
      return
    let built: RaceStage
    try {
      const first = latest.current
      built = new RaceStage(canvas, {
        house: HOUSE,
        track: TRACK,
        tier: first.tier,
        reducedMotion: first.reducedMotion,
        onStepDown: (next, fps) => latest.current.onStepDown?.(next, fps),
        onFollow: slot => latest.current.onFollow(slot),
      })
      built.showLayout(first.layout)
    }
    catch {
      setFailed(true)
      return
    }
    setStage(built)
    latest.current.onStage?.(built)
    return () => {
      latest.current.onStage?.(null)
      setStage(null)
      built.dispose()
    }
  }, [])

  useEffect(() => stage?.setTier(tier), [stage, tier])
  useEffect(() => stage?.setReducedMotion(reducedMotion), [stage, reducedMotion])
  useEffect(() => stage?.setInsets(insets), [stage, insets])
  useEffect(() => stage?.showLayout(layout, latest.current.revealLayout), [stage, layout])
  useEffect(() => stage?.setField(field), [stage, field])
  useEffect(() => stage?.setSign(sign), [stage, sign])
  useEffect(() => {
    if (stage && stage.following() !== follow)
      stage.follow(follow)
  }, [stage, follow])
  useEffect(() => {
    if (active)
      stage?.start()
    else
      stage?.stop()
  }, [stage, active])

  if (failed) {
    return (
      <div className="absolute inset-0 overflow-y-auto px-4 pt-40 pb-48" data-testid="race-fallback">
        <p className="mb-2 text-sm text-base-content/70">This phone can't draw the track, so here are the cars. Everything else works as normal.</p>
        <ul className="divide-y divide-base-300 border border-base-300">
          {field.phases.map((phase, slot) => (
            <li key={carNumber(slot)} className="flex justify-between px-3 py-2 font-mono text-sm">
              <span>{`#${carNumber(slot)} ${carClass(slot)}`}</span>
              <span className="text-base-content/70">{phase < 0 ? 'In the pits' : 'Racing'}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return <canvas ref={attach} className="absolute inset-0 block size-full touch-none" aria-label="The race track" role="img" />
}
