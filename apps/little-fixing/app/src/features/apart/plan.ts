import type { apart } from '@ld/little-fixing-core'
import type { Bits } from '@/world/art/apart'

/**
 * Where everything goes on the mat. The thing is in the middle, twice as big as it is painted, and every bit of it has a
 * place of its own waiting beside it at the size it is painted, so nothing that is down ever has to budge up. All of it is
 * counted in the pixels of the picture.
 */

type Thing = apart.Thing
export interface Slot { x: number, y: number, width: number, height: number }
export interface MatPlan {
  width: number
  height: number
  /** The top left of the thing itself. */
  thing: { x: number, y: number }
  /** Where each bit is put down, by its id. A bee has none. */
  slots: Readonly<Record<string, Slot>>
}

/** The thing is this much bigger on the bench than in the row beside it. */
export const LARGE = 2
export const WIDE = 100 * LARGE
export const HIGH = 80 * LARGE
const GAP = 3
const MARGIN = 2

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

/** The row goes under the thing, or beside it when the mat is wider than it is high. Null when it will not go. */
export function planMat(sizes: readonly Size[], width: number, height: number): MatPlan | null {
  if (width < WIDE || height < HIGH)
    return null
  const under = rowsIn(sizes, { x: MARGIN, y: HIGH + GAP, width: width - MARGIN * 2, height: height - HIGH - GAP - MARGIN })
  if (under) {
    // All of it together in the middle of the mat, with a bit of air between the thing and the row.
    const highest = Math.min(...Object.values(under).map(slot => slot.y))
    const high = Math.max(...Object.values(under).map(slot => slot.y + slot.height)) - highest
    const spare = height - HIGH - high
    const between = Math.min(Math.floor(spare / 3), 20)
    const top = Math.floor((spare - between) / 2)
    const by = top + HIGH + between - highest
    return {
      width,
      height,
      thing: { x: Math.floor((width - WIDE) / 2), y: top },
      slots: Object.fromEntries(Object.entries(under).map(([id, slot]) => [id, { ...slot, y: slot.y + by }])),
    }
  }
  const beside = rowsIn(sizes, { x: WIDE + GAP * 2, y: MARGIN, width: width - WIDE - GAP * 2 - MARGIN, height: height - MARGIN * 2 })
  return beside && { width, height, thing: { x: GAP, y: Math.floor((height - HIGH) / 2) }, slots: beside }
}

/** Points to one pixel of the picture: as big as will go, in whole dots of this screen, so that every pixel is the same size. */
export function fitMat(sizes: readonly Size[], wide: number, high: number, dots = 1): { plan: MatPlan, pixel: number } {
  for (let count = Math.floor(4 * dots); count > 0; count--) {
    const pixel = count / dots
    const plan = planMat(sizes, Math.floor(wide / pixel), Math.floor(high / pixel))
    if (plan)
      return { plan, pixel }
  }
  // A sliver of a screen: the thing itself, and the row off the edge of it.
  return { plan: planMat(sizes, 220, 400)!, pixel: Math.min(wide / 220, high / 400) }
}
