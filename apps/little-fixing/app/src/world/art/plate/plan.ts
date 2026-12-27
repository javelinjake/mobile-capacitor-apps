import type { Block } from '@ld/little-fixing-core'
import { waysRound } from '@ld/little-fixing-core'

/**
 * A printer’s plate, seen from in front and a good way above, so that you can see both where a block is and how high it is.
 * Every size here is in art pixels. Nothing gets smaller further back, so a square is a square wherever it is, and what is
 * under your finger is the square you mean.
 */

/** How big one square is: across, from back to front, and standing up. */
export interface Scale { across: number, along: number, up: number }

/** The biggest there is room for is used. Always about five to four to two and a half, so a cube looks like a cube. */
const SCALES: readonly Scale[] = [
  { across: 25, along: 20, up: 12 },
  { across: 22, along: 18, up: 11 },
  { across: 20, along: 16, up: 10 },
  { across: 17, along: 14, up: 9 },
  { across: 15, along: 12, up: 8 },
  { across: 12, along: 10, up: 6 },
  { across: 10, along: 8, up: 5 },
]
/** The same for what is still beside the plate. */
const BESIDE: readonly Scale[] = [
  { across: 12, along: 9, up: 6 },
  { across: 10, along: 8, up: 5 },
  { across: 8, along: 6, up: 4 },
  { across: 5, along: 4, up: 3 },
]
/** A box of thirteen on the smallest phone there is: the things beside the plate are as small as a finger can still find, and the squares as big as that leaves room for. */
const TIGHT: { scales: readonly Scale[], beside: Scale } = { scales: [{ across: 12, along: 10, up: 5 }, { across: 11, along: 9, up: 4 }, { across: 10, along: 8, up: 4 }], beside: { across: 4, along: 3, up: 2 } }

/** Either side of the plate: the posts that the rail goes up and down, and as much of the time on the end of it as there is room for. */
const GUTTER = 18
export const RIGHT = 9
/** Squares high that anything there is could stand. It is kept free for as long as something might be added, whatever that turns out to be. */
const TALLEST = 4
/** Over the highest anything could be, for the rail. */
const OVER = 8
/** The front edge of the plate. */
export const LIP = 4
const GAP = 6
/** A thumb’s worth of a place beside the plate, and how much less there is on the smallest phones. */
const PLACE = { width: 22, height: 22 }
const LESS = { width: 22, height: 18 }
const LEAST = { width: 18, height: 16 }
/** Between two of them, and round them all. */
const APART = 2
const ROUND = 3

export interface Area { x: number, y: number, width: number, height: number }

export interface PlatePlan {
  width: number
  height: number
  /** Squares along each side. */
  size: number
  scale: Scale
  /** The squares of the plate, on the ground. */
  bed: Area
  /** The top of the posts. */
  top: number
  /** What the things beside the plate are lying on, and the place each of them has, by its number. */
  tray: Area | null
  beside: Scale
  places: ReadonlyMap<number, Area>
  /** The place after the last one, for adding something. */
  more: Area | null
}

/** Something to go on it. */
export interface Thing { id: number, block: Block }

const widest = (block: Block) => Math.max(...block)

/** Room for it whichever way it is turned, so that nothing beside the plate moves when it is. */
function placeFor(block: Block, { across, along, up }: Scale, least: typeof PLACE) {
  return {
    width: Math.max(least.width, widest(block) * across + 2),
    height: Math.max(least.height, ...waysRound(block).map(([, deep, high]) => deep * along + high * up + 2)),
  }
}

interface Row { width: number, height: number, items: { id: number | 'more', width: number, height: number }[] }

/** In order, as many to a row as there is room for. */
function rowsOf(items: Row['items'], width: number): Row[] {
  const rows: Row[] = []
  for (const item of items) {
    const row = rows.at(-1)
    if (row && row.width + APART + item.width <= width) {
      row.items.push(item)
      row.width += APART + item.width
      row.height = Math.max(row.height, item.height)
    }
    else {
      rows.push({ width: item.width, height: item.height, items: [item] })
    }
  }
  return rows
}

function trayFor(things: readonly Thing[], hasMore: boolean, scale: Scale, width: number) {
  const least = scale === TIGHT.beside ? LEAST : scale === BESIDE.at(-1) ? LESS : PLACE
  const items: Row['items'] = [
    ...things.map(({ id, block }) => ({ id, ...placeFor(block, scale, least) })),
    ...hasMore ? [{ id: 'more' as const, ...least }] : [],
  ]
  const rows = rowsOf(items, width - 2 * ROUND)
  return { rows, height: rows.length === 0 ? 0 : 2 * ROUND + rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * APART }
}

/**
 * Squares of height to leave room for: whichever of them is tallest stood on its end. Something for the stall has no place
 * beside the plate, and is only known by being on it.
 */
const highestOf = (things: readonly Thing[], hasMore: boolean, on: readonly Pick<Thing, 'block'>[]): number => Math.max(hasMore ? TALLEST : 1, ...[...things, ...on].map(({ block }) => widest(block)))

const heightOf = ({ along, up }: Scale, size: number, squares: number) => OVER + squares * up + size * along + LIP

/**
 * Fits it all in: the biggest plate first, and then whatever is beside it as big as there is still room for. On a mat too
 * small for any of them it is the smallest, from the top.
 */
