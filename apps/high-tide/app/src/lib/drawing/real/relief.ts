import type { Round } from '@ld/high-tide-core'
import type { Bumps } from './bumps'
import type { CastleLook, Tower } from '@/lib/castle/look'
import { LONG, SHORE, WIDE } from '@ld/high-tide-core'
import { SPIRES } from '@/lib/castle/look'
import { createBumps } from './bumps'

/*
 * The height of everything that stands on the beach, a value every half unit: castles, heaps and rocks. The picture is
 * worked out from these heights, so a tower throws a real shadow and the sea comes a real way up it.
 */
export const DENSITY = 2
const TOP = SHORE - 20
export const RELIEF = { top: TOP, columns: WIDE * DENSITY, rows: (LONG + 10 - TOP) * DENSITY }
/** What a height is made of, kept beside it. */
export const STUFF = { sand: 0, rock: 0.5, shell: 1 }

/** A part of the map, in places on it. The far edges are not in it. */
export interface Area { left: number, top: number, right: number, bottom: number }
/** A height for a place on the beach, or 0 for nothing there. */
type HeightAt = (x: number, y: number) => number

export interface StandingCastle { round: Round, look: CastleLook }

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const ease = (part: number) => part * part * (3 - 2 * part)

export function areaRound(x: number, y: number, reach: number): Area {
  return {
    left: clamp(Math.floor((x - reach) * DENSITY), 0, RELIEF.columns),
    right: clamp(Math.ceil((x + reach) * DENSITY), 0, RELIEF.columns),
    top: clamp(Math.floor((y - reach - TOP) * DENSITY), 0, RELIEF.rows),
    bottom: clamp(Math.ceil((y + reach - TOP) * DENSITY), 0, RELIEF.rows),
  }
}

const overlap = (one: Area, two: Area): Area => ({ left: Math.max(one.left, two.left), right: Math.min(one.right, two.right), top: Math.max(one.top, two.top), bottom: Math.min(one.bottom, two.bottom) })

/** How far out from a tower's middle a place is: 1 at its foot, whatever shape it is. */
function outness({ shape, turn }: Tower, r: number, dx: number, dy: number): number {
  if (shape === 'round')
    return Math.hypot(dx, dy) / r
  const x = dx * Math.cos(turn) + dy * Math.sin(turn)
  const y = dy * Math.cos(turn) - dx * Math.sin(turn)
  if (shape === 'square') {
    // Not quite sharp at the corners. A little smaller, so it covers as much sand as a round one.
    const [a, b] = [Math.abs(x) / r * 1.12, Math.abs(y) / r * 1.12]
    return (a ** 7 + b ** 7) ** (1 / 7)
  }
  return Math.max(Math.abs(y), Math.abs(x) * 0.866 + Math.abs(y) * 0.5) / r * 1.06
}

const BITES: Record<Tower['shape'], number> = { round: 8, square: 8, six: 12 }

/** One bucket of sand turned out, as tall as `height` in units, on a castle of radius `r`. */
function towerHeight(tower: Tower, size: number, round: Round, bumps: Bumps): HeightAt {
  const [cx, cy] = [round.x + tower.x * round.r, round.y + tower.y * round.r]
  const r = tower.r * size
  const height = tower.height * size
  const lip = size * 0.05
  return (x, y) => {
    const [dx, dy] = [x - cx, y - cy]
    if (tower.top === 'drips') {
      // Blobs down the side, each landed on the last.
      const lumpy = bumps.at(x * 0.34, y * 0.34) * 0.5 + bumps.at(x * 0.8 + 7, y * 0.8) * 0.5
      const out = Math.max(0, Math.hypot(dx, dy) / (r * 1.1) + (lumpy - 0.5) * 0.34)
      if (out >= 1)
        return 0
      const up = (1 - out) ** 1.35 * 6
      const blob = up - Math.floor(up)
      return height * (Math.floor(up) + Math.min(1, blob * 1.9)) / 6 * (0.9 + lumpy * 0.2)
    }
    const crumbs = bumps.at(x * 0.7, y * 0.7) - 0.5
    const out = outness(tower, r, dx, dy) + crumbs * 0.07
    if (out >= 1)
      return 0
    // Wider at the foot, the way a bucket is once it is upside down.
    const side = (1 - out) / 0.14
    const soft = crumbs * size * 0.02
    if (side < 1)
      return height * side ** 0.8 + soft
    if (tower.top === 'cone')
      return height + r * SPIRES.cone * (1 - out / 0.86) + soft
    if (tower.top === 'dome')
      return height + r * SPIRES.dome * Math.sqrt(Math.max(0, 1 - (out / 0.86) ** 2)) + soft
    if (tower.top === 'flat')
      return height - lip * 0.4 * clamp((out - 0.7) / 0.16, 0, 1) + soft
    if (out < 0.6)
      return height - lip * 0.9 + soft
    const round8 = BITES[tower.shape]
    const turn = (Math.atan2(dy, dx) - tower.turn) / (Math.PI * 2) * round8 + 0.25
    return (turn - Math.floor(turn) < 0.56 ? height + lip * 1.15 : height - lip * 0.35) + soft
  }
}

