import type { FieldEvent, Weekend } from './state'
import { FIELDS, GH, GW, MH, MUD, MW, SUB } from './config'
import { at, inside, squareOf } from './state'

const PER_SQUARE = SUB * SUB
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

export const cellOf = (x: number, y: number) => Math.min(MH - 1, Math.max(0, Math.floor(y * SUB))) * MW + Math.min(MW - 1, Math.max(0, Math.floor(x * SUB)))
/** The square a cell of mud is in. */
export const squareOfCell = (cell: number) => at(Math.floor((cell % MW) / SUB), Math.floor(Math.floor(cell / MW) / SUB))

/** How bad the going is underfoot, 0 to 1: the mud, or how filthy the board over it is. */
export function footing(w: Weekend, x: number, y: number): number {
  const square = squareOf(x, y)
  return w.boards[square] ? w.muck[square]! * MUD.filthyBoard : Math.min(1, w.mud[cellOf(x, y)]!)
}

/** The average mud on a square, for working out which way is easiest. */
export function squareMud(w: Weekend, gx: number, gy: number): number {
  let sum = 0
  for (let y = gy * SUB; y < (gy + 1) * SUB; y++) {
    for (let x = gx * SUB; x < (gx + 1) * SUB; x++)
      sum += Math.min(1, w.mud[y * MW + x]!)
  }
  return sum / PER_SQUARE
}

function addTo(w: Weekend, cx: number, cy: number, amount: number) {
  if (cx < 0 || cy < 0 || cx >= MW || cy >= MH)
    return
  const cell = cy * MW + cx
  const mud = w.mud[cell]!
  if (mud < 1)
    w.mud[cell] = Math.min(1, mud + amount * (1 - 0.6 * mud))
}

/**
 * Feet on wet ground. `amount` is in squares of mud before the wet is counted, spread over a boot-width of cells. Nothing
 * happens to ground with a board on it.
 */
export function tread(w: Weekend, x: number, y: number, amount: number) {
  if (w.boards[squareOf(x, y)])
    return
  const cx = Math.floor(x * SUB)
  const cy = Math.floor(y * SUB)
  const each = amount * w.wet * PER_SQUARE
  addTo(w, cx, cy, each * 0.4)
  for (const [dx, dy] of SIDES)
    addTo(w, cx + dx, cy + dy, each * 0.15)
}

/** Puts a load of mud down as a heap round a point, spreading out as it reaches its limit. Returns what did not fit. */
export function heapUp(w: Weekend, x: number, y: number, load: number): number {
  let left = load * PER_SQUARE
  for (let reach = 2; reach <= 14 && left > 0.001; reach++) {
    const ox = Math.floor(x * SUB)
    const oy = Math.floor(y * SUB)
    for (let cy = Math.max(0, oy - reach); cy <= Math.min(MH - 1, oy + reach); cy++) {
      for (let cx = Math.max(0, ox - reach); cx <= Math.min(MW - 1, ox + reach); cx++) {
        const far = Math.hypot(cx - ox, cy - oy)
        if (far > reach || left <= 0)
          continue
        const cell = cy * MW + cx
        const square = squareOfCell(cell)
        if (w.solid[square])
          continue
        if (w.boards[square]) {
          w.muck[square] = Math.min(1, w.muck[square]! + 0.12)
          continue
        }
        // Highest in the middle, so it looks tipped rather than poured into a mould.
        const top = Math.max(0.6, MUD.heap * (1 - far / (reach + 1.5)))
        const room = Math.max(0, top - w.mud[cell]!)
        const put = Math.min(room, left)
        w.mud[cell] = w.mud[cell]! + put
        left -= put
      }
    }
  }
  return Math.max(0, left) / PER_SQUARE
}

/** Mud that stands too steep slumps into the cell beside it, sooner when it is wet. None is made or lost. */
export function ooze(w: Weekend, dt: number) {
  const { mud, wet, solid, boards } = w
  const stands = MUD.stands + (MUD.standsWet - MUD.stands) * wet
  const rate = MUD.oozes * wet * dt
  if (rate <= 0)
    return
  const slump = (a: number, b: number) => {
    const gap = mud[a]! - mud[b]!
    const over = Math.abs(gap) - stands
    if (over <= 0)
      return
    const to = squareOfCell(gap > 0 ? b : a)
    if (solid[to] || boards[to])
      return
    const moved = Math.min(over * 0.5, over * rate) * Math.sign(gap)
    mud[a] = mud[a]! - moved
    mud[b] = mud[b]! + moved
  }
  const wide = MW
  const all = mud.length
  for (let cell = 0; cell < all; cell++) {
    // Most of the field is flat most of the time, and there is no need to look twice at it.
    const here = mud[cell]!
    if ((cell + 1) % wide !== 0 && Math.abs(here - mud[cell + 1]!) > stands)
      slump(cell, cell + 1)
    if (cell + wide < all && Math.abs(mud[cell]! - mud[cell + wide]!) > stands)
      slump(cell, cell + wide)
  }
}

