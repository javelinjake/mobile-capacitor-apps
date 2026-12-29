import type { KitType, Stall, StallType, Weekend } from './state'
import { DAYS, FIELDS, GH, KIT, SLIDE } from './config'
import { forgetFlows } from './flow'
import { at, inside } from './state'

/** A board bought today can still go back; one that has been walked on cannot. */
const NEW_BOARD = 2
const OLD_BOARD = 1

export const priceOf = (w: Weekend, type: KitType): number => type === 'boards' ? DAYS[w.day].boards : KIT[type].cost

/** The squares a stall stands on. */
export function squaresOf(type: KitType, gx: number, gy: number): [number, number][] {
  const { w, h } = KIT[type]
  return Array.from({ length: w * h }, (_, i) => [gx + i % w, gy + Math.floor(i / w)])
}

/** The squares that have to stay clear for people to use it: the line, and the splash at the bottom of the slide. */
function clearFor(type: StallType, gx: number, gy: number): [number, number][] {
  return type === 'slide' ? [[gx, gy - 1], [gx + 1, gy - 1], [gx, gy + 3], [gx + 1, gy + 3]] : [[gx, gy + 1], [gx + 1, gy + 1]]
}

/** Why something cannot go there, or null if it can. */
export function whyNot(w: Weekend, type: KitType, gx: number, gy: number): 'money' | 'place' | null {
  const { river } = FIELDS[w.field]
  const squares = squaresOf(type, gx, gy)
  if (squares.some(([x, y]) => !inside(x, y) || w.solid[at(x, y)]))
    return 'place'
  if (type === 'boards') {
    if (w.boards[at(gx, gy)])
      return 'place'
    return w.money < priceOf(w, type) ? 'money' : null
  }
  for (const [x, y] of squares) {
    // Nothing right in front of the stage, by the gate, on a board, or on the river's banks.
    if ((y < 8 && x > 2 && x < 12) || y > 17 || w.boards[at(x, y)] || (river !== null && Math.abs(y - river) < 2 && (y === river || y + 1 === river)))
      return 'place'
  }
  if (clearFor(type, gx, gy).some(([x, y]) => !inside(x, y) || y >= GH - 1 || w.solid[at(x, y)]))
    return 'place'
  // Nor on the squares somebody else's line needs.
  const taken = new Set(squares.map(([x, y]) => at(x, y)))
  if (w.stalls.some(stall => clearFor(stall.type, stall.gx, stall.gy).some(([x, y]) => taken.has(at(x, y)))))
    return 'place'
  return w.money < KIT[type].cost ? 'money' : null
}

export const canPut = (w: Weekend, type: KitType, gx: number, gy: number) => whyNot(w, type, gx, gy) === null

/** Puts something on the field and pays for it. `free` is for what the farm comes with. */
export function putKit(w: Weekend, type: KitType, gx: number, gy: number, free = false): boolean {
  if (!free && !canPut(w, type, gx, gy))
    return false
  const price = free ? 0 : priceOf(w, type)
  w.money -= price
  w.spent += price
  if (type === 'boards') {
    w.boards[at(gx, gy)] = free ? OLD_BOARD : NEW_BOARD
    w.muck[at(gx, gy)] = 0
  }
  else {
    for (const [x, y] of squaresOf(type, gx, gy))
      w.solid[at(x, y)] = 1
    w.stalls.push({ id: w.nextId++, type, gx, gy, line: [], uses: 0, shut: false, fresh: !free, fill: type === 'slide' ? SLIDE.starts : 0 })
  }
  forgetFlows(w)
  return true
}

/** The stall standing on a square. */
export function stallAt(w: Weekend, gx: number, gy: number): Stall | undefined {
  return w.stalls.find(stall => gx >= stall.gx && gx < stall.gx + KIT[stall.type].w && gy >= stall.gy && gy < stall.gy + KIT[stall.type].h)
}

/** Sends back whatever was bought today on this square, for all of its money. Returns what it was. */
export function takeBack(w: Weekend, gx: number, gy: number): KitType | null {
  if (w.phase === 'live' || !inside(gx, gy))
    return null
  const stall = stallAt(w, gx, gy)
  if (stall?.fresh) {
    w.stalls.splice(w.stalls.indexOf(stall), 1)
    for (const [x, y] of squaresOf(stall.type, stall.gx, stall.gy))
      w.solid[at(x, y)] = 0
    refund(w, stall.type)
    return stall.type
  }
  if (!stall && w.boards[at(gx, gy)] === NEW_BOARD) {
    w.boards[at(gx, gy)] = 0
    refund(w, 'boards')
    return 'boards'
  }
  return null
}

function refund(w: Weekend, type: KitType) {
  w.money += priceOf(w, type)
  w.spent -= priceOf(w, type)
  forgetFlows(w)
}

/** Once the gates open, everything on the field is yours. */
export function settleKit(w: Weekend) {
  for (const stall of w.stalls)
    Object.assign(stall, { fresh: false, line: [], uses: 0, shut: false })
  for (let square = 0; square < w.boards.length; square++) {
    if (w.boards[square])
      w.boards[square] = OLD_BOARD
  }
}

/** How many people what is on the field will look after. */
const LOOKS_AFTER = { bar: 380, loos: 420, chips: 620 } as const
export const enoughFor = (w: Weekend, type: keyof typeof LOOKS_AFTER) => w.stalls.filter(stall => stall.type === type).length * LOOKS_AFTER[type]
