import type { CarDocument, PartInstance, Yaw } from './types'
import { findAssemblies } from './assembly'
import { getDefinition } from './catalogue'
import { createEmptyCar, withDerivedConnections } from './documents'
import { findPlacements } from './placement'

/**
 * Turns a side-on picture of a real car into bricks. The picture has already been cut out and read as a grid: one
 * column for each stud of length, one band for each layer of the car. What comes out is ordinary car data, built the
 * way a person would: seams never above one another, windows with nothing behind them, slopes where the outline slopes.
 */
export interface PhotoCell {
  colour: string
  /** How much of the square is car, 0 to 1. Part-full squares at a corner of the outline become slopes. */
  cover: number
}

export type PhotoWidth = 2 | 4 | 6
/** Studs long. Only lengths with a floor in one piece: a car joined in the middle breaks in the middle. */
export type PhotoLength = 8 | 12

export interface PhotoCar {
  length: PhotoLength
  /** `bands[band][z]`: band 0 is the lowest, z = 0 is the front. Null where there is no car. */
  bands: ReadonlyArray<ReadonlyArray<PhotoCell | null>>
  /** Which column each axle is under. */
  frontAxle: number
  rearAxle: number
  /** Studs across. The picture cannot say. */
  width: PhotoWidth
  wheels: { front: string, rear: string, colour: string }
}

export const PHOTO_CAR = {
  /** The most bands: a sill, the floor, then seven bricks up. Any taller would not fit at the top of the kitchen ramp. */
  maxBands: 9,
  /** Closer than this (studs) and the wheels of one axle would touch those of the other. */
  minWheelbase: 4,
  /** A square is car when this much of it is. */
  solid: 0.5,
  /** At a corner this much is enough, and less than `square` makes it a slope. */
  corner: 0.25,
  square: 0.82,
} as const

/** The colour a window is made from. */
export const WINDOW_COLOUR = 'clear_blue'
const isGlass = (colour: string) => colour.startsWith('clear')

const FLOOR = 1
const FIRST_BODY = 2

/**
 * The plates a band fills, counted from the bottom of the axles: the sills hang beside the axles, the floor holds
 * everything together, and each band above is one brick high.
 */
export function bandPlates(band: number): { from: number, to: number } {
  if (band === 0)
    return { from: 0, to: 3 }
  if (band === FLOOR)
    return { from: 3, to: 5 }
  const from = 5 + (band - FIRST_BODY) * 3
  return { from, to: from + 3 }
}

/** The middle of the axle, in the same plates. */
export const AXLE_PLATES = 1.5

/** The wheel nearest to a radius in metres. Wide ones carry a wide car. */
export function wheelFor(radius: number, offroad: boolean): string {
  const choices = offroad ? ['wheel_small', 'wheel_offroad', 'wheel_monster'] : ['wheel_mini', 'wheel_small', 'wheel_road', 'wheel_drag', 'wheel_monster']
  const size = (id: string) => getDefinition(id)!.wheel!.radius
  return choices.reduce((best, id) => Math.abs(size(id) - radius) < Math.abs(size(best) - radius) ? id : best)
}

/** What fills a square once the picture has been tidied: `post` is a thin leg holding up something that would float. */
interface Block {
  colour: string
  kind: 'solid' | 'glass' | 'post'
}

type Rows = Array<Array<Block | null>>

/** A length of plate or brick in pieces, longest first: 8 and the like, in studs. */
function cut(length: number, sizes: readonly number[]): number[] {
  const pieces: number[] = []
  let left = length
  while (left > 0) {
    const piece = sizes.find(size => size <= left)!
    pieces.push(piece)
    left -= piece
  }
  return pieces
}

/** The same length cut so that no seam is above one of `below`'s, if there is any way to. */
function cutAcross(below: readonly number[], sizes: readonly number[]): number[] {
  const turned = [...below].reverse()
  if (below.length < 2 || turned.join() !== below.join())
    return turned
  const [first, ...rest] = below
  const half = sizes.find(size => size <= first! / 2) ?? 1
  return [half, ...rest, first! - half].flatMap(piece => cut(piece, sizes))
}

class Builder {
  readonly pieces: PartInstance[] = []

  /** A piece whose corner is here once it has been turned. */
  add(defId: string, x: number, y: number, z: number, colour: string, yaw: Yaw = 0) {
    this.pieces.push({ id: `p${this.pieces.length + 1}`, defId, defVersion: 1, pos: [x, y, z], yaw, colour, config: {} })
  }

  /** A block this many studs across and long, whichever way round the catalogue has it. */
  block(kind: 'brick' | 'plate', x: number, y: number, z: number, across: number, long: number, colour: string) {
    if (across <= long)
      this.add(`${kind}_${across}x${long}`, x, y, z, colour)
    else
      this.add(`${kind}_${long}x${across}`, x, y, z, colour, 1)
  }
}

