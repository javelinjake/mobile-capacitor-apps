import type { Bits } from '@/world/art/apart'
import { apart } from '@ld/little-fixing-core'
import { maskOf } from './mask'

/**
 * Where everything goes on the mat. The thing is in the middle, two or three times as big as it is painted, and every bit of
 * it has a place of its own waiting beside it at the size it is painted, so nothing that is down ever has to budge up. All of
 * it is counted in the pixels of the picture.
 */

type Thing = apart.Thing
export interface Slot { x: number, y: number, width: number, height: number }
export interface MatPlan {
  width: number
  height: number
  /** The top left of the sheet the thing is painted on, which can be off the mat when the corner of it is empty. */
  thing: { x: number, y: number }
  /** How many times as big the thing is as a bit in the row beside it. */
  large: number
  /** Where each bit is put down, by its id. A bee has none. */
  slots: Readonly<Record<string, Slot>>
}

/** Every thing is painted on a sheet this big, and nearly all of them leave some of it empty. */
export const SHEET: Slot = { x: 0, y: 0, width: 100, height: 80 }
/** The thing can be this many times as big as the bits in the row. Twice is nicer to look at, and three is easier to put a thumb on. */
const TIMES = [2, 3]
const GAP = 3
const MARGIN = 2
/** Round the thing itself, so that it never touches the side. */
const EDGE = 1

interface Size { id: string, width: number, height: number }

/** Each bit once it is lying down. */
export function sizesOf(thing: Thing, { laid = {} }: Pick<Bits, 'laid'>): Size[] {
  return thing.pieces.filter(({ kind }) => kind !== 'bee').map(({ id, at: [, , width, height] }) => ({ id, width: laid[id]?.width ?? width, height: laid[id]?.height ?? height }))
}

/** One column of a row: one bit, or two that are short enough to go one above the other. */
interface Column { bits: Size[], width: number, height: number }
interface Row { columns: Column[], width: number, height: number }

const highOf = (column: Column, bit: Size) => column.height + GAP + bit.height

/** The tallest first, and anything small tucked in under something short, as anybody would who was enjoying it. */
function tidied(sizes: readonly Size[], width: number): Row[] {
  const rows: Row[] = []
  for (const bit of sizes.toSorted((a, b) => b.height - a.height || b.width - a.width)) {
    const under = rows.flatMap(row => row.columns.filter(column => bit.width <= column.width && highOf(column, bit) <= row.height))[0]
    const row = rows.find(one => one.width + GAP + bit.width <= width)
    if (under) {
      under.height = highOf(under, bit)
      under.bits.push(bit)
    }
    else if (row) {
      row.columns.push({ bits: [bit], width: bit.width, height: bit.height })
      row.width += GAP + bit.width
    }
    else {
      rows.push({ columns: [{ bits: [bit], width: bit.width, height: bit.height }], width: bit.width, height: bit.height })
    }
  }
  return rows
}

/** Rows of them, in the middle of this much of the mat. Null when there is no room for them all. */
function rowsIn(sizes: readonly Size[], area: Slot): Record<string, Slot> | null {
  const rows = tidied(sizes, area.width)
  const high = rows.reduce((sum, row) => sum + row.height, 0)
  const spare = area.height - high - GAP * (rows.length - 1)
  if (spare < 0 || rows.some(row => row.width > area.width))
    return null
  const between = GAP + Math.min(8, Math.floor(spare / (rows.length + 1)))
  let y = area.y + Math.floor((area.height - high - between * (rows.length - 1)) / 2)
  const slots: Record<string, Slot> = {}
  for (const row of rows) {
    const apart = GAP + Math.min(10, Math.floor((area.width - row.width) / (row.columns.length + 1)))
    let x = area.x + Math.floor((area.width - row.width - (apart - GAP) * (row.columns.length - 1)) / 2)
    for (const column of row.columns) {
      let down = y + Math.floor((row.height - column.height) / 2)
      for (const { id, width, height } of column.bits) {
        slots[id] = { x: x + Math.floor((column.width - width) / 2), y: down, width, height }
        down += height + GAP
      }
      x += column.width + apart
    }
    y += row.height + between
  }
  return slots
}

