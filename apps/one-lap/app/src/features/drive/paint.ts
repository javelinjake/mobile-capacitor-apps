import type { Loop, Place, Point } from '@ld/one-lap-core'
import type { Ghost } from './line-up'
import type { View } from '@/lib/settings'
import { colourOf, GOLD_WING, HALF_WIDTH } from '@ld/one-lap-core'

// Draws the road, the cars and the little map. The same sums as the prototype everyone tried, in the theme's colours.

type Pen = CanvasRenderingContext2D

const THEME = ['sand', 'sand-stripe', 'sand-shadow', 'tarmac', 'paper', 'skid', 'tyre', 'you', 'kerb', 'kerb-gap', 'pace-car', 'pace-car-wing'] as const
export type Paints = Record<typeof THEME[number], string>

/** The theme's colours, read once a lap: asking on every frame is slow. */
export function readPaints(): Paints {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(THEME.map(name => [name, style.getPropertyValue(`--color-${name}`).trim()])) as Paints
}

export interface PaintedCar {
  place: Place
  colour: Ghost['colour']
  hasGoldWing: boolean
  /** Solid for you, and see-through for a ghost. */
  opacity: number
  /** A name tag, for a mate. */
  tag?: string
}

/** A track, ready to draw. */
export interface Road {
  path: Path2D
  points: Loop['points']
  /** The middle of it, and how far across it is the longer way. */
  middle: Point
  across: number
}

export interface Scene {
  road: Road
  marks: readonly Point[]
  /** Yours, and last: it is drawn over the others. */
  car: PaintedCar & { vx: number, vy: number }
  ghosts: readonly PaintedCar[]
  view: View
  /** The way the picture is turned, in radians. It follows the car's nose a moment behind. */
  turned: number
}

/** The screen the numbers below were drawn for. */
const DESIGNED_FOR = 390
const ZOOM = 0.95
/** Stripes in the sand: one this deep, then a gap the same. */
const STRIPE = 58
/** How far from the car anything can still be on the screen. */
const SEEN = 760
const CAR_SIZE = 0.85
const MAP = { size: 82, edge: 10, room: 7 }
/** Closer than this and a name would sit on your own car. */
const TOO_CLOSE = 51

export function roadOf({ points }: Loop): Road {
  const path = new Path2D()
  points.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)))
  path.closePath()
  const xs = points.map(point => point[0])
  const ys = points.map(point => point[1])
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return { path, points, middle: [(left + right) / 2, (top + bottom) / 2], across: Math.max(right - left, bottom - top) }
}

const angleOf = ({ hx, hy }: Pick<Place, 'hx' | 'hy'>) => Math.atan2(hy, hx)

/** Turns the picture a little of the way towards the car's nose, the short way round. */
export function turnTowards(turned: number, place: Place, seconds: number): number {
  let left = angleOf(place) - turned
  while (left > Math.PI)
    left -= 2 * Math.PI
  while (left < -Math.PI)
    left += 2 * Math.PI
  return turned + left * Math.min(1, seconds * 7)
}

function paintSand(pen: Pen, paints: Paints, { place: { x, y } }: PaintedCar) {
  pen.fillStyle = paints['sand-stripe']
  for (let top = Math.floor((y - SEEN) / (STRIPE * 2)) * STRIPE * 2; top < y + SEEN; top += STRIPE * 2)
    pen.fillRect(x - SEEN, top, SEEN * 2, STRIPE)
}

function paintRoad(pen: Pen, paints: Paints, { road: { path, points }, marks }: Scene) {
  pen.lineJoin = 'round'
  pen.save()
  pen.translate(5, 9)
  pen.strokeStyle = paints['sand-shadow']
  pen.lineWidth = 55
  pen.stroke(path)
  pen.restore()

  pen.lineWidth = 54
  pen.strokeStyle = paints['kerb-gap']
  pen.stroke(path)
  pen.strokeStyle = paints.kerb
  pen.setLineDash([14, 14])
  pen.stroke(path)
  pen.setLineDash([])
  pen.lineWidth = 43
  pen.strokeStyle = paints.tarmac
  pen.stroke(path)

  pen.fillStyle = paints.skid
  pen.beginPath()
  for (const [x, y] of marks) {
    pen.moveTo(x + 4, y)
    pen.arc(x, y, 4, 0, 7)
  }
  pen.fill()

  const [ax, ay] = points[0]!
  const [bx, by] = points[3]!
  const length = Math.hypot(bx - ax, by - ay)
  const [outX, outY] = [-(by - ay) / length * HALF_WIDTH, (bx - ax) / length * HALF_WIDTH]
  pen.strokeStyle = paints.paper
  pen.lineWidth = 9
  pen.setLineDash([6, 6])
  pen.beginPath()
  pen.moveTo(ax - outX, ay - outY)
  pen.lineTo(ax + outX, ay + outY)
  pen.stroke()
  pen.setLineDash([])
}

