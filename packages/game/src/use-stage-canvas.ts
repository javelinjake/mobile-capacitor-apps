import { useCallback, useRef, useState } from 'react'
import { canDraw3d } from './can-draw-3d'

/** Times the stage is rebuilt after the phone takes the graphics away, before settling for the plain view. */
const MAX_REBUILDS = 4
/** A pause before rebuilding: straight after losing its graphics a phone often refuses new ones. */
const REBUILD_AFTER_MS = 400
/** A stage that has run this long is healthy again, and earlier losses are forgotten. */
const HEALTHY_AFTER_MS = 60_000

export interface StageCanvasOptions<Stage extends { dispose: () => void }> {
  /** Makes the stage on a new canvas. It must call `lost` if the phone takes its graphics away, and then stop. */
  build: (canvas: HTMLCanvasElement, lost: () => void) => Stage
  /** Hands the live stage out, or null while there is none. */
  onStage?: (stage: Stage | null) => void
}

export interface StageCanvas<Stage> {
  stage: Stage | null
  /** Spread on to the `<canvas>`: `<canvas key={canvas.key} ref={canvas.ref} />`. Null where it cannot be drawn at all. */
  canvas: { key: number, ref: (canvas: HTMLCanvasElement | null) => (() => void) | undefined } | null
}

/**
 * Keeps a 3D stage (three.js or any WebGL) alive for exactly as long as its canvas. If the phone takes the graphics away,
 * or the stage cannot be built, it is built again on a fresh canvas a moment later, a few times; then `canvas` is null and
 * the screen draws something plain instead. The game itself never stops: the new stage picks up whatever it is told next.
 */
export function useStageCanvas<Stage extends { dispose: () => void }>(options: StageCanvasOptions<Stage>): StageCanvas<Stage> {
  const [stage, setStage] = useState<Stage | null>(null)
  const [key, setKey] = useState(0)
  const [failed, setFailed] = useState(() => !canDraw3d())
  const losses = useRef(0)
  // Callbacks change every render; the stage is built once and reads the latest through this.
  const latest = useRef(options)
  latest.current = options

  const ref = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas)
      return
    let built: Stage | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    const lost = () => {
      setStage(null)
      latest.current.onStage?.(null)
      losses.current++
      if (timer)
        clearTimeout(timer)
      timer = setTimeout(() => losses.current > MAX_REBUILDS ? setFailed(true) : setKey(last => last + 1), REBUILD_AFTER_MS)
    }
    try {
      built = latest.current.build(canvas, lost)
      setStage(built)
      latest.current.onStage?.(built)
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

  return { stage, canvas: failed ? null : { key, ref } }
}
