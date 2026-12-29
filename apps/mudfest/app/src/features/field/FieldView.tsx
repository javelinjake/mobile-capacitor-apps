import type { QualityTier } from '@ld/game'
import type { Insets, Shot } from '@/lib/world'
import { useStageCanvas } from '@ld/game'
import { useCallback, useEffect, useRef, useState } from 'react'
import { festival } from '@/lib/game/game'
import { FieldStage } from '@/lib/stage'
import { PlainField, World } from '@/lib/world'

export interface FieldViewProps {
  shot: Shot
  insets: Insets
  /** What the sign over the stage says while nobody is on. */
  sign: string
  tier: QualityTier
  sharpness: 'full' | 'less'
  reducedMotion: boolean
  lessRain: boolean
  /** Whether the app is in front: nothing is drawn, and no time passes, while it is not. */
  active: boolean
  onStepDown: (tier: QualityTier) => void
  /** Hands the live stage out, or null while there is none. */
  onStage: (stage: FieldStage | null) => void
}

/**
 * The field behind everything. If the phone takes its graphics away it is built again on a fresh canvas; where it cannot be
 * drawn in 3D at all, a flat map stands in and the game plays the same.
 */
export function FieldView(props: FieldViewProps) {
  const { shot, insets, sign, tier, sharpness, reducedMotion, lessRain, active } = props
  const latest = useRef(props)
  latest.current = props
  const [flat, setFlat] = useState<FieldStage | null>(null)
  const { stage: solid, canvas } = useStageCanvas({
    build: (element, onLost) => new FieldStage(element, new World(element, { reducedMotion, lessRain, sharpness }), festival, { tier, onLost, onStepDown: next => latest.current.onStepDown(next) }),
    onStage: props.onStage,
  })
  const flatRef = useCallback((element: HTMLCanvasElement | null) => {
    if (!element)
      return
    const made = new FieldStage(element, new PlainField(element), festival, { tier: 'eco' })
    setFlat(made)
    latest.current.onStage(made)
    return () => {
      latest.current.onStage(null)
      setFlat(null)
      made.dispose()
    }
  }, [])
  const stage = solid ?? flat
  const picture = stage?.picture

  useEffect(() => stage?.setTier(tier), [stage, tier])
  useEffect(() => picture?.setOptions({ reducedMotion, lessRain }), [picture, reducedMotion, lessRain])
  useEffect(() => picture?.setInsets(insets), [picture, insets])
  useEffect(() => picture?.setSign(sign), [picture, sign])
  const shown = useRef<Shot | null>(null)
  useEffect(() => {
    // The first look is there at once; every other one glides.
    picture?.setShot(shot, shown.current === null)
    shown.current = shot
  }, [picture, shot])
  useEffect(() => {
    if (active)
      stage?.start()
    else
      stage?.stop()
  }, [stage, active])

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {canvas
        ? <canvas key={canvas.key} ref={canvas.ref} className="mf-field" data-testid="field-3d" />
        : <canvas ref={flatRef} className="mf-field" data-testid="field-flat" />}
    </div>
  )
}
