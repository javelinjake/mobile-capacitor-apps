import type { QualityTier } from '@ld/game'
import type { SceneState } from '@/lib/scene'
import { BALANCE } from '@ld/down-tools-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { canDraw, loadScene, Stage } from '@/lib/scene'

/** Times the scene is rebuilt after the phone takes the graphics away, before settling for the plain view. */
const MAX_REBUILDS = 4
/** A pause before rebuilding: straight after losing its graphics a phone often refuses new ones. */
const REBUILD_AFTER_MS = 400
/** A scene that has run this long is healthy again, and earlier losses are forgotten. */
const HEALTHY_AFTER_MS = 60_000

export interface HoleViewProps {
  scene: SceneState
  tier: QualityTier
  reducedMotion: boolean
  /** Whether the app is in front: nothing is drawn while it is not. */
  active: boolean
  onStepDown: (tier: QualityTier) => void
  /** Hands the live stage out, or null while there is none. */
  onStage: (stage: Stage | null) => void
  onBucket: () => void
}

/**
 * The hole, drawn with three.js. If the phone takes its graphics away the scene is built again on a fresh canvas and
 * carries on from the save; the digging itself never stops. Where it cannot be drawn at all a plain message stands in,
 * and the game plays the same.
 */
export function HoleView(props: HoleViewProps) {
  const { scene, tier, reducedMotion, active } = props
  const [stage, setStage] = useState<Stage | null>(null)
  const [canvasKey, setCanvasKey] = useState(0)
  const [failed, setFailed] = useState(() => !canDraw())
  const losses = useRef(0)
  // Callbacks change every render; the stage is built once and reads the latest through this.
  const latest = useRef(props)
  latest.current = props

  // The stage lives exactly as long as its canvas.
  const attach = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas)
      return
    let built: Stage | null = null
    let gone = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const lost = () => {
      if (gone)
        return
      setStage(null)
      latest.current.onStage(null)
      losses.current++
      if (timer)
        clearTimeout(timer)
      timer = setTimeout(() => losses.current > MAX_REBUILDS ? setFailed(true) : setCanvasKey(key => key + 1), REBUILD_AFTER_MS)
    }
    void loadScene().then((assets) => {
      if (gone)
        return
      const first = latest.current
      built = new Stage(canvas, {
        pieces: BALANCE.course.pieces,
        tier: first.tier,
        reducedMotion: first.reducedMotion,
        onStepDown: next => latest.current.onStepDown(next),
        onBucket: () => latest.current.onBucket(),
        onLost: lost,
      }, assets)
      built.set(first.scene)
      setStage(built)
      first.onStage(built)
      timer = setTimeout(() => {
        losses.current = 0
      }, HEALTHY_AFTER_MS)
    }).catch(lost)
    return () => {
      gone = true
      if (timer)
        clearTimeout(timer)
      latest.current.onStage(null)
      setStage(null)
      built?.dispose()
    }
  }, [])

  useEffect(() => stage?.setTier(tier), [stage, tier])
  useEffect(() => stage?.setReducedMotion(reducedMotion), [stage, reducedMotion])
  useEffect(() => stage?.set(scene), [stage, scene])
  useEffect(() => {
    if (active)
      stage?.start()
    else
      stage?.stop()
  }, [stage, active])

  if (failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center px-8 text-center" data-testid="no-picture">
        <p className="text-lg text-base-content/80">This phone can't draw the hole, but it is still being dug. Keep tapping.</p>
      </div>
    )
  }
  return (
    <>
      <canvas key={canvasKey} ref={attach} className="absolute inset-0 block size-full" data-testid="hole" data-drawn={stage !== null} aria-hidden="true" />
      {stage ? null : <p className="absolute inset-0 flex items-center justify-center text-2xl font-extrabold text-primary" role="status">Finding a spade</p>}
    </>
  )
}