/**
 * How much of its sheet a thing fills, so that a small one is drawn as large as a big one. It is everything that is painted
 * of the shell, and every place any bit of it can be while it is still on.
 */
export function filledBy(thing: Thing, shell: HTMLCanvasElement): Slot {
  const isIn = maskOf(shell)
  if (!isIn)
    return SHEET
  const boxes = [thing.failed.at, ...thing.pieces.flatMap(piece => [piece.at, apart.whereItIs(piece, [piece.id])])]
  let [left, top] = [Math.min(...boxes.map(([x]) => x)), Math.min(...boxes.map(([, y]) => y))]
  let [right, bottom] = [Math.max(...boxes.map(([x, , wide]) => x + wide)), Math.max(...boxes.map(([, y, , high]) => y + high))]
  for (let y = 0; y < SHEET.height; y++) {
    for (let x = 0; x < SHEET.width; x++) {
      if (isIn(x, y))
        [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)]
    }
  }
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** The row goes under the thing, or beside it when the mat is wider than it is high. Null when it will not go. */
export function planMat(sizes: readonly Size[], filled: Slot, large: number, width: number, height: number): MatPlan | null {
  const [wide, high] = [filled.width * large, filled.height * large]
  if (width < wide + EDGE * 2 || height < high + EDGE * 2)
    return null
  /** Where its sheet starts, for the part that is filled to start here. */
  const sheetAt = (x: number, y: number) => ({ x: x - filled.x * large, y: y - filled.y * large })
  const under = rowsIn(sizes, { x: MARGIN, y: high + GAP, width: width - MARGIN * 2, height: height - high - GAP - MARGIN })
  if (under) {
    // All of it together in the middle of the mat, with a bit of air between the thing and the row.
    const highest = Math.min(...Object.values(under).map(slot => slot.y))
    const rows = Math.max(...Object.values(under).map(slot => slot.y + slot.height)) - highest
    const spare = height - high - rows
    const between = Math.min(Math.floor(spare / 3), 20)
    const top = Math.max(EDGE, Math.floor((spare - between) / 2))
    const by = top + high + between - highest
    return {
      width,
      height,
      large,
      thing: sheetAt(Math.floor((width - wide) / 2), top),
      slots: Object.fromEntries(Object.entries(under).map(([id, slot]) => [id, { ...slot, y: slot.y + by }])),
    }
  }
  const beside = rowsIn(sizes, { x: wide + GAP * 2, y: MARGIN, width: width - wide - GAP * 2 - MARGIN, height: height - MARGIN * 2 })
  return beside && { width, height, large, thing: sheetAt(GAP, Math.floor((height - high) / 2)), slots: beside }
}

/** Points to one pixel of the picture: as big as will go, in whole dots of this screen, so that every pixel is the same size. */
export function fitMat(sizes: readonly Size[], filled: Slot, wide: number, high: number, dots = 1): { plan: MatPlan, pixel: number } {
  const pixels = Array.from({ length: Math.floor(4 * dots) }, (_, index) => (index + 1) / dots)
  // The thing first, as large as there is any way to have it, and then the row beside it.
  const ways = pixels.flatMap(pixel => TIMES.map(large => ({ pixel, large }))).toSorted((a, b) => b.pixel * b.large - a.pixel * a.large || a.large - b.large)
  for (const { pixel, large } of ways) {
    const plan = planMat(sizes, filled, large, Math.floor(wide / pixel), Math.floor(high / pixel))
    if (plan)
      return { plan, pixel }
  }
  // A sliver of a screen: the thing itself, and the row off the edge of it.
  return { plan: planMat(sizes, filled, 2, 220, 400)!, pixel: Math.min(wide / 220, high / 400) }
}
