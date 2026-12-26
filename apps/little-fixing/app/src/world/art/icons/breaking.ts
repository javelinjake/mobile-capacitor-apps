import type { BreakId } from '@ld/little-fixing-core'
import { PLUM } from '../paint'
import { INK } from './ink'

/**
 * What each way of breaking does to a picture, one pixel at a time. Everything here takes rows of colours and gives back
 * rows of colours, so what a break looks like can be tested with no canvas: worn is shorter and smooth, snapped is in two,
 * melted hangs down, and missing is as good as new right up to the gap.
 */

/** A picture, as rows of colours. Null is where there is nothing. */
export type Rows = (string | null)[][]

/** Which way the end that went points. Whatever has melted runs downwards, so it matters which way that is. */
export type Goes = 'right' | 'left' | 'up' | 'down'

/** Room left all round a thing that is broken, because half of one that snaps falls away from the other half. */
export const FALLS = 8

/** The inside of a plastic is paler than the outside of it. */
const RAW = '#FFF3DC'
const SHINE = INK.W!

const WHITE = '#FFFFFF'

const isInk = (colour: string | null | undefined): colour is string => colour !== null && colour !== undefined && colour !== PLUM

/** The red, the green and the blue of a colour written `#RRGGBB`. */
const parts = (colour: string) => [1, 3, 5].map(at => Number.parseInt(colour.slice(at, at + 2), 16))
const lightness = (colour: string) => parts(colour).reduce((sum, part) => sum + part, 0)