/** What is left where one was. */
function heapHeight(tower: Tower, size: number, round: Round, bumps: Bumps): HeightAt {
  const [cx, cy] = [round.x + tower.x * round.r, round.y + tower.y * round.r]
  const reach = Math.min(tower.r * 1.75, 0.4) * size
  const height = Math.min(tower.height * size * 0.3, reach * 0.55)
  return (x, y) => {
    const lumpy = bumps.at(x * 0.16 + 31, y * 0.16) * 0.6 + bumps.at(x * 0.5, y * 0.5 + 9) * 0.4
    const out = Math.hypot(x - cx, (y - cy) * 1.1) / reach + (lumpy - 0.5) * 0.55
    return out >= 1 ? 0 : height * (1 - out * out) * (0.65 + lumpy * 0.7)
  }
}

function curtainHeight({ from, to, height, width }: CastleLook['curtains'][number], size: number, round: Round, bumps: Bumps): HeightAt {
  const [x1, y1] = [round.x + from.x * round.r, round.y + from.y * round.r]
  const [alongX, alongY] = [(to.x - from.x) * round.r, (to.y - from.y) * round.r]
  const length = Math.hypot(alongX, alongY)
  const half = width * size / 2
  const bites = Math.max(3, Math.round(length / (size * 0.15)))
  return (x, y) => {
    const part = clamp(((x - x1) * alongX + (y - y1) * alongY) / (length * length), 0, 1)
    const crumbs = bumps.at(x * 0.7, y * 0.7) - 0.5
    const out = Math.hypot(x - x1 - alongX * part, y - y1 - alongY * part) / half + crumbs * 0.22
    if (out >= 1)
      return 0
    const tooth = part * bites - Math.floor(part * bites) < 0.55 ? 0.045 : 0
    return Math.min(1, (1 - out) / 0.3) * (height + tooth) * size + crumbs * size * 0.02
  }
}

/** The patted down sand it all stands on. */
function groundsHeight(size: number, round: Round, bumps: Bumps): HeightAt {
  return (x, y) => {
    const out = Math.hypot(x - round.x, y - round.y) / size + (bumps.at(x * 0.09, y * 0.09) - 0.5) * 0.16
    return out >= 1.02 ? 0 : clamp((1.02 - out) / 0.16, 0, 1) * size * 0.075 * (0.9 + bumps.at(x * 0.3, y * 0.3) * 0.2)
  }
}

/** A boulder: a dome with flat faces knocked off it. */
function rockHeight({ x: cx, y: cy, r }: Round, bumps: Bumps): HeightAt {
  const faces = Array.from({ length: 7 }, (_, index) => {
    const angle = (index + bumps.at(cx + index * 3.7, cy)) / 7 * Math.PI * 2
    return { x: Math.cos(angle), y: Math.sin(angle), out: 0.72 + bumps.at(cx, cy + index * 5.3) * 0.34, steep: 0.9 + bumps.at(index * 9.1, cx) * 1.3 }
  })
  const crown = r * (0.62 + bumps.at(cx * 0.7, cy * 0.7) * 0.2)
  return (x, y) => {
    const [dx, dy] = [(x - cx) / r, (y - cy) / r]
    const rough = bumps.at(x * 0.12, y * 0.12) * 0.7 + bumps.at(x * 0.45, y * 0.45) * 0.3 - 0.5
    const out = Math.hypot(dx, dy) * 0.98 + rough * 0.12
    if (out >= 1)
      return 0
    let height = crown * Math.sqrt(1 - out ** 3)
    for (const face of faces)
      height = Math.min(height, (face.out - dx * face.x - dy * face.y) * face.steep * r)
    return Math.max(0, height + rough * r * 0.09 + (bumps.at(x * 1.1, y * 1.1) - 0.5) * 0.8)
  }
}

/** The heights, and what each is made of, side by side. */
export type ReliefMap = Float32Array
export const createReliefMap = (): ReliefMap => new Float32Array(RELIEF.columns * RELIEF.rows * 2)

/** One thing on the beach, worked out once: it takes a phone a moment, and a castle is laid again and again as it falls. */
export interface Part {
  area: Area
  heights: Float32Array
  stuff: number
  /** Which castle it belongs to, or nothing for a rock. */
  castle?: number
  /** How much of its height is left, from how far each tower has fallen and then the keep. */
  left: (fallen: readonly number[]) => number
}
const ALWAYS = () => 1