/** The bands as blocks: gaps in the middle become windows, and part-full corners are kept only where a slope will go. */
function tidy(photo: PhotoCar): { rows: Rows, slopes: Array<{ band: number, z: number, front: boolean }> } {
  const { length } = photo
  const height = Math.min(photo.bands.length, PHOTO_CAR.maxBands)
  const at = (band: number, z: number) => photo.bands[band]?.[z] ?? null
  const full = (band: number, z: number) => band < height && (at(band, z)?.cover ?? 0) >= PHOTO_CAR.solid
  const rows: Rows = Array.from({ length: Math.max(height, FIRST_BODY + 1) }, (_, band) => Array.from({ length }, (_unused, z) => {
    const cell = at(band, z)
    return cell && full(band, z) ? { colour: cell.colour, kind: isGlass(cell.colour) ? 'glass' as const : 'solid' as const } : null
  }))

  const slopes: Array<{ band: number, z: number, front: boolean }> = []
  const sloped = new Set<string>()
  for (let band = FIRST_BODY; band < height; band++) {
    for (const front of [true, false]) {
      const step = front ? 1 : -1
      for (let z = 0; z < length; z++) {
        const [cell, behind] = [at(band, z), rows[band]![z + step]]
        const outside = !full(band, z - step) && !sloped.has(`${band}|${z}`) && !sloped.has(`${band}|${z + step}`)
        if (!cell || !behind || !outside || cell.cover < PHOTO_CAR.corner || cell.cover >= PHOTO_CAR.square || full(band + 1, z))
          continue
        // One piece makes the slope, so both squares under it are the one colour.
        rows[band]![z] = { ...behind }
        slopes.push({ band, z, front })
        sloped.add(`${band}|${z}`).add(`${band}|${z + step}`)
      }
    }
  }

  // Looking through the middle of the car: there is a window there.
  for (let band = FIRST_BODY; band < rows.length; band++) {
    const row = rows[band]!
    const [first, last] = [row.findIndex(Boolean), row.findLastIndex(Boolean)]
    for (let z = first; z >= 0 && z < last; z++) {
      if (!row[z] && rows.slice(band + 1).some(above => above[z]))
        row[z] = { colour: WINDOW_COLOUR, kind: 'glass' }
    }
  }
  return { rows, slopes }
}

/**
 * What everything else is held on to, layer by layer: a chassis, or where there is none that size one big plate with
 * strips along it (more pieces, so more studs share the load).
 */
const FLOORS: Record<`${PhotoWidth}x${PhotoLength}`, ReadonlyArray<readonly string[]>> = {
  '2x8': [['plate_2x8'], ['plate_2x8']],
  '4x8': [['chassis_short']],
  '6x8': [['plate_6x8'], ['plate_2x8', 'plate_2x8', 'plate_2x8']],
  '2x12': [['chassis_slim']],
  '4x12': [['chassis_long']],
  '6x12': [['chassis_wide']],
}

const AXLES: Record<PhotoWidth, string> = { 2: 'axle_beam_narrow', 4: 'axle_beam', 6: 'axle_beam_wide' }

function layFloor(builder: Builder, rows: Rows, { width, length }: PhotoCar, axles: readonly number[]) {
  const counts = new Map<string, number>()
  for (let z = 0; z < length; z++) {
    const block = rows[FLOOR]![z] ?? rows[0]![z] ?? rows[FIRST_BODY]![z]
    if (block?.kind === 'solid')
      counts.set(block.colour, (counts.get(block.colour) ?? 0) + 1)
  }
  const main = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? 'dark_grey'
  FLOORS[`${width}x${length}`].forEach((pieces, layer) => pieces.forEach((defId, side) => builder.add(defId, 1 + side * 2, 3 + layer, 0, main)))
  for (const z of axles)
    builder.add(AXLES[width], 1, 0, z, 'dark_grey')
}

/** Fill one band with bricks, a run of one colour at a time. */
function layBand(builder: Builder, rows: Rows, band: number, width: PhotoWidth, taken: ReadonlySet<string>, axles: readonly number[]) {
  const y = bandPlates(band).from
  const row = rows[band]!
  const free = (z: number) => row[z] && !taken.has(`${band}|${z}`) && !(band === 0 && axles.includes(z)) ? row[z]! : null
  const hollow = (z: number) => rows[band - 1]?.[z] && rows[band - 1]![z]!.kind !== 'solid'
  for (let z = 0; z < row.length;) {
    const block = free(z)
    if (!block) {
      z++
      continue
    }
    let end = z + 1
    while (end < row.length && free(end)?.colour === block.colour && free(end)?.kind === block.kind)
      end++
    const long = end - z
    if (block.kind !== 'solid') {
      // Only the two sides, so you can see in.
      let at = z
      for (const piece of cut(long, block.kind === 'post' ? [1] : [8, 6, 4, 3, 2, 1])) {
        builder.block('brick', 1, y, at, 1, piece, block.colour)
        builder.block('brick', width, y, at, 1, piece, block.colour)
        at += piece
      }
    }
    else if (width > 2 && (band % 2 === 1 || long < 3 || Array.from({ length: long }, (_, i) => hollow(z + i)).some(Boolean))) {
      // Across the car, which ties its two halves together. The first is a thin one every other time.
      const pieces = band % 4 === 1 && long % 2 === 0 && long > 2 ? [1, ...cut(long - 2, [2]), 1] : cut(long, [2, 1])
      let at = z
      for (const piece of pieces) {
        builder.block('brick', 1, y, at, width, piece, block.colour)
        at += piece
      }
    }
    else {
      const strip = cut(long, [8, 6, 4, 3, 2, 1])
      for (let side = 0; side < width / 2; side++) {
        let at = z
        for (const piece of side % 2 === (band >> 1) % 2 ? strip : cutAcross(strip, [8, 6, 4, 3, 2, 1])) {
          builder.block('brick', 1 + side * 2, y, at, 2, piece, block.colour)
          at += piece
        }
      }
    }
    z = end
  }
}

