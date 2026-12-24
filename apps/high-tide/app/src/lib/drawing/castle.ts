import type { Palette } from './palette'
import { KEEP_FALLS, towersStanding } from '@ld/high-tide-core'

/*
 * The castle from above, as it is on the design boards: drawn at twice its size and halved, so a castle 44 units in
 * radius comes out at a scale of 1/2.
 */
const DRAWN_AT = 88
const TOWERS = [{ x: -62, y: -54 }, { x: 62, y: -54 }, { x: -62, y: 52 }, { x: 62, y: 52 }]
/** The towers fall in this order: the ones at the back first, and the last is the one on the left that faces the sea. */
const FALLS = [3, 2, 1, 0]
const HEAPS = [
  'M-88 -36Q-76 -62 -58 -60Q-38 -54 -36 -34Q-62 -24 -88 -36Z',
  'M36 -36Q48 -62 66 -60Q86 -54 88 -34Q62 -24 36 -36Z',
  'M-88 70Q-76 44 -58 46Q-38 52 -36 72Q-62 82 -88 70Z',
  'M36 70Q48 44 66 46Q86 52 88 72Q62 82 36 70Z',
]
const LUMP = { under: 'M-60 40Q-50 -10 -10 -16Q40 -20 58 40Q0 66 -60 40Z', top: 'M-36 26Q-20 0 4 0Q30 2 40 28Q0 40 -36 26Z' }

type Pen = CanvasRenderingContext2D

function disc(pen: Pen, x: number, y: number, r: number, colour: string) {
  pen.fillStyle = colour
  pen.beginPath()
  pen.arc(x, y, r, 0, Math.PI * 2)
  pen.fill()
}

function slab(pen: Pen, x: number, y: number, width: number, height: number, r: number, colour: string) {
  pen.fillStyle = colour
  pen.beginPath()
  pen.roundRect(x, y, width, height, r)
  pen.fill()
}

const BATTLEMENTS = 8

/** One round tower, looked down on: a ring with bites out of it. */
function drawTower(pen: Pen, { x, y }: { x: number, y: number }, r: number, colours: Palette) {
  disc(pen, x + 4, y + 7, r, colours['castle-shade'])
  disc(pen, x, y, r, colours['castle-side'])
  disc(pen, x, y - 3, r, colours.castle)
  pen.fillStyle = colours['castle-side']
  for (let index = 0; index < BATTLEMENTS; index++) {
    pen.save()
    pen.translate(x, y - 3)
    pen.rotate((index + 0.5) * Math.PI * 2 / BATTLEMENTS)
    pen.fillRect(r * 0.72, -r * 0.14, r * 0.4, r * 0.28)
    pen.restore()
  }
  disc(pen, x, y - 3, r * 0.62, colours['castle-shade'])
  disc(pen, x, y - 1, r * 0.56, colours['castle-side'])
}

function drawFlag(pen: Pen, isUp: boolean, colours: Palette) {
  pen.strokeStyle = colours.pole
  pen.lineWidth = 6
  pen.lineCap = 'round'
  pen.stroke(new Path2D(isUp ? 'M0 -6V-74' : 'M10 14L36 -30'))
  pen.fillStyle = colours.flag
  pen.fill(new Path2D(isUp ? 'M2 -74L44 -60L2 -46Z' : 'M36 -30L66 0L26 -4Z'))
}

/** The castle with this much of it left. */
export function drawCastle(pen: Pen, castle: { x: number, y: number, r: number }, left: number, colours: Palette) {
  const isStanding = left > KEEP_FALLS
  pen.save()
  pen.translate(castle.x, castle.y)
  pen.scale(castle.r / DRAWN_AT, castle.r / DRAWN_AT)
  pen.fillStyle = colours['castle-ground']
  pen.beginPath()
  pen.ellipse(4, 10, 104, 86, 0, 0, Math.PI * 2)
  pen.fill()
  if (isStanding) {
    slab(pen, -62, -50, 124, 106, 8, colours['castle-side'])
    slab(pen, -62, -56, 124, 106, 8, colours.castle)
    slab(pen, -44, -38, 88, 70, 6, colours['castle-yard'])
  }
  else {
    pen.fillStyle = colours['castle-heap']
    pen.fill(new Path2D(LUMP.under))
    pen.fillStyle = colours.castle
    pen.fill(new Path2D(LUMP.top))
  }
  towersStanding(left).forEach((isUp, index) => {
    const place = FALLS[index]!
    if (isUp) {
      drawTower(pen, TOWERS[place]!, 26, colours)
      return
    }
    pen.fillStyle = colours['castle-heap']
    pen.fill(new Path2D(HEAPS[place]))
  })
  if (isStanding)
    drawTower(pen, { x: 0, y: -4 }, 36, colours)
  drawFlag(pen, isStanding, colours)
  pen.restore()
}
