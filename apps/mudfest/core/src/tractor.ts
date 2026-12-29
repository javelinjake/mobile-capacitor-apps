import type { FieldEvent, Weekend } from './state'
import { GH, GW, KIT, MH, MUD, MW, SLIDE, SUB, TRACTOR } from './config'
import { forgetFlows, wayBetween } from './flow'
import { heapUp, squareOfCell } from './mud'
import { squareOf } from './state'

const PER_SQUARE = SUB * SUB
/** How far in front of the middle of the tractor its blade is. */
export const BLADE_AHEAD = 0.62

const clampX = (x: number) => Math.min(GW - 0.35, Math.max(0.35, x))
const clampY = (y: number) => Math.min(GH - 0.35, Math.max(3.35, y))

/** Whether anything solid is on a straight line. */
export function blocked(w: Weekend, x0: number, y0: number, x1: number, y1: number): boolean {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4)
  for (let i = 1; i <= steps; i++) {
    if (w.solid[squareOf(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)])
      return true
  }
  return false
}

/**
 * Sends the tractor along a line somebody drew. It drives to the start with its blade up, then shoves whatever mud it meets
 * along the line and tips it at the end. It goes round anything in the way. Returns false if there is nowhere to go.
 */
export function sendTractor(w: Weekend, drawn: readonly (readonly [number, number])[]): boolean {
  const line: [number, number][] = []
  let length = 0
  for (const [px, py] of drawn) {
    const point: [number, number] = [clampX(px), clampY(py)]
    if (w.solid[squareOf(...point)])
      continue
    const last = line.at(-1)
    if (!last) {
      line.push(point)
      continue
    }
    const gap = Math.hypot(point[0] - last[0], point[1] - last[1])
    if (gap < 0.3)
      continue
    const way = blocked(w, ...last, ...point) ? wayBetween(w, ...last, ...point) : []
    line.push(...way, point)
    length += gap
    if (length > TRACTOR.longest)
      break
  }
  if (line.length < 2)
    return false
  const { tractor } = w
  const start = line[0]!
  const lead = blocked(w, tractor.x, tractor.y, ...start) ? [...wayBetween(w, tractor.x, tractor.y, ...start), start] : [start]
  // A new line while the blade is full: what it is holding goes along too.
  tractor.path = [...lead, ...line.slice(1)].flat()
  tractor.lead = lead.length * 2
  tractor.ploughing = false
  return true
}

/** Where the blade is now. */
export function bladeOf({ tractor }: Weekend): [number, number] {
  return [tractor.x + Math.cos(tractor.angle) * BLADE_AHEAD, tractor.y + Math.sin(tractor.angle) * BLADE_AHEAD]
}

/** Lifts what is under the blade into the load, and lets what will not fit roll off both ends. */
function scrape(w: Weekend) {
  const { tractor } = w
  const [bx, by] = bladeOf(w)
  const cos = Math.cos(tractor.angle)
  const sin = Math.sin(tractor.angle)
  const reach = Math.ceil((TRACTOR.blade / 2 + 0.3) * SUB)
  const ox = Math.floor(bx * SUB)
  const oy = Math.floor(by * SUB)
  let lifted = 0
  for (let cy = Math.max(0, oy - reach); cy <= Math.min(MH - 1, oy + reach); cy++) {
    for (let cx = Math.max(0, ox - reach); cx <= Math.min(MW - 1, ox + reach); cx++) {
      const dx = (cx + 0.5) / SUB - bx
      const dy = (cy + 0.5) / SUB - by
      const along = dx * cos + dy * sin
      const across = dy * cos - dx * sin
      if (Math.abs(across) > TRACTOR.blade / 2 || along < -0.35 || along > 0.2)
        continue
      const cell = cy * MW + cx
      const square = squareOfCell(cell)
      if (w.boards[square]) {
        lifted += w.muck[square]! * 0.02
        w.muck[square] = Math.max(0, w.muck[square]! - 0.12)
      }
      else if (w.mud[cell]! > TRACTOR.leaves) {
        lifted += (w.mud[cell]! - TRACTOR.leaves) / PER_SQUARE
        w.mud[cell] = TRACTOR.leaves
      }
    }
  }
  tractor.load += lifted
  w.tally.shifted += lifted
  const over = tractor.load - TRACTOR.holds
  if (over <= 0)
    return
  tractor.load = TRACTOR.holds
  for (const side of [-1, 1]) {
    const across = side * (TRACTOR.blade / 2 + 0.2)
    const cx = Math.floor((bx - sin * across) * SUB)
    const cy = Math.floor((by + cos * across) * SUB)
    const cell = cy * MW + cx
    const fits = cx >= 0 && cy >= 0 && cx < MW && cy < MH && !w.solid[squareOfCell(cell)] && !w.boards[squareOfCell(cell)]
    const room = fits ? Math.max(0, MUD.heap * 0.6 - w.mud[cell]!) / PER_SQUARE : 0
    const rolls = Math.min(over / 2, room)
    if (fits)
      w.mud[cell] = w.mud[cell]! + rolls * PER_SQUARE
    // No room at that end: it stays on the blade.
    tractor.load += over / 2 - rolls
  }
}