const SLOPES: Record<PhotoWidth, ReadonlyArray<{ defId: string, x: number }>> = {
  2: [{ defId: 'slope_short', x: 1 }],
  4: [{ defId: 'slope_wide', x: 1 }],
  6: [{ defId: 'slope_wide', x: 1 }, { defId: 'slope_short', x: 5 }],
}

function lay(photo: PhotoCar, posts: ReadonlySet<string>): PartInstance[] {
  const { rows, slopes } = tidy(photo)
  for (const post of posts) {
    const [band, z] = post.split('|').map(Number) as [number, number]
    rows[band]![z] ??= { colour: 'dark_grey', kind: 'post' }
  }
  const axles = [photo.frontAxle, photo.rearAxle]
  const builder = new Builder()
  layFloor(builder, rows, photo, axles)
  const taken = new Set<string>()
  for (const { band, z, front } of slopes) {
    const low = front ? z : z - 1
    taken.add(`${band}|${low}`).add(`${band}|${low + 1}`)
    for (const { defId, x } of SLOPES[photo.width])
      builder.add(defId, x, bandPlates(band).from, low, rows[band]![z]!.colour, front ? 0 : 2)
  }
  for (let band = 0; band < rows.length; band++) {
    if (band !== FLOOR)
      layBand(builder, rows, band, photo.width, taken, axles)
  }
  return builder.pieces
}

/** Which pieces nothing holds on to. */
function floating(pieces: readonly PartInstance[]): PartInstance[] {
  const [, ...loose] = findAssemblies(pieces, getDefinition).sort((a, b) => Number(b.instanceIds.includes('p1')) - Number(a.instanceIds.includes('p1')))
  const ids = new Set(loose.flatMap(group => group.instanceIds))
  return pieces.filter(piece => ids.has(piece.id))
}

/** The places the wheels can go so that the car stands on two axles that do not touch. */
export function placeAxles(front: number, rear: number, length: PhotoLength): { frontAxle: number, rearAxle: number } {
  const frontAxle = Math.min(Math.max(0, Math.round(Math.min(front, rear))), length - 1 - PHOTO_CAR.minWheelbase)
  const rearAxle = Math.min(length - 1, Math.max(frontAxle + PHOTO_CAR.minWheelbase, Math.round(Math.max(front, rear))))
  return { frontAxle, rearAxle }
}

/** Build the car in the picture. The same picture always gives the same car; `random` only makes its id. */
export function carFromPhoto(photo: PhotoCar, options: { name: string, now: number, random: () => number }): CarDocument {
  const car = createEmptyCar({ ...options, forward: [0, -1] })
  let pieces = lay(photo, new Set())
  // Something floats (a rear wing, say): stand it on thin legs. Anything still loose after that is left out.
  const posts = new Set<string>()
  for (const piece of floating(pieces)) {
    const band = FIRST_BODY + (piece.pos[1] - 5) / 3
    for (let below = band - 1; below >= FIRST_BODY; below--)
      posts.add(`${below}|${piece.pos[2]}`)
  }
  if (posts.size > 0)
    pieces = lay(photo, posts)
  const loose = new Set(floating(pieces).map(piece => piece.id))
  pieces = pieces.filter(piece => !loose.has(piece.id))

  const groups = ([['wheels_front', photo.frontAxle, photo.wheels.front], ['wheels_rear', photo.rearAxle, photo.wheels.rear]] as const).map(([id, z, defId]) => {
    const spots = findPlacements(getDefinition(defId)!, pieces, getDefinition).filter(({ pos }) => pos[2] === z)
    const wheels = spots.map(({ pos, yaw }, index): PartInstance => ({ id: `${id}_${index}`, defId, defVersion: 1, pos, yaw, colour: photo.wheels.colour, config: {} }))
    return { id, wheels }
  })
  const offroad = getDefinition(photo.wheels.rear)!.wheel!.tyre === 'offroad'
  return withDerivedConnections({
    ...car,
    instances: [...pieces, ...groups.flatMap(({ wheels }) => wheels)],
    rootInstanceId: pieces[0]!.id,
    wheelGroups: groups.map(({ id, wheels }) => ({
      id,
      instanceIds: wheels.map(wheel => wheel.id),
      drive: id === 'wheels_rear' || offroad,
      steer: id === 'wheels_front',
      brake: true,
      steerDirection: 1 as const,
      symmetryWith: null,
    })),
  })
}
