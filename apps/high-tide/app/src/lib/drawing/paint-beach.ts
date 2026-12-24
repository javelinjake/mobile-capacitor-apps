import type { BeachPlan, Round, Scoop, Tide } from '@ld/high-tide-core'
import type { Field, Margin } from './contours'
import type { Colour, Palette } from './palette'
import type { View } from './view'
import { ACROSS, DOWN, LONG, SEA, shapeSand, SHORE, WIDE } from '@ld/high-tide-core'
import { createRng } from '@ld/utils/random/rng'
import { drawCastle } from './castle'
import { smoothPath, traceContours } from './contours'
import { paletteFor } from './palette'
import { drawRocks } from './rocks'
import { marginFor } from './view'

/** Depths where the water changes colour. The first is a film, with a white edge round it. */
const DEPTHS = { thin: 0.018, shallow: 0.13, middle: 0.62, deep: 1.25 }
const WALL = { side: 0.2, light: 0.85 }
const CHANNEL = { edge: 0.22, floor: 0.62 }
/** Rises and dips in the ground itself. */
const GROUND = { rise: 0.22, dip: 0.22, hollow: 0.5 }
/** Sand goes dark where water has been, then dries out in about nine seconds. */
const DRIES = 1 / 550
const DAMP = 0.35

const CRESTS = 'M214 100Q234 92 254 100M70 114Q90 106 110 114M306 116Q324 108 342 116'
const SPECKS = 1050
/** How far past the sides the sand has specks on it, which is as wide as an iPad needs. */
const SPECKS_PAST = 660

type Pen = CanvasRenderingContext2D

/** What can be laid over the beach while it is being dug. */
export interface Overlay {
  /** The scoop under the finger, and the ring that shows how long it can be. */
  live?: Scoop
  ring?: { x: number, y: number, r: number }
  /** A place on a keyboard or in tap mode. */
  spade?: { x: number, y: number }
}

/** Dots of darker sand, the same ones every time. */
function specks(): Path2D {
  const rng = createRng('specks')
  const path = new Path2D()
  for (let index = 0; index < SPECKS; index++)
    path.rect(rng.int(-SPECKS_PAST, WIDE + SPECKS_PAST), rng.int(SHORE, LONG + 360), 3, 3)
  return path
}
let speckPath: Path2D | undefined

/** A round pool for each of these, `size` times as big across as they are. */
function pools(places: readonly Round[], size: number): Path2D {
  const path = new Path2D()
  for (const { x, y, r } of places) {
    path.moveTo(x + r * size, y)
    path.ellipse(x, y, r * size, r * size * 0.62, 0, 0, Math.PI * 2)
  }
  return path
}

const grid = (values: ArrayLike<number>): Field => ({ values, columns: ACROSS, rows: DOWN })

/** Paints one beach, over and over as its tide comes in. It only looks: nothing here can change how the water goes. */
export class BeachPainter {
  readonly #colours: Palette
  readonly #rise: Path2D
  readonly #dip: Path2D
  readonly #hollow: Path2D
  /** Where a river comes up, so nobody is surprised by it. */
  readonly #springs: { edge: Path2D, middle: Path2D } | undefined
  /** How lately each square was wet, 1 to 0. */
  readonly #damp = new Float32Array(ACROSS * DOWN)
  readonly #walls = new Float32Array(ACROSS * DOWN)
  #channels: { sand: Float64Array, rim: Path2D, floor: Path2D } | undefined
  #dampAt = 0
  readonly #around: Margin
  readonly #aroundDigging: Margin

  constructor(private readonly beach: BeachPlan, private readonly view: View) {
    this.#colours = paletteFor(beach.isNight)
    this.#around = marginFor(view, 'mirror')
    this.#aroundDigging = marginFor(view, 'nothing')
    const { ground, rock } = shapeSand(beach, [])
    const relief = Float32Array.from(ground, (height, square) => {
      const row = Math.floor(square / ACROSS)
      return row < SEA || rock[square] ? 0 : height - (row - SEA) * beach.slope
    })
    const fallen = relief.map(height => -height)
    this.#rise = this.#outline(relief, GROUND.rise)
    this.#dip = this.#outline(fallen, GROUND.dip)
    this.#hollow = this.#outline(fallen, GROUND.hollow)
    this.#springs = beach.springs && { edge: pools(beach.springs, 1.25), middle: pools(beach.springs, 0.7) }
  }