function paintCar(pen: Pen, paints: Paints, { place, colour, hasGoldWing, opacity }: PaintedCar) {
  const { body, trim } = colour === 'pace-car' ? { body: paints['pace-car'], trim: paints['pace-car-wing'] } : colourOf(colour)
  pen.save()
  pen.translate(place.x, place.y)
  pen.rotate(angleOf(place) + Math.PI / 2)
  pen.scale(CAR_SIZE, CAR_SIZE)
  pen.globalAlpha = opacity
  pen.fillStyle = paints.tyre
  for (const [x, y, wide, long] of [[-11, -13, 5, 9], [6, -13, 5, 9], [-12, 7, 6, 11], [6, 7, 6, 11]] as const)
    pen.fillRect(x, y, wide, long)
  pen.fillStyle = body
  pen.beginPath()
  pen.moveTo(-3, -22)
  pen.lineTo(3, -22)
  pen.lineTo(6, 2)
  pen.lineTo(6, 18)
  pen.lineTo(-6, 18)
  pen.lineTo(-6, 2)
  pen.fill()
  pen.fillStyle = trim
  pen.fillRect(-10, -22, 20, 4)
  pen.fillStyle = hasGoldWing ? GOLD_WING : trim
  pen.fillRect(-9, 16, 18, 5)
  pen.fillStyle = paints.tarmac
  pen.beginPath()
  pen.arc(0, 2, 3, 0, 7)
  pen.fill()
  pen.restore()
}

/** Names go on top of everything, the right way up and never on top of you. */
function paintTags(pen: Pen, paints: Paints, { ghosts, car }: Scene, world: DOMMatrix, dpr: number, width: number, height: number) {
  pen.font = '700 15px "Saira", Arial, sans-serif'
  pen.textBaseline = 'middle'
  for (const { place: { x, y }, tag } of ghosts) {
    if (!tag || Math.hypot(x - car.place.x, y - car.place.y) < TOO_CLOSE)
      continue
    const left = (world.a * x + world.c * y + world.e) / dpr + 18
    const middle = (world.b * x + world.d * y + world.f) / dpr
    if (left < -20 || left > width || middle < 0 || middle > height)
      continue
    pen.fillStyle = paints.paper
    pen.beginPath()
    pen.roundRect(left, middle - 12, pen.measureText(tag).width + 14, 24, 6)
    pen.fill()
    pen.fillStyle = paints.tarmac
    pen.fillText(tag, left + 7, middle + 1)
  }
}

/** The whole track, small, in the corner, with you on it. */
function paintMap(pen: Pen, paints: Paints, { road: { path, middle, across }, car }: Scene, width: number) {
  const scale = (MAP.size - MAP.room * 2) / across
  pen.save()
  pen.translate(width - MAP.size - MAP.edge, MAP.edge)
  pen.fillStyle = paints.tarmac
  pen.beginPath()
  pen.roundRect(0, 0, MAP.size, MAP.size, 8)
  pen.fill()
  pen.globalAlpha = 1
  pen.translate(MAP.size / 2, MAP.size / 2)
  pen.scale(scale, scale)
  pen.translate(-middle[0], -middle[1])
  pen.strokeStyle = paints.paper
  pen.lineWidth = 3.4 / scale
  pen.stroke(path)
  pen.fillStyle = paints.you
  pen.beginPath()
  pen.arc(car.place.x, car.place.y, 6 / scale, 0, 7)
  pen.fill()
  pen.restore()
}

/** One frame. `width` and `height` are in page pixels, and `dpr` is how many of the screen's go in one. */
export function paintScene(pen: Pen, paints: Paints, scene: Scene, width: number, height: number, dpr: number, hasMap = true) {
  const { car, ghosts, view, turned } = scene
  pen.setTransform(dpr, 0, 0, dpr, 0, 0)
  pen.fillStyle = paints.sand
  pen.fillRect(0, 0, width, height)

  const zoom = width / DESIGNED_FOR * ZOOM
  pen.save()
  if (view === 'turning') {
    pen.translate(width / 2, height * 0.7)
    pen.rotate(-Math.PI / 2 - turned)
  }
  else {
    // North stays at the top, and the car sits back from the way it is going so there is more road ahead of it.
    pen.translate(width / 2 - car.vx * 0.35, height / 2 - car.vy * 0.4)
  }
  pen.scale(zoom, zoom)
  pen.translate(-car.place.x, -car.place.y)
  paintSand(pen, paints, car)
  paintRoad(pen, paints, scene)
  for (const ghost of ghosts)
    paintCar(pen, paints, ghost)
  paintCar(pen, paints, car)
  const world = pen.getTransform()
  pen.restore()

  paintTags(pen, paints, scene, world, dpr, width, height)
  if (hasMap)
    paintMap(pen, paints, scene, width)
}
