import type { BeachPlan, Scoop, Tide } from '@ld/high-tide-core'
import type { Palette } from './palette'
import type { View } from './view'
import type { CastleLook } from '@/lib/castle/look'
import { ACROSS, DOWN } from '@ld/high-tide-core'
import { topOf } from '@/lib/castle/look'
import { smoothPath, traceContours } from './flat/contours'
import { paletteFor } from './palette'
import { TILT } from './tilt'
import { marginFor } from './view'

type Pen = CanvasRenderingContext2D

/** What can be laid over the beach while it is being dug. */
export interface Overlay {
  /** The scoop under the finger, and the ring that shows how long it can be. */
  live?: Scoop
  ring?: { x: number, y: number, r: number }
  /** A place on a keyboard or in tap mode. */
  spade?: { x: number, y: number }
}

export interface OverlayOptions {
  beach: BeachPlan
  view: View
  tide: Tide
  /** How many pixels the canvas has for each one on the page. */
  ratio: number
  looks: readonly CastleLook[]
  /** How far each castle's keep has fallen, 0 to 1. */
  fallen: readonly number[]
  seconds?: number
  overlay?: Overlay
  hasOutline?: boolean
}

/** Height or depth, either way, that counts as built. */
const BUILT = 0.2

function edge(pen: Pen, path: Path2D, colour: string) {
  pen.strokeStyle = colour
  pen.lineWidth = 3
  pen.lineJoin = 'round'
  pen.stroke(path)
}

/** Dark edges round every wall and channel, for anybody who finds sand on sand hard to see. */
function paintOutlines(pen: Pen, { sand }: Tide, view: View, colour: string) {
  const margin = marginFor(view, 'nothing')
  for (const way of [1, -1])
    edge(pen, smoothPath(traceContours({ values: Float32Array.from(sand, height => height * way), columns: ACROSS, rows: DOWN }, BUILT, margin)), colour)
}

/** On the keep while there is one, and leaning over on what is left when there is not. */
export function paintFlag(pen: Pen, { x, y, r }: { x: number, y: number, r: number }, look: CastleLook, fallen: number, seconds: number, colours: Palette) {
  const top = topOf(look)
  const tall = r * 0.62
  const up = top.height * r * (1 - fallen * 0.9)
  pen.save()
  pen.translate(x + top.x * r + fallen * r * 0.12, y + top.y * r - up * TILT)
  pen.rotate(fallen * 0.95)
  pen.lineCap = 'round'
  pen.strokeStyle = colours.pole
  pen.lineWidth = r * 0.05
  pen.beginPath()
  pen.moveTo(0, r * 0.04)
  pen.lineTo(0, -tall)
  pen.stroke()

  // The cloth, in strips, each blown about a little later than the one before it.
  const long = r * 0.46
  const deep = r * 0.27
  const [STRIPS, FOLDS] = [9, 24]
  const limp = 1 - fallen * 0.75
  const wave = (part: number) => Math.sin(part * 5.2 - seconds * 6) * r * 0.035 * part * limp + part * part * r * 0.08 * (1 - limp)
  const depthAt = (part: number) => look.flag.shape === 'pennant' ? 1 - part : 1
  const outline = [
    ...Array.from({ length: STRIPS + 1 }, (_, index) => {
      const part = index / STRIPS
      return [part * long, -tall + wave(part) + (1 - depthAt(part)) * deep / 2] as const
    }),
    ...(look.flag.shape === 'swallowtail' ? [[long * 0.72, -tall + wave(0.72) + deep / 2] as const] : []),
    ...Array.from({ length: STRIPS + 1 }, (_, index) => {
      const part = 1 - index / STRIPS
      return [part * long, -tall + wave(part) + deep - (1 - depthAt(part)) * deep / 2] as const
    }),
  ]
  const cloth = new Path2D()
  outline.forEach(([across, down], index) => index ? cloth.lineTo(across, down) : cloth.moveTo(across, down))
  cloth.closePath()
  pen.fillStyle = colours[look.flag.colour]
  pen.fill(cloth)
  // Folds: lighter where it blows towards the sun, darker where it turns away.
  pen.clip(cloth)
  for (let fold = 0; fold < FOLDS; fold++) {
    const light = Math.cos((fold + 0.5) / FOLDS * 5.2 - seconds * 6) * limp
    pen.fillStyle = light > 0 ? colours.foam : colours.line
    pen.globalAlpha = Math.abs(light) * 0.22
    pen.fillRect(fold / FOLDS * long, -tall - deep, long / FOLDS, deep * 3)
  }
  pen.restore()
}

function paintSpade(pen: Pen, { live, ring, spade }: Overlay, colours: { pile: string, dig: string, line: string }) {
  pen.lineCap = 'round'
  if (live) {
    pen.globalAlpha = 0.72
    pen.strokeStyle = live.dig ? colours.dig : colours.pile
    pen.lineWidth = 32
    pen.beginPath()
    pen.moveTo(live.x1, live.y1)
    // A line to where it starts is not drawn at all, so a tap goes a hair further.
    pen.lineTo(live.x2 + 0.01, live.y2)
    pen.stroke()
    pen.globalAlpha = 1
  }
  pen.strokeStyle = colours.line
  if (ring) {
    pen.lineWidth = 3
    pen.setLineDash([5, 7])
    pen.beginPath()
    pen.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2)
    pen.stroke()
    pen.setLineDash([])
  }
  if (spade) {
    pen.lineWidth = 4
    pen.beginPath()
    pen.arc(spade.x, spade.y, 14, 0, Math.PI * 2)
    pen.moveTo(spade.x - 22, spade.y)
    pen.lineTo(spade.x + 22, spade.y)
    pen.moveTo(spade.x, spade.y - 22)
    pen.lineTo(spade.x, spade.y + 22)
    pen.stroke()
  }
}

/** What goes over either picture: the outlines, the flags and the spade. All of it stays sharp however the rest is drawn. */
export function paintOverlay(pen: Pen, { beach, view, tide, ratio, looks, fallen, seconds = tide.step / 60, overlay = {}, hasOutline = false }: OverlayOptions) {
  const colours = paletteFor(beach.isNight)
  const { scale, left, top } = view
  pen.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * left, ratio * top)
  if (hasOutline)
    paintOutlines(pen, tide, view, colours.line)
  tide.castles.forEach(({ castle }, index) => paintFlag(pen, castle, looks[index]!, fallen[index]!, seconds, colours))
  paintSpade(pen, overlay, { pile: colours['scoop-pile'], dig: colours['scoop-dig'], line: colours.line })
}