  #outline(values: ArrayLike<number>, level: number, margin = this.#around): Path2D {
    return smoothPath(traceContours(grid(values), level, margin))
  }

  #fill(pen: Pen, path: Path2D, colour: Colour, down = 0) {
    pen.fillStyle = this.#colours[colour]
    if (down === 0) {
      pen.fill(path)
      return
    }
    pen.translate(0, down)
    pen.fill(path)
    pen.translate(0, -down)
  }

  /** Channels never change once the tide is in, so they are only worked out again when somebody digs. */
  #channelsOf({ sand }: Tide) {
    if (this.#channels?.sand !== sand) {
      const depth = Float32Array.from(sand, height => -height)
      this.#channels = { sand, rim: this.#outline(depth, CHANNEL.edge, this.#aroundDigging), floor: this.#outline(depth, CHANNEL.floor, this.#aroundDigging) }
    }
    return this.#channels
  }

  #dampen({ water, step }: Tide) {
    const since = step < this.#dampAt ? 0 : step - this.#dampAt
    if (step < this.#dampAt)
      this.#damp.fill(0)
    this.#dampAt = step
    // Less where the water was only a film, so the edge of the damp runs as smoothly as the edge of the water did.
    for (let square = SEA * ACROSS; square < water.length; square++)
      this.#damp[square] = Math.max(Math.min(1, water[square]! / DEPTHS.thin * DAMP), this.#damp[square]! - since * DRIES)
  }

  #paintSand(pen: Pen, tide: Tide) {
    this.#fill(pen, this.#rise, 'sand-rise')
    this.#fill(pen, this.#dip, 'sand-dip')
    this.#fill(pen, this.#hollow, 'sand-hollow')
    if (tide.step > 0) {
      this.#dampen(tide)
      this.#fill(pen, this.#outline(this.#damp, DAMP), 'sand-damp')
    }
    speckPath ??= specks()
    this.#fill(pen, speckPath, 'sand-speck')
    const { rim, floor } = this.#channelsOf(tide)
    this.#fill(pen, rim, 'channel-rim', 5)
    this.#fill(pen, rim, 'channel-edge')
    this.#fill(pen, floor, 'channel', -2)
  }

  /** A film of water with a white edge, and the wet sand that shows below it. */
  #paintFilm(pen: Pen, film: Path2D) {
    this.#fill(pen, film, 'sand-wet', 7)
    pen.strokeStyle = this.#colours.foam
    pen.lineWidth = 6
    pen.lineJoin = 'round'
    pen.stroke(film)
    this.#fill(pen, film, 'sea-thin')
  }

  #paintWater(pen: Pen, { water }: Tide) {
    if (this.#springs) {
      this.#paintFilm(pen, this.#springs.edge)
      this.#fill(pen, this.#springs.middle, 'sea-shallow')
    }
    this.#paintFilm(pen, this.#outline(water, DEPTHS.thin))
    this.#fill(pen, this.#outline(water, DEPTHS.shallow), 'sea-shallow')
    this.#fill(pen, this.#outline(water, DEPTHS.middle), 'sea-middle')
    this.#fill(pen, this.#outline(water, DEPTHS.deep), 'sea-deep')
  }

  /** Walls stand out of the water until it is well over them, then sink out of sight. */
  #paintWalls(pen: Pen, { sand, water }: Tide, hasOutline: boolean) {
    for (let square = 0; square < sand.length; square++)
      this.#walls[square] = Math.max(0, sand[square]!) * Math.min(1, Math.max(0, (0.95 - water[square]!) * 2.5))
    const wall = this.#outline(this.#walls, WALL.side, this.#aroundDigging)
    this.#fill(pen, wall, 'wall-side', 9)
    this.#fill(pen, wall, 'wall')
    this.#fill(pen, this.#outline(this.#walls, WALL.light, this.#aroundDigging), 'wall-light', -4)
    if (hasOutline)
      this.#edge(pen, wall)
  }

  #edge(pen: Pen, path: Path2D) {
    pen.strokeStyle = this.#colours.line
    pen.lineWidth = 3
    pen.lineJoin = 'round'
    pen.stroke(path)
  }

  #paintOverlay(pen: Pen, { live, ring, spade }: Overlay) {
    pen.lineCap = 'round'
    if (live) {
      pen.globalAlpha = 0.85
      pen.strokeStyle = this.#colours[live.dig ? 'scoop-dig' : 'scoop-pile']
      pen.lineWidth = 32
      pen.beginPath()
      pen.moveTo(live.x1, live.y1)
      // A line to where it starts is not drawn at all, so a tap goes a hair further.
      pen.lineTo(live.x2 + 0.01, live.y2)
      pen.stroke()
      pen.globalAlpha = 1
    }
    pen.strokeStyle = this.#colours.line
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

  /** `ratio` is how many pixels the canvas has for each one on the page. */
  paint(pen: Pen, tide: Tide, ratio: number, { overlay = {}, hasOutline = false }: { overlay?: Overlay, hasOutline?: boolean } = {}) {
    const { scale, left, top, width, height } = this.view
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.fillStyle = this.#colours.sand
    pen.fillRect(0, 0, width, height)
    pen.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * left, ratio * top)
    this.#paintSand(pen, tide)
    if (hasOutline)
      this.#edge(pen, this.#channelsOf(tide).rim)
    this.#paintWater(pen, tide)
    this.#paintWalls(pen, tide, hasOutline)
    for (const { castle, left: standing } of tide.castles)
      drawCastle(pen, castle, standing, this.#colours)
    if (this.view.hasCrests) {
      pen.strokeStyle = this.#colours.foam
      pen.lineWidth = 4
      pen.lineCap = 'round'
      pen.stroke(new Path2D(CRESTS))
    }
    drawRocks(pen, this.beach.rocks ?? [], this.#colours)
    this.#paintOverlay(pen, overlay)
  }
}
