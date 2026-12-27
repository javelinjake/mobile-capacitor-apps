import type { Round } from '@ld/high-tide-core'
import type { Palette } from '../palette'
import type { CastleLook, Tower } from '@/lib/castle/look'
import { KEEP_FALLS, towersStanding } from '@ld/high-tide-core'
import { SPIRES } from '@/lib/castle/look'
import { TILT } from '../tilt'

type Pen = CanvasRenderingContext2D
const FULL = Math.PI * 2

/** The outline of a tower from above, so far up it. */
function outline({ x, y, r, shape, turn }: Tower, up: number, size = 1): Path2D {
  const path = new Path2D()
  if (shape === 'round') {
    path.arc(x, y - up * TILT, r * size, 0, FULL)
    return path
  }
  const corners = shape === 'square' ? 4 : 6
  const out = shape === 'square' ? 1.24 : 1.08
  for (let corner = 0; corner < corners; corner++) {
    const angle = turn + (corner + (shape === 'square' ? 0.5 : 0)) / corners * FULL
    path.lineTo(x + Math.cos(angle) * r * size * out, y - up * TILT + Math.sin(angle) * r * size * out)
  }
  path.closePath()
  return path
}

function drawTower(pen: Pen, tower: Tower, colours: Palette) {
  const { x, y, r, height, top } = tower
  // Up its side, a slice at a time: a shape swept up the screen, whatever the shape is.
  const isDripped = top === 'drips'
  const slices = 14
  for (let slice = 0; slice <= slices; slice++) {
    const part = slice / slices
    const size = isDripped ? 1 - part * 0.86 : 1.1 - part * 0.1
    pen.fillStyle = isDripped && slice % 4 > 1 ? colours.castle : colours['castle-side']
    pen.fill(outline(tower, height * part, size))
  }
  const up = height * TILT
  if (isDripped)
    return
  pen.fillStyle = colours.castle
  pen.fill(outline(tower, height + 0.02))
  if (top === 'cone' || top === 'dome') {
    const spire = r * SPIRES[top] * TILT
    pen.fillStyle = colours['castle-yard']
    pen.beginPath()
    pen.moveTo(x - r * 0.9, y - up)
    if (top === 'cone')
      pen.lineTo(x, y - up - spire - r * 0.4)
    else
      pen.bezierCurveTo(x - r * 0.9, y - up - spire * 2.4, x + r * 0.9, y - up - spire * 2.4, x + r * 0.9, y - up)
    pen.lineTo(x + r * 0.9, y - up)
    pen.ellipse(x, y - up, r * 0.9, r * 0.75, 0, 0, Math.PI)
    pen.fill()
    return
  }
  pen.fillStyle = colours['castle-side']
  pen.fill(outline(tower, height, 0.62))
  if (top === 'battlements') {
    pen.strokeStyle = colours['castle-side']
    pen.lineWidth = r * 0.26
    pen.lineCap = 'butt'
    pen.beginPath()
    for (let bite = 0; bite < 8; bite++) {
      const angle = tower.turn + (bite + 0.5) / 8 * FULL
      pen.moveTo(x + Math.cos(angle) * r * 0.6, y - up + Math.sin(angle) * r * 0.6)
      pen.lineTo(x + Math.cos(angle) * r * 1.01, y - up + Math.sin(angle) * r * 1.01)
    }
    pen.stroke()
    pen.fillStyle = colours['castle-yard']
    pen.fill(outline(tower, height - 0.03, 0.54))
  }
}

function drawHeap(pen: Pen, { x, y, r }: Tower, colours: Palette) {
  for (const [size, up, colour] of [[1.5, 0, colours['castle-heap']], [0.9, 0.35, colours.castle]] as const) {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(x, y - r * up, r * size, r * size * 0.62, 0, 0, FULL)
    pen.fill()
  }
}

/** The castle with this much of it left, from the plan it was built to. */
export function drawCastle(pen: Pen, castle: Round, left: number, look: CastleLook, colours: Palette) {
  const isStanding = left > KEEP_FALLS
  const standing = towersStanding(left)
  const isUp = (index: number) => index < 0 ? isStanding : standing[index]!
  pen.save()
  pen.translate(castle.x, castle.y)
  pen.scale(castle.r, castle.r)
  pen.fillStyle = colours['castle-ground']
  pen.beginPath()
  pen.ellipse(0.03, 0.06, 1.12, 1.02, 0, 0, FULL)
  pen.fill()
  pen.lineCap = 'round'
  for (const { between, from, to, width, height } of look.curtains) {
    const up = between.every(isUp) ? height : height * 0.2
    for (const [rise, colour] of [[0, colours['castle-side']], [up / 2, colours['castle-side']], [up, colours.castle]] as const) {
      pen.strokeStyle = colour
      pen.lineWidth = width * 1.1
      pen.beginPath()
      pen.moveTo(from.x, from.y - rise * TILT)
      pen.lineTo(to.x, to.y - rise * TILT)
      pen.stroke()
    }
  }
  // From the back of the screen to the front, so each stands before the one behind it.
  const parts = [...look.towers.map((tower, index) => ({ tower, index })), ...look.keep.map(tower => ({ tower, index: -1 }))]
  parts.sort((a, b) => (a.index < 0 && b.index < 0 ? 0 : a.tower.y - b.tower.y))
  for (const { tower, index } of parts) {
    if (isUp(index))
      drawTower(pen, tower, colours)
    else
      drawHeap(pen, tower, colours)
  }
  pen.fillStyle = colours['castle-shade']
  for (const { on, x, y, halfWidth, bottom, top } of look.openings) {
    if (!isUp(on))
      continue
    const [foot, head] = [y - bottom * TILT, y - top * TILT]
    pen.beginPath()
    pen.moveTo(x - halfWidth, foot)
    pen.lineTo(x - halfWidth, head + halfWidth * 0.6)
    pen.quadraticCurveTo(x, head - halfWidth * 0.6, x + halfWidth, head + halfWidth * 0.6)
    pen.lineTo(x + halfWidth, foot)
    pen.fill()
  }
  pen.restore()
}
