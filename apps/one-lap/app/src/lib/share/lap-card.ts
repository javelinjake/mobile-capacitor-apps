import type { Point } from '@ld/one-lap-core'
import { mapLines } from '@/lib/track-map'

/** Everything on the picture of a lap. */
export interface LapCard {
  track: string
  /** `One Lap, Thursday 24 December` */
  about: string
  points: readonly Point[]
  time: string
  name: string
  /** `1st of 7`, or nothing for somebody with no mates in here yet. */
  place: string
}

export const CARD = { width: 334, height: 500 }
const SCALE = 3
const EDGE = 22
const STRIP = 126
const ROAD = 18
/** The stripes blown across the sand: how far apart they are, how thick, and how far each drops across the picture. */
const STRIPES = { apart: 160, thick: 80, drop: 180 }

type Pen = CanvasRenderingContext2D

/** From the theme, so the picture is painted out of the same tins as the game. */
const colour = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()

function words(pen: Pen, size: number, weight: number) {
  pen.font = `${weight} ${size}px "Saira", sans-serif`
}
function figures(pen: Pen, size: number) {
  pen.font = `800 ${size}px "Saira Extra Condensed", "Arial Narrow", sans-serif`
}

/** The biggest of these figures that fits. */
function fitFigures(pen: Pen, text: string, size: number, width: number) {
  figures(pen, size)
  const wide = pen.measureText(text).width
  if (wide > width)
    figures(pen, Math.floor(size * width / wide))
}

function paintSand(pen: Pen) {
  const { width, height } = CARD
  pen.fillStyle = colour('sand')
  pen.fillRect(0, 0, width, height)
  pen.fillStyle = colour('sand-stripe')
  for (let top = STRIPES.apart / 4 - STRIPES.drop - STRIPES.apart; top < height; top += STRIPES.apart)
    pen.fill(new Path2D(`M0 ${top}L${width} ${top + STRIPES.drop}V${top + STRIPES.drop + STRIPES.thick}L0 ${top + STRIPES.thick}Z`))
}

function paintTrack(pen: Pen, points: readonly Point[]) {
  const { road, start } = mapLines(points, 270, 262, ROAD)
  const line = new Path2D(road)
  pen.save()
  pen.translate(32, 98)
  pen.lineJoin = 'round'
  for (const [width, name] of [[ROAD, 'paper'], [ROAD - 4, 'tarmac']] as const) {
    pen.lineWidth = width
    pen.strokeStyle = colour(name)
    pen.stroke(line)
  }
  pen.lineWidth = 4.8
  pen.strokeStyle = colour('you')
  pen.stroke(new Path2D(start))
  pen.restore()
}

function paintResult(pen: Pen, { time, name, place }: LapCard) {
  const { width, height } = CARD
  const middle = height - STRIP / 2
  pen.fillStyle = colour('tarmac')
  pen.fillRect(0, height - STRIP, width, STRIP)
  pen.fillStyle = colour('you')
  pen.textBaseline = 'middle'
  figures(pen, 76)
  pen.fillText(time, EDGE, middle + 3)
  const room = width - EDGE * 2 - pen.measureText(time).width - 12
  pen.fillStyle = colour('paper')
  pen.textAlign = 'right'
  words(pen, 20, 700)
  pen.fillText(name, width - EDGE, place ? middle - 13 : middle, room)
  words(pen, 17, 500)
  pen.fillText(place, width - EDGE, middle + 13, room)
}

/** Draws the picture of a lap and gives it back as a PNG. */
export async function drawLapCard(card: LapCard): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD.width * SCALE
  canvas.height = CARD.height * SCALE
  const pen = canvas.getContext('2d')
  if (!pen)
    throw new Error('This phone cannot draw the picture')
  // A canvas does not wait for a font the way the page does.
  await Promise.all(['800 76px "Saira Extra Condensed"', '500 17px "Saira"', '600 16px "Saira"', '700 20px "Saira"'].map(font => document.fonts.load(font)))
  pen.scale(SCALE, SCALE)

  paintSand(pen)
  paintTrack(pen, card.points)
  pen.fillStyle = colour('tarmac')
  fitFigures(pen, card.track, 42, CARD.width - EDGE * 2)
  pen.fillText(card.track, EDGE, 56)
  words(pen, 16, 600)
  pen.fillText(card.about, EDGE, 80, CARD.width - EDGE * 2)
  paintResult(pen, card)

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('The picture came out empty'))), 'image/png')
  })
}