export function planPlate(width: number, height: number, size: number, things: readonly Thing[], hasMore = false, on: readonly Pick<Thing, 'block'>[] = []): PlatePlan {
  const squares = highestOf(things, hasMore, on)
  const across = (scale: Scale) => GUTTER + size * scale.across + RIGHT
  const fits = (scale: Scale, beside: Scale) => across(scale) <= width && heightOf(scale, size, squares) + GAP + trayFor(things, hasMore, beside, width).height <= height
  const tight = TIGHT.scales.map(scale => ({ scale, beside: TIGHT.beside }))
  const pairs = [...SCALES.flatMap(scale => BESIDE.map(beside => ({ scale, beside }))), ...tight]
  const { scale, beside } = pairs.find(pair => fits(pair.scale, pair.beside)) ?? tight.at(-1)!

  const tray = trayFor(things, hasMore, beside, width)
  const all = heightOf(scale, size, squares) + (tray.height > 0 ? GAP + tray.height : 0)
  const top = Math.max(0, Math.floor((height - all) / 2))
  const bed: Area = {
    x: Math.max(GUTTER, Math.floor((width - size * scale.across) / 2) + 3),
    y: top + OVER + squares * scale.up,
    width: size * scale.across,
    height: size * scale.along,
  }
  const places = new Map<number, Area>()
  let more: Area | null = null
  let y = bed.y + bed.height + LIP + GAP + ROUND
  const from = y - ROUND
  for (const row of tray.rows) {
    let x = Math.floor((width - row.width) / 2)
    for (const item of row.items) {
      const area = { x, y, width: item.width, height: row.height }
      if (item.id === 'more')
        more = area
      else
        places.set(item.id, area)
      x += item.width + APART
    }
    y += row.height + APART
  }
  return { width, height, size, scale, bed, top, tray: tray.height > 0 ? { x: ROUND - 1, y: from, width: width - 2 * ROUND + 2, height: tray.height } : null, beside, places, more }
}

/** A plate by itself, small enough to go beside some words. */
export function smallPlan(size: number, squares: number): PlatePlan {
  const scale = SCALES.at(-1)!
  const bed: Area = { x: 9, y: OVER + squares * scale.up, width: size * scale.across, height: size * scale.along }
  return { width: bed.x + bed.width + 9, height: bed.y + bed.height + LIP + 4, size, scale, bed, top: 0, tray: null, beside: BESIDE.at(-1)!, places: new Map(), more: null }
}

/** How much of the picture a block covers, from its back top edge to its front bottom one. `lift` is how far it is off the ground. */
export function covers({ across, along, up }: Scale, x: number, y: number, [wide, deep, high]: Block, lift = 0): Area {
  return { x, y: y - high * up - lift, width: wide * across, height: deep * along + high * up }
}

/** Where one is on the plate, on the ground. */
export const onBed = ({ bed, scale }: PlatePlan, at: { x: number, y: number }) => ({ x: bed.x + at.x * scale.across, y: bed.y + at.y * scale.along })

/** Where one lies in the middle of its place beside the plate, whichever way up it is. */
export function inPlace({ places, beside }: PlatePlan, id: number, [across, along, up]: Block) {
  const { x, y, width, height } = places.get(id)!
  return { x: x + Math.floor((width - across * beside.across) / 2), y: y + up * beside.up + Math.floor((height - along * beside.along - up * beside.up) / 2) }
}

/** Something on the picture, and the way round it is. */
export interface Lying extends Thing { now: Block, at: { x: number, y: number } | null }

/** What one of them covers, wherever it is. */
export function areaOf(plan: PlatePlan, { id, now, at }: Lying): Area {
  if (at)
    return covers(plan.scale, onBed(plan, at).x, onBed(plan, at).y, now)
  const { x, y } = inPlace(plan, id, now)
  return covers(plan.beside, x, y, now)
}

/** The ones further back first, as they are painted. */
export function byDepth<T extends { now: Block, at: { x: number, y: number } | null }>(things: readonly T[]): T[] {
  return things.filter(({ at }) => at).sort((one, other) => one.at!.y + one.now[1] - other.at!.y - other.now[1])
}

const isIn = ({ x, y, width, height }: Area, at: { x: number, y: number }, spare = 0) => at.x >= x - spare && at.x < x + width + spare && at.y >= y - spare && at.y < y + height + spare

/** How far off a block a finger can come down and still mean it. */
const NEAR = 4

/** What is under a finger: the nearest to you on the plate, or whatever has its place there. Null for nothing. */
export function thingAt(plan: PlatePlan, things: readonly Lying[], at: { x: number, y: number }): number | null {
  const on = byDepth(things).reverse()
  const found = on.find(thing => isIn(areaOf(plan, thing), at)) ?? on.find(thing => isIn(areaOf(plan, thing), at, NEAR))
  return found?.id ?? things.find(({ id, at: isOn }) => !isOn && isIn(plan.places.get(id)!, at, 1))?.id ?? null
}

/** Squares and parts of squares from the back left corner. */
export const squareAt = ({ bed, scale }: PlatePlan, at: { x: number, y: number }) => ({ x: (at.x - bed.x) / scale.across, y: (at.y - bed.y) / scale.along })

export const isOnBed = ({ bed }: PlatePlan, at: { x: number, y: number }) => isIn(bed, at)