/** Whether a load tipped here goes through the hedge. */
export const tipsAway = (x: number, y: number) => x < TRACTOR.hedge || x > GW - TRACTOR.hedge || (y > GH - TRACTOR.hedge && Math.abs(x - 7.5) > 2)

/** The end of the line: into the slide, through the hedge, or in a heap. */
function tip(w: Weekend, events: FieldEvent[]) {
  const { tractor } = w
  const load = tractor.load
  if (load < 0.05)
    return
  const [x, y] = bladeOf(w)
  const slide = w.stalls.find(({ type, gx, gy }) => type === 'slide'
    && x > gx - 0.75 && x < gx + KIT.slide.w + 0.75 && y > gy - 0.75 && y < gy + KIT.slide.h + 0.75)
  tractor.load = 0
  if (slide) {
    fillSlide(w, slide.id, load)
    events.push({ kind: 'splosh', stall: slide.id, x: slide.gx + 1, y: slide.gy + 1.5, amount: load })
    return
  }
  const gone = tipsAway(x, y)
  if (!gone)
    heapUp(w, x, y, load)
  events.push({ kind: 'tip', x, y, amount: load, gone })
  forgetFlows(w)
}

export function fillSlide(w: Weekend, id: number, load: number) {
  const slide = w.stalls.find(stall => stall.id === id)
  if (slide)
    slide.fill = Math.min(1, slide.fill + load * SLIDE.perLoad)
}

/** Everybody near it hops out of the way, a bit browner, and anybody stuck is towed out as it goes by. */
function shooAway(w: Weekend): number {
  const { tractor } = w
  let ahead = 0
  for (const person of w.people) {
    if (!person.in || person.gone || person.ride > 0)
      continue
    const dx = person.x - tractor.x
    const dy = person.y - tractor.y
    const far = Math.hypot(dx, dy)
    if (far > 1.5)
      continue
    if (dx * Math.cos(tractor.angle) + dy * Math.sin(tractor.angle) > 0.3)
      ahead++
    if (far < 0.95 && far > 0.01) {
      person.stuck = 0
      const nx = person.x + dx / far * (0.95 - far) * 0.35
      const ny = person.y + dy / far * (0.95 - far) * 0.35
      if (nx > 0.1 && nx < GW - 0.1 && !w.solid[squareOf(nx, ny)]) {
        person.x = nx
        person.y = ny
      }
      if (tractor.load > 0.5)
        person.muck = Math.min(1, person.muck + 0.02)
    }
  }
  return ahead
}

export function driveTractor(w: Weekend, dt: number, events: FieldEvent[]) {
  const { tractor } = w
  if (tractor.path.length === 0)
    return
  const inTheWay = shooAway(w)
  const heavy = tractor.load / TRACTOR.holds * 0.35 + inTheWay * 0.06
  const speed = (tractor.lead > 0 ? TRACTOR.drives : TRACTOR.ploughs) * Math.max(TRACTOR.slowest, 1 - heavy)
  let left = speed * dt
  while (left > 0 && tractor.path.length > 0) {
    const dx = tractor.path[0]! - tractor.x
    const dy = tractor.path[1]! - tractor.y
    const far = Math.hypot(dx, dy)
    if (far > 0.02) {
      const turn = Math.atan2(dy, dx) - tractor.angle
      tractor.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9)
    }
    if (far > left) {
      tractor.x += dx / far * left
      tractor.y += dy / far * left
      left = 0
    }
    else {
      tractor.x += dx
      tractor.y += dy
      left -= far
      tractor.path.splice(0, 2)
      tractor.lead = Math.max(0, tractor.lead - 2)
    }
  }
  tractor.ploughing = tractor.lead === 0
  if (tractor.ploughing)
    scrape(w)
  if (tractor.path.length === 0) {
    tractor.ploughing = false
    tip(w, events)
  }
}
