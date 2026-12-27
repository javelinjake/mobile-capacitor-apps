import type { QualityTier, RenderLoop } from '@ld/game'
import type { Beach, Tide } from '@ld/high-tide-core'
import type { Overlay } from '@/lib/drawing/overlay'
import type { View } from '@/lib/drawing/view'
import { createRenderLoop } from '@ld/game'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { BeachPainter, drawLess, pictureKind, preparePicture, watchPicture } from '@/lib/drawing/painter'
import { liftFor } from '@/lib/drawing/view'

/** More pixels than this cannot be seen, and an old phone cannot fill them sixty times a second. */
const SHARPEST = 2
/** Longer than this between pictures was a pause, and the sea does not jump to catch up. */
const LONGEST_GAP = 100

export interface BeachCanvasProps {
  beach: Beach
  view: View
  /** Tides that have been and gone here, which picks the castle. */
  goes: number
  /** Asked for just before every picture. */
  getTide: () => Tide
  /** How often to draw. `still`, unless told otherwise, draws once each time something here changes. */
  tier?: QualityTier
  /** The sea may ripple and the flag may fly while nothing is happening, where the picture is one that can. */
  isLively?: boolean
  /** Called before each picture, with the time since the last one. */
  onFrame?: (milliseconds: number) => void
  overlay?: Overlay
  hasOutline?: boolean
  /** How tall the panel over the bottom of it is now, if that is more than the room it was fitted to. */
  panel?: number
}

/** The beach itself, on a canvas the size of the screen. What it shows is said in words by whatever is over it. */
export function BeachCanvas({ beach, view, goes, getTide, tier = 'still', isLively = false, onFrame, overlay, hasOutline, panel = 0 }: BeachCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const loopRef = useRef<RenderLoop | null>(null)
  const picture = useSyncExternalStore(watchPicture, pictureKind)
  const isReady = picture !== undefined
  const painter = useMemo(() => new BeachPainter(beach, view, goes), [beach, view, goes])
  const latest = useRef({ painter, getTide, onFrame, overlay, hasOutline })
  const ratio = Math.min(SHARPEST, window.devicePixelRatio || 1)
  const wanted: QualityTier = tier === 'still' && isLively && picture === 'real' ? 'eco' : tier
  const wantedNow = useRef(wanted)

  useEffect(() => void preparePicture(), [])

  useEffect(() => {
    const canvas = canvasRef.current
    const pen = canvas?.getContext('2d', { alpha: false })
    if (!pen || !isReady)
      return
    let seconds = 0
    const loop = createRenderLoop({
      tier: wantedNow.current,
      render({ delta }) {
        const now = latest.current
        seconds += Math.min(LONGEST_GAP, delta) / 1000
        now.onFrame?.(delta)
        now.painter.paint(pen, now.getTide(), ratio, { overlay: now.overlay, hasOutline: now.hasOutline, seconds })
      },
      // A simpler picture first, even on a screen that asks for few. Only when that is no help are there fewer of them.
      pacing: { floor: 'still' },
      onStepDown(slower) {
        if (drawLess())
          loop.setTier(wantedNow.current)
        else if (slower === 'still')
          loop.setTier('eco')
      },
    })
    loopRef.current = loop
    loop.start()
    return () => loop.stop()
  }, [isReady, ratio])

  useEffect(() => {
    wantedNow.current = wanted
    loopRef.current?.setTier(wanted)
  }, [wanted])

  // Anything new to show is worth one more picture, whether or not it is moving.
  useEffect(() => {
    latest.current = { painter, getTide, onFrame, overlay, hasOutline }
    loopRef.current?.invalidate()
  })

  const lift = panel > 0 ? liftFor(view, beach.castle.y + beach.castle.r, panel) : 0
  return (
    <div className="lift absolute inset-0" style={{ transform: `translateY(${-lift}px)` }}>
      <canvas ref={canvasRef} aria-hidden="true" data-picture={picture} width={Math.round(view.width * ratio)} height={Math.round(view.height * ratio)} className={`absolute inset-0 transition-opacity duration-150 ${isReady ? '' : 'opacity-0'}`} style={{ width: view.width, height: view.height }} />
    </div>
  )
}
