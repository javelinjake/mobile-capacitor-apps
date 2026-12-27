import type { BeachPlan, Round, Tide } from '@ld/high-tide-core'
import type { Painter, PaintOptions } from '../painter'
import type { Colour, Palette } from '../palette'
import type { View } from '../view'
import type { Field, Margin } from './contours'
import type { CastleLook } from '@/lib/castle/look'
import { ACROSS, DOWN, KEEP_FALLS, LONG, SEA, shapeSand, SHORE, WIDE } from '@ld/high-tide-core'
import { createRng } from '@ld/utils/random/rng'
import { Damp, DAMP } from '../damp'
import { paintOverlay } from '../overlay'
import { paletteFor } from '../palette'
import { nothingShown, showWater } from '../shown-water'
import { marginFor } from '../view'
import { drawCastle } from './castle'
import { smoothPath, traceContours } from './contours'
import { drawRocks } from './rocks'

/** Depths where the water changes colour. The first is a film, with a white edge round it. */
const DEPTHS = { thin: 0.018, shallow: 0.13, middle: 0.62, deep: 1.25 }
const WALL = { side: 0.2, light: 0.85 }
const CHANNEL = { edge: 0.22, floor: 0.62 }
/** Rises and dips in the ground itself. */
const GROUND = { rise: 0.22, dip: 0.22, hollow: 0.5 }

const CRESTS = 'M214 100Q234 92 254 100M70 114Q90 106 110 114M306 116Q324 108 342 116'
const SPECKS = 1050
/** How far past the sides the sand has specks on it, which is as wide as an iPad needs. */
const SPECKS_PAST = 660

type Pen = CanvasRenderingContext2D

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

/**
 * The beach in flat colours, for a phone that cannot draw the other one: outlines of the water and the walls, traced and
 * filled. It only looks: nothing here can change how the water goes.
 */
export class FlatPainter implements Painter {
  readonly #colours: Palette
  readonly #rise: Path2D
  readonly #dip: Path2D
  readonly #hollow: Path2D
  /** Where a river comes up, so nobody is surprised by it. */
  readonly #springs: { edge: Path2D, middle: Path2D } | undefined
  readonly #damp = new Damp()
  readonly #shown = nothingShown()
  readonly #over = new Float32Array(ACROSS * DOWN)
  #channels: { sand: Float64Array, rim: Path2D, floor: Path2D } | undefined
  readonly #around: Margin
  readonly #aroundDigging: Margin

  constructor(private readonly beach: BeachPlan, private readonly view: View, private readonly looks: readonly CastleLook[]) {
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

  #paintSand(pen: Pen, tide: Tide) {
    this.#fill(pen, this.#rise, 'sand-rise')
    this.#fill(pen, this.#dip, 'sand-dip')
    this.#fill(pen, this.#hollow, 'sand-hollow')
    const damp = this.#damp.follow(tide)
    if (tide.step > 0)
      this.#fill(pen, this.#outline(damp, DAMP), 'sand-damp')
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

  #paintWater(pen: Pen, water: Float32Array) {
    if (this.#springs) {
      this.#paintFilm(pen, this.#springs.edge)
      this.#fill(pen, this.#springs.middle, 'sea-shallow')
    }
    this.#paintFilm(pen, this.#outline(water, DEPTHS.thin))
    this.#fill(pen, this.#outline(water, DEPTHS.shallow), 'sea-shallow')
    this.#fill(pen, this.#outline(water, DEPTHS.middle), 'sea-middle')
    this.#fill(pen, this.#outline(water, DEPTHS.deep), 'sea-deep')
  }

  /** Walls stand out of the water, and any that has come over the top of one is laid on it again, thinly. */
  #paintWalls(pen: Pen, { sand }: Tide, water: Float32Array) {
    const wall = this.#outline(sand, WALL.side, this.#aroundDigging)
    this.#fill(pen, wall, 'wall-side', 9)
    this.#fill(pen, wall, 'wall')
    this.#fill(pen, this.#outline(sand, WALL.light, this.#aroundDigging), 'wall-light', -4)
    for (let square = 0; square < sand.length; square++)
      this.#over[square] = sand[square]! > WALL.side / 2 ? water[square]! : -0.05
    const over = this.#outline(this.#over, DEPTHS.thin, this.#aroundDigging)
    pen.globalAlpha = 0.82
    this.#fill(pen, over, 'sea-thin')
    this.#fill(pen, this.#outline(this.#over, DEPTHS.shallow * 2, this.#aroundDigging), 'sea-shallow')
    pen.globalAlpha = 1
    pen.strokeStyle = this.#colours.foam
    pen.lineWidth = 3
    pen.stroke(over)
  }

  paint(pen: Pen, tide: Tide, ratio: number, options: PaintOptions = {}) {
    const { scale, left, top, width, height } = this.view
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.fillStyle = this.#colours.sand
    pen.fillRect(0, 0, width, height)
    pen.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * left, ratio * top)
    const { depth } = showWater(tide, this.#shown)
    this.#paintSand(pen, tide)
    this.#paintWater(pen, depth)
    this.#paintWalls(pen, tide, depth)
    tide.castles.forEach(({ castle, left: standing }, index) => drawCastle(pen, castle, standing, this.looks[index]!, this.#colours))
    if (this.view.hasCrests) {
      pen.strokeStyle = this.#colours.foam
      pen.lineWidth = 4
      pen.lineCap = 'round'
      pen.stroke(new Path2D(CRESTS))
    }
    drawRocks(pen, this.beach.rocks ?? [], this.#colours)
    paintOverlay(pen, { beach: this.beach, view: this.view, tide, ratio, looks: this.looks, fallen: tide.castles.map(({ left: standing }) => standing > KEEP_FALLS ? 0 : 1), ...options })
  }
}
