import type { QualityTier, RenderLoop } from '@ld/game'
import type { Beach, Tide } from '@ld/high-tide-core'
import type { Overlay } from '@/lib/drawing/paint-beach'
import type { View } from '@/lib/drawing/view'
import { createRenderLoop } from '@ld/game'
import { useEffect, useMemo, useRef } from 'react'
import { BeachPainter } from '@/lib/drawing/paint-beach'
import { liftFor } from '@/lib/drawing/view'

/** More pixels than this cannot be seen, and an old phone cannot fill them sixty times a second. */
const SHARPEST = 2

export interface BeachCanvasProps {
  beach: Beach
  view: View
  /** Asked for just before every picture. */
  getTide: () => Tide
  /** How often to draw. `still`, unless told otherwise, draws once each time something here changes. */
  tier?: QualityTier
  /** Called before each picture, with the time since the last one. */
  onFrame?: (milliseconds: number) => void
  overlay?: Overlay
  hasOutline?: boolean
  /** How tall the panel over the bottom of it is now, if that is more than the room it was fitted to. */
  panel?: number
}

/** The beach itself, on a canvas the size of the screen. What it shows is said in words by whatever is over it. */
export function BeachCanvas({ beach, view, getTide, tier = 'still', onFrame, overlay, hasOutline, panel = 0 }: BeachCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const loopRef = useRef<RenderLoop | null>(null)
  const painter = useMemo(() => new BeachPainter(beach, view), [beach, view])
  const latest = useRef({ painter, getTide, onFrame, overlay, hasOutline })
  const ratio = Math.min(SHARPEST, window.devicePixelRatio || 1)

  useEffect(() => {
    const pen = canvasRef.current?.getContext('2d', { alpha: false })
    if (!pen)
      return
    const loop = createRenderLoop({
      tier: 'still',
      render({ delta }) {
        const now = latest.current
        now.onFrame?.(delta)
        now.painter.paint(pen, now.getTide(), ratio, { overlay: now.overlay, hasOutline: now.hasOutline })
      },
    })
    loopRef.current = loop
    loop.start()
    return () => loop.stop()
  }, [ratio])

  useEffect(() => loopRef.current?.setTier(tier), [tier])

  // Anything new to show is worth one more picture, whether or not it is moving.
  useEffect(() => {
    latest.current = { painter, getTide, onFrame, overlay, hasOutline }
    loopRef.current?.invalidate()
  })

  const lift = panel > 0 ? liftFor(view, beach.castle.y + beach.castle.r, panel) : 0
  return (
    <div className="lift absolute inset-0" style={{ transform: `translateY(${-lift}px)` }}>
      <canvas ref={canvasRef} aria-hidden="true" width={Math.round(view.width * ratio)} height={Math.round(view.height * ratio)} className="absolute inset-0" style={{ width: view.width, height: view.height }} />
    </div>
  )
}