/** Part of the way from one colour to another. */
function between(one: string, other: string, share: number): string {
  const to = parts(other)
  return `#${parts(one).map((from, index) => Math.round(from + (to[index]! - from) * share).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

/** As big as the whole one, with room all round, and nothing in it yet. */
const clear = (whole: Rows): Rows => Array.from({ length: whole.length + FALLS * 2 }, () => Array.from({ length: (whole[0]?.length ?? 0) + FALLS * 2 }, () => null))

function put(rows: Rows, x: number, y: number, colour: string | null) {
  if (rows[y]?.[x] !== undefined)
    rows[y]![x] = colour
}

/** The first painted pixel down a column, and the one after the last. Null when there is nothing in it. */
function span(rows: Rows, x: number): [top: number, bottom: number] | null {
  const top = rows.findIndex(row => (row[x] ?? null) !== null)
  return top < 0 ? null : [top, rows.findLastIndex(row => (row[x] ?? null) !== null) + 1]
}

/** From the top of the highest to the bottom of the lowest, in the columns from here on. */
function reach(rows: Rows, from: number): [top: number, bottom: number] {
  const spans = (rows[0] ?? []).flatMap((_, x) => x < from ? [] : [span(rows, x) ?? []]).filter(one => one.length === 2)
  return spans.length === 0 ? [0, rows.length] : [Math.min(...spans.map(([top]) => top!)), Math.max(...spans.map(([, bottom]) => bottom!))]
}

/** What most of it is made of, from here on. The light side of it counts for more than the shade. */
function mostly(rows: Rows, from: number): string {
  const counts = new Map<string, number>()
  for (const row of rows)
    row.slice(from).filter(isInk).forEach(colour => counts.set(colour, (counts.get(colour) ?? 0) + lightness(colour)))
  return [...counts].toSorted((one, other) => other[1] - one[1])[0]?.[0] ?? SHINE
}


/** A plum line wherever something stops and there is not one there already, so a new edge is as crisp as an old one. */
function edged(rows: Rows): Rows {
  return rows.map((row, y) => row.map((colour, x) => {
    const isEdge = colour === null && [row[x - 1], row[x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x]].some(isInk)
    return isEdge ? PLUM : colour
  }))
}

/** A star of light, as on anything that has been rubbed smooth. It has a line round it, so it shows on paper as well as in the dark. */
function sparkle(rows: Rows, x: number, y: number) {
  for (let down = -3; down <= 3; down++) {
    for (let across = -3; across <= 3; across++) {
      const [far, near] = [Math.abs(across) + Math.abs(down), Math.min(Math.abs(across), Math.abs(down))]
      if (near === 0 && far <= 2)
        put(rows, x + across, y + down, far === 0 ? INK.H! : WHITE)
      else if (far <= 3 && near <= 1 && (rows[y + down]?.[x + across] ?? null) === null)
        put(rows, x + across, y + down, PLUM)
    }
  }
}

/** How much of the end is left once it has worn, how thin it has gone, and how soon, in parts of what there was. A blunter end is nearer to square. */
const WEAR = { long: 0.86, thin: 0.78, by: 0.3, blunt: 2.5 }

/** Its end has gone round and smooth, and shorter and thinner than it was, and it shines. Whatever was on it has been rubbed off. */
function worn(whole: Rows, at: number): Rows {
  const rows = clear(whole)
  const width = whole[0]?.length ?? 0
  const [top, bottom] = reach(whole, at)
  const [middle, half, long] = [(top + bottom) / 2, (bottom - top) / 2, (width - at) * WEAR.long]
  const face = mostly(whole, at)
  const [lit, shade] = [between(face, WHITE, 0.45), between(face, PLUM, 0.3)]
  const highAt = (along: number) => half * (1 - (1 - WEAR.thin) * Math.min(1, along / WEAR.by)) * Math.max(0, 1 - along ** WEAR.blunt) ** (1 / WEAR.blunt)
  for (let y = 0; y < whole.length; y++) {
    for (let x = 0; x < width; x++) {
      const [colour, along] = [whole[y]![x]!, (x + 0.5 - at) / long]
      if (colour === null || (along > 0 && (along >= 1 || Math.abs(y + 0.5 - middle) > highAt(along))))
        continue
      const down = along > 0 ? (y + 0.5 - middle) / highAt(along) : 0
      const smooth = down < -0.55 ? lit : down > 0.5 ? shade : face
      put(rows, x + FALLS, y + FALLS, along > 0.1 && colour !== PLUM ? smooth : colour)
    }
  }
  // Teeth and corners were plum round the edge. What is left of one that has been cut through is as smooth as the rest.
  const smoothed = rows.map((row, y) => row.map((colour, x) => {
    const along = (x - FALLS + 0.5 - at) / long
    const down = (y - FALLS + 0.5 - middle) / (highAt(along) || 1)
    return colour === PLUM && along > 0.1 && Math.abs(down) < 0.96 && !isHole(whole, x - FALLS, y - FALLS) ? down < -0.55 ? lit : down > 0.5 ? shade : face : colour
  }))
  for (let along = 0.16; along < 0.78; along += 0.5 / long) {
    const [x, y] = [Math.round(at + along * long) + FALLS, Math.round(middle - highAt(along) * 0.62) + FALLS]
    if (isInk(smoothed[y]?.[x]))
      put(smoothed, x, y, WHITE)
  }
  const done = edged(smoothed)
  sparkle(done, Math.min(width + FALLS * 2 - 4, Math.round(at + long) + FALLS + 2), Math.max(3, Math.round(middle - half) + FALLS - 1))
  return done
}

/** The line round a hole through the middle of something, which is still there however worn the outside of it gets. */
function isHole(whole: Rows, x: number, y: number): boolean {
  const [across, down] = [(whole[0]?.length ?? 0) / 2, whole.length / 2]
  return Math.hypot((x + 0.5 - across) / across, (y + 0.5 - down) / down) < 0.4 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([right, below]) => whole[y + below!]?.[x + right!] === null)
}

/** Down the edge of a break, in pixels: up and down, and never the same twice running. */
const JAGS = [0, 1, 3, 2, 0, 1, 2, 3, 1]
/** How far the end that went has fallen away. */
const FELL = { across: 6, down: 4 }

/** In two, with rough pale edges that would still fit together, and a crumb or two. */
function snapped(whole: Rows, at: number, goes: Goes): Rows {
  const rows = clear(whole)
  const edge = (y: number) => at - 1 + JAGS[y % JAGS.length]!
  whole.forEach((row, y) => row.forEach((colour, x) => {
    const past = x - edge(y)
    const [across, down] = past >= 0 ? [FELL.across, FELL.down] : [0, 0]
    put(rows, x + FALLS + across, y + FALLS + down, isInk(colour) && past >= -2 && past < 2 ? RAW : colour)
  }))
  const [, bottom] = span(whole, Math.max(0, at - 1)) ?? [0, whole.length]
  const face = mostly(whole, 0)
  // Only one that is lying down has anywhere for them to fall.
  for (const [across, down] of goes === 'left' || goes === 'right' ? [[0, 3], [7, 5]] as const : []) {
    for (let step = 0; step < 4; step++) {
      const [x, y] = [at + FALLS + across + step % 2, bottom + FALLS + down - 1 + Math.floor(step / 2)]
      if ((rows[y]?.[x] ?? null) === null)
        put(rows, x, y, face)
    }
  }
  return edged(rows)
}

/** Where it runs, in parts of the way along the end that went, and how much of the room under it each drip takes. */
const DRIPS = [{ along: 0.3, long: 0.55, wide: 2 }, { along: 0.74, long: 1, wide: 3 }]

/** Its end has gone soft and hung down, run a little, and set again with the drips still on it. */
function melted(whole: Rows, at: number, goes: Goes): Rows {
  if (goes === 'up' || goes === 'down')
    return meltedStanding(whole, at, goes)
  const rows = clear(whole)
  const width = whole[0]?.length ?? 0
  const long = width - at
  const [, bottom] = reach(whole, at)
  // All there is under it, less a pixel for the line round the end of a drip.
  const room = whole.length + FALLS - 2 - bottom
  const sag = Math.max(2, room * 0.45)
  const falls = (along: number) => along <= 0 ? 0 : along ** 1.5
  const face = mostly(whole, at)
  const lowest: number[] = []
  for (let x = 0; x < width; x++) {
    const along = (x + 0.5 - at) / long
    if (along <= 0) {
      whole.forEach((row, y) => put(rows, x + FALLS, y + FALLS, row[x]!))
      continue
    }
    const from = span(whole, x)
    if (!from)
      continue
    // The top of it goes down further than the bottom does, and the corner of the very end goes over altogether.
    const high = from[1] - from[0]
    const slump = high * (0.34 * falls(along) + 0.5 * Math.max(0, (along - 0.7) / 0.3) ** 2)
    const to = [Math.round(from[0] + sag * falls(along) + slump), Math.round(from[1] + sag * falls(along))] as [number, number]
    to[0] = Math.min(to[0], to[1] - 3)
    for (let y = to[0]; y < to[1]; y++) {
      const source = from[0] + Math.floor((y - to[0]) / (to[1] - to[0]) * high)
      // The line that was round it has run into the rest. It gets a new one when it has set.
      put(rows, x + FALLS, y + FALLS, whole[source]![x]! === PLUM ? face : whole[source]![x]!)
    }
    lowest[x] = to[1]
  }
  for (const { along, long: share, wide } of DRIPS) {
    const x = Math.round(at + along * long) - Math.floor(wide / 2)
    const from = Math.min(...Array.from({ length: wide }, (_, step) => lowest[x + step] ?? Infinity))
    if (from === Infinity)
      continue
    const to = from + Math.max(2, Math.round((whole.length + FALLS - 2 - from) * share))
    // It is made of whatever it ran out of.
    const drop = [from - 3, from - 2].map(y => rows[y + FALLS]?.[x + 1 + FALLS]).find(isInk) ?? face
    for (let y = from - 2; y < to; y++) {
      // It is fattest where it was going to let go.
      const fat = y >= to - 3 && y < to - 1 && to - from > 4 ? 1 : 0
      for (let across = -fat; across < wide + fat; across++)
        put(rows, x + across + FALLS, y + FALLS, across === wide + fat - 1 ? between(drop, PLUM, 0.3) : across === -fat ? between(drop, WHITE, 0.45) : drop)
    }
  }
  return edged(glazed(rows, at, long))
}

/** The light on something that ran, and set as it was: all along the top of it, just in from the edge. */
function glazed(rows: Rows, at: number, long: number): Rows {
  for (let x = at + FALLS + 1; x < at + FALLS + long - 2; x++) {
    const from = span(rows, x)
    if (from && x % 7 < 5 && isInk(rows[from[0] + 2]?.[x]))
      put(rows, x, from[0] + 2, WHITE)
  }
  return rows
}

/** Standing up it wilts, and drips off the end of where it leans to. Hanging down it stretches, and drips off the bottom. Here down is the way it goes, or the way it came. */
function meltedStanding(whole: Rows, at: number, goes: 'up' | 'down'): Rows {
  const rows = clear(whole)
  const width = whole[0]?.length ?? 0
  const long = width - at
  const face = mostly(whole, at)
  const isUp = goes === 'up'
  const newLong = isUp ? long * 0.82 : long + FALLS - 5
  const [, bottom] = reach(whole, at)
  const lean = isUp ? Math.min(FALLS - 2, whole.length + FALLS - 2 - bottom) : 0
  for (let x = 0; x < at + newLong; x++) {
    const along = x < at ? 0 : (x + 0.5 - at) / newLong
    const source = x < at ? x : Math.min(width - 1, at + Math.floor(along * long))
    const from = span(whole, source)
    if (!from)
      continue
    const high = from[1] - from[0]
    const thin = isUp ? 1 : 1 - 0.4 * Math.sin(Math.PI * Math.min(1, along * 1.1))
    const newHigh = Math.max(3, Math.round(high * thin))
    const top = Math.round(from[0] + (high - newHigh) / 2 + lean * along ** 1.8)
    for (let y = 0; y < newHigh; y++)
      put(rows, x + FALLS, top + y + FALLS, whole[from[0] + Math.floor(y / newHigh * high)]![source]!)
  }
  const tip = Math.floor(at + newLong) + FALLS
  const [first, last] = span(rows, tip - 2) ?? [0, 0]
  // Off the side it leans to, back the way it came. Or straight on down.
  const [from, to, y] = isUp ? [tip - 9, tip - 2, last - 3] : [tip - 2, tip + 3, Math.floor((first + last) / 2) - 1]
  for (let x = from; x < to; x++) {
    for (let across = 0; across < 3; across++)
      put(rows, x, y + across, across === 2 ? between(face, PLUM, 0.3) : face)
  }
  return edged(rows)
}

/** It stops, cleanly, and there is only a dotted line where the rest of it was: light and dark by turns, so it shows on anything. */
function missing(whole: Rows, at: number): Rows {
  const rows = clear(whole)
  whole.forEach((row, y) => row.forEach((colour, x) => {
    if (x < at)
      put(rows, x + FALLS, y + FALLS, isInk(colour) && x === at - 1 ? RAW : colour)
  }))
  const done = edged(rows)
  whole.forEach((row, y) => row.forEach((colour, x) => {
    const isRim = colour !== null && [row[x - 1], row[x + 1], whole[y - 1]?.[x], whole[y + 1]?.[x]].some(near => (near ?? null) === null)
    if (isRim && x > at + 1)
      put(done, x + FALLS, y + FALLS, (x + y) % 4 < 2 ? WHITE : PLUM)
  }))
  return done
}

const HOW: Record<BreakId, (whole: Rows, at: number, goes: Goes) => Rows> = { worn, snapped, melted, missing }

/** Everything from `at` on, broken like that, with `FALLS` of room all round. The end that went is always on the right here. */
export const breaking = (whole: Rows, how: BreakId, at: number, goes: Goes): Rows => HOW[how](whole, at, goes)