function shapePart(area: Area, heightAt: HeightAt, stuff: number, left: Part['left'] = ALWAYS, castle?: number): Part {
  const wide = area.right - area.left
  const heights = new Float32Array(Math.max(0, wide * (area.bottom - area.top)))
  for (let row = area.top; row < area.bottom; row++) {
    for (let column = area.left; column < area.right; column++)
      heights[(row - area.top) * wide + column - area.left] = heightAt((column + 0.5) / DENSITY, (row + 0.5) / DENSITY + TOP)
  }
  return { area, heights, stuff, left, ...(castle === undefined ? {} : { castle }) }
}

function shapeCastle(round: Round, look: CastleLook, castle: number): Part[] {
  const bumps = createBumps(look.grain)
  const size = round.r
  const part = (x: number, y: number, reach: number, heightAt: HeightAt, left?: Part['left'], stuff = STUFF.sand) =>
    shapePart(areaRound(round.x + x * size, round.y + y * size, reach * size), heightAt, stuff, left, castle)

  /** Shorter and shorter as the heap it leaves grows. */
  const shapeTower = (tower: Tower, downOf: Part['left']) => [
    part(tower.x, tower.y, tower.r * 1.35, towerHeight(tower, size, round, bumps), fallen => 1 - ease(downOf(fallen))),
    part(tower.x, tower.y, tower.r * 2.3, heapHeight(tower, size, round, bumps), fallen => ease(downOf(fallen))),
  ]
  const curtains = look.curtains.map((curtain) => {
    const { from, to, width, between } = curtain
    const reach = Math.hypot(to.x - from.x, to.y - from.y) / 2 + width
    return part((from.x + to.x) / 2, (from.y + to.y) / 2, reach, curtainHeight(curtain, size, round, bumps), fallen => 1 - 0.72 * ease(Math.max(...between.map(end => fallen.at(end)!))))
  })
  const shells = look.shells.map(({ x, y, r }) => {
    const [cx, cy] = [round.x + x * size, round.y + y * size]
    return part(x, y, r * 1.2, (px, py) => {
      const out = Math.hypot(px - cx, py - cy) / (r * size)
      return out >= 1 ? 0 : size * 0.075 + r * size * 0.75 * Math.sqrt(1 - out * out)
    }, ALWAYS, STUFF.shell)
  })
  return [
    part(0, 0, 1.15, groundsHeight(size, round, bumps)),
    ...curtains,
    ...look.towers.flatMap((tower, index) => shapeTower(tower, fallen => fallen[index]!)),
    ...look.keep.flatMap(tower => shapeTower(tower, fallen => fallen.at(-1)!)),
    ...shells,
  ]
}

/** Everything that stands on a beach. */
export function shapeParts(castles: readonly StandingCastle[], rocks: readonly Round[]): Part[] {
  const bumps = createBumps(77)
  return [
    ...rocks.map(rock => shapePart(areaRound(rock.x, rock.y, rock.r * 1.1), rockHeight(rock, bumps), STUFF.rock)),
    ...castles.flatMap(({ round, look }, index) => shapeCastle(round, look, index)),
  ]
}

/** Lays one thing on the beach, wherever it is taller than what is there already. */
function lay(map: ReliefMap, within: Area, { area, heights, stuff }: Part, left: number) {
  const { left: west, right: east, top, bottom } = overlap(within, area)
  const wide = area.right - area.left
  for (let row = top; row < bottom; row++) {
    let from = (row - area.top) * wide + west - area.left
    let to = (row * RELIEF.columns + west) * 2
    for (let column = west; column < east; column++, from++, to += 2) {
      const height = heights[from]! * left
      if (height > map[to]!) {
        map[to] = height
        map[to + 1] = stuff
      }
    }
  }
}

/** Lays one area again from nothing. `fallen` is how far down each castle's towers are, 0 to 1, and then its keep. */
export function layRelief(map: ReliefMap, area: Area, parts: readonly Part[], fallen: readonly (readonly number[])[]) {
  for (let row = area.top; row < area.bottom; row++)
    map.fill(0, (row * RELIEF.columns + area.left) * 2, (row * RELIEF.columns + area.right) * 2)
  for (const part of parts) {
    const left = part.castle === undefined ? 1 : part.left(fallen[part.castle]!)
    if (left > 0)
      lay(map, area, part, left)
  }
}

export const WHOLE: Area = { left: 0, top: 0, right: RELIEF.columns, bottom: RELIEF.rows }
/** Everything a castle can change as it falls. */
export const areaOf = ({ x, y, r }: Round): Area => areaRound(x, y, r * 1.35)