/** What the weather does to the ground: soaking in, draining, drying out, and running downhill on a slope. */
export function weather(w: Weekend, raining: boolean, dt: number) {
  const { wet, slope } = FIELDS[w.field]
  w.wet += ((raining ? 1 : wet) - w.wet) * dt * (raining ? MUD.soak : MUD.drain)
  if (raining) {
    for (let square = 0; square < w.muck.length; square++) {
      if (w.muck[square]! > 0)
        w.muck[square] = Math.max(0, w.muck[square]! - MUD.rinses * dt)
    }
    if (slope === 0)
      return
    for (let cell = MW * SUB; cell < w.mud.length; cell++) {
      const mud = w.mud[cell]!
      if (mud < 1 && !w.boards[squareOfCell(cell)])
        w.mud[cell] = Math.min(1, mud + dt * slope * (Math.floor(cell / MW) / MH) * (0.15 + Math.min(1, w.mud[cell - MW * SUB]!)))
    }
    return
  }
  const { mud } = w
  const dries = dt * MUD.dries
  for (let cell = 0; cell < mud.length; cell++) {
    if (mud[cell]! > 0)
      mud[cell] = Math.max(0, mud[cell]! - dries)
  }
}

/** A crew's armful of straw: most of the mud round about soaks into it, and the boards get a sweep. */
export function strawDown(w: Weekend, x: number, y: number) {
  const reach = MUD.strawReach * SUB
  const ox = x * SUB
  const oy = y * SUB
  for (let cy = Math.max(0, Math.floor(oy - reach)); cy <= Math.min(MH - 1, Math.ceil(oy + reach)); cy++) {
    for (let cx = Math.max(0, Math.floor(ox - reach)); cx <= Math.min(MW - 1, Math.ceil(ox + reach)); cx++) {
      if (Math.max(Math.abs(cx + 0.5 - ox), Math.abs(cy + 0.5 - oy)) <= reach)
        w.mud[cy * MW + cx] = Math.min(1, w.mud[cy * MW + cx]!) * MUD.strawLeaves
    }
  }
  for (let gy = Math.floor(y - 1); gy <= Math.floor(y + 1); gy++) {
    for (let gx = Math.floor(x - 1); gx <= Math.floor(x + 1); gx++) {
      if (inside(gx, gy))
        w.muck[at(gx, gy)] = w.muck[at(gx, gy)]! * MUD.strawLeaves
    }
  }
}

/** Churns up a patch of squares at once: sheep, badgers, a petting zoo. */
export function churn(w: Weekend, x0: number, y0: number, x1: number, y1: number, amount: number, events?: FieldEvent[]) {
  for (let y = y0 * SUB; y < y1 * SUB; y++) {
    for (let x = x0 * SUB; x < x1 * SUB; x++) {
      const cell = y * MW + x
      if (!w.boards[squareOfCell(cell)])
        w.mud[cell] = Math.max(w.mud[cell]!, Math.min(1, w.mud[cell]! + amount))
    }
  }
  events?.push({ kind: 'splat', x: (x0 + x1) / 2, y: (y0 + y1) / 2, amount: 1 })
}

/** Where the cows stood all week. Deep in the middle, ragged at the edge, and there before anybody has set foot in the field. */
export function layBog(w: Weekend) {
  const { x, y, wide, long } = FIELDS[w.field].bog
  for (let cell = 0; cell < w.mud.length; cell++) {
    const dx = ((cell % MW + 0.5) / SUB - x) / wide
    const dy = ((Math.floor(cell / MW) + 0.5) / SUB - y) / long
    const round = Math.atan2(dy, dx)
    const edge = 1 + 0.13 * Math.sin(round * 3 + w.seed) + 0.08 * Math.sin(round * 7 + w.seed * 2)
    w.mud[cell] = Math.max(w.mud[cell]!, Math.min(1, MUD.bog * (1 - Math.hypot(dx, dy) / edge)))
  }
}

/** All the mud there is, in squares. */
export function totalMud(w: Weekend): number {
  let sum = 0
  for (const mud of w.mud)
    sum += mud
  return sum / PER_SQUARE
}

/** How much of the open field is properly muddy, 0 to 1. */
export function muddyShare(w: Weekend): number {
  let muddy = 0
  let open = 0
  for (let gy = 0; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      if (w.solid[at(gx, gy)])
        continue
      open++
      if (!w.boards[at(gx, gy)] && squareMud(w, gx, gy) > 0.35)
        muddy++
    }
  }
  return muddy / open
}
