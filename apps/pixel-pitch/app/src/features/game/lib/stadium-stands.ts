/** The stands round the stadium picture, level by level. Pure layout, so each level's look can be tested. */

export const HAZARD = '#ffd23f'
export const DARK = '#1b1f3b'
export const STEEL = '#9aa3b5'
const ROOF_LINE = '#5d6680'

/**
 * A strip of a stand in its own terms: `a` along the pitch side (0 is the pitch corner), `d` out from the pitch,
 * `len` along and `thick` out.
 */
export interface Strip { a: number, d: number, len: number, thick: number, fill: string, key: string }

/** A band of a stand that runs the whole way along it, `d` out from the pitch and `thick` deep: a row of seats, the roof. */
export interface Row { d: number, thick: number, fill: string, key: string }

/**
 * The bands a stand of a level is built from, front to back: a rail of seats (1), a terrace (2), a terrace under a
 * roof lip (3), a main stand under a full roof (4), a second tier over a row of executive boxes (5), a bigger two-tier
 * stand (6) and a grand stand (7). `kit` colours the seats; the boxes and roof show the step even in a one-colour kit.
 * The corners of the ground are built from the same bands (`cornerRows`), so a corner matches the stands beside it.
 */
export function standRows(level: number, kit: readonly [string, string]): Row[] {
  if (level <= 0)
    return []
  const rows: Row[] = []
  const tiers = level >= 5
  // Seat rows: one kit colour for a terrace, the lower and upper tier in the two kit colours on a two-tier stand.
  const seatRows = level >= 7 ? [0, 1, 2, 4, 5, 6] : level >= 6 ? [0, 1, 2, 4, 5] : level >= 5 ? [0, 1, 2, 4] : Array.from({ length: Math.min(level, 4) }, (_, row) => row)
  for (const row of seatRows)
    rows.push({ key: `seat-${row}`, d: row, thick: 1, fill: tiers ? (row < 3 ? kit[0] : kit[1]) : (row % 2 === 0 ? kit[0] : kit[1]) })
  // The front wall along the pitch.
  rows.push({ key: 'wall', d: 0, thick: 0.25, fill: '#f4f4f4' })
  // The executive boxes between the tiers.
  if (tiers)
    rows.push({ key: 'boxes', d: 3, thick: 1, fill: DARK })
  // The roof: a lip at the back of a terrace, then a full roof behind the top row.
  if (level === 3)
    rows.push({ key: 'lip', d: 3, thick: 0.6, fill: STEEL })
  if (level >= 4)
    rows.push({ key: 'roof', d: Math.min(level, 7), thick: 1, fill: STEEL })
  return rows
}

/** How far a stand of this level reaches out from the pitch. */
export function standDepth(level: number): number {
  return Math.max(0, ...standRows(level, ['', '']).map(row => row.d + row.thick))
}

/**
 * Every level of stand drawn along a side `along` long: its bands (`standRows`), with the details that only run along
 * a side: aisles up through the seats, lit windows in the boxes, trusses on the roof and, on a grand stand, a
 * floodlight pylon at each end of the roof.
 */
export function standStrips(level: number, along: number, kit: readonly [string, string]): Strip[] {
  const strips: Strip[] = standRows(level, kit).map(row => ({ ...row, a: 0, len: along }))
  if (strips.length === 0)
    return strips
  const tiers = level >= 5
  if (level >= 2) {
    const lower = tiers ? 3 : Math.min(level, 4)
    for (let a = 6; a < along; a += 8) {
      strips.push({ key: `aisle-${a}`, a, d: 0.25, len: 0.6, thick: lower - 0.25, fill: DARK })
      if (tiers && a + 4.6 <= along)
        strips.push({ key: `upper-aisle-${a}`, a: a + 4, d: 4, len: 0.6, thick: Math.min(level, 7) - 4, fill: DARK })
    }
  }
  if (tiers) {
    for (let a = 1; a < along - 1; a += 3)
      strips.push({ key: `window-${a}`, a, d: 3.3, len: 1, thick: 0.4, fill: HAZARD })
  }
  if (level >= 4) {
    const back = Math.min(level, 7)
    for (let a = 2; a < along; a += 4)
      strips.push({ key: `truss-${a}`, a, d: back, len: 0.3, thick: 1, fill: ROOF_LINE })
  }
  if (level >= 7) {
    strips.push({ key: 'pylon-a', a: 0, d: 7, len: 1.5, thick: 1, fill: HAZARD })
    strips.push({ key: 'pylon-b', a: along - 1.5, d: 7, len: 1.5, thick: 1, fill: HAZARD })
  }
  return strips
}

/**
 * The corner of the ground between two stands: built up to the smaller of the two, from the same bands, so it joins
 * them with no gap and never overhangs the smaller one. Nothing is built until both stands have a level.
 */
export function cornerRows(levelA: number, levelB: number, kit: readonly [string, string]): Row[] {
  return standRows(Math.min(levelA, levelB), kit).filter(row => row.key !== 'wall')
}

/** A box on the picture. */
export interface Box { x: number, y: number, w: number, h: number }

/**
 * Where a corner band goes: an L round the pitch corner at (`cx`, `cy`), opening outward in the directions `sx`, `sy`
 * (each 1 or −1). Band `d` deep and `thick` thick takes the cells whose distance out from the corner, along either
 * axis, is from `d` to `d + thick`: one arm along the stand on one side, one along the other.
 */
export function cornerBoxes(corner: { cx: number, cy: number, sx: 1 | -1, sy: 1 | -1 }, row: Pick<Row, 'd' | 'thick'>): Box[] {
  const { cx, cy, sx, sy } = corner
  const place = (ox: number, oy: number, w: number, h: number): Box => ({
    x: sx > 0 ? cx + ox : cx - ox - w,
    y: sy > 0 ? cy + oy : cy - oy - h,
    w,
    h,
  })
  const { d, thick } = row
  const arms = [place(0, d, d + thick, thick)]
  if (d > 0)
    arms.push(place(d, 0, thick, d))
  return arms
}
