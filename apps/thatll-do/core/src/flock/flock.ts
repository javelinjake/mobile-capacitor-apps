import type { Field, Flock } from './types'
import { zoneAt } from './crossings'
import { EWE, FLOCK, LAMB, RAM } from './numbers'

/** Where a group of sheep starts, as a share of the field's width and height. */
export interface Lot { x: number, y: number }

export interface FlockMix {
  lambs?: number
  rams?: number
  lots?: readonly Lot[]
}

const MIDDLE: Lot = { x: 0.5, y: 0.62 }
const EDGE = 12

function emptyFlock(count: number, field: Field): Flock {
  return {
    count,
    x: new Float64Array(count),
    y: new Float64Array(count),
    vx: new Float64Array(count),
    vy: new Float64Array(count),
    fright: new Float64Array(count),
    home: new Uint8Array(count),
    kind: new Uint8Array(count),
    dog: { x: field.width / 2, y: field.height - 30, vx: 0, vy: 0 },
    car: null,
    seconds: 0,
  }
}

/** The highest and lowest a lot's sheep may start, so none begins over a wall from the rest of its lot. */
function roomFor(field: Field, y: number): [top: number, bottom: number] {
  let top = field.wallY + 24
  let bottom = field.height - EDGE
  for (const crossing of field.crossings) {
    if (crossing.y < y)
      top = Math.max(top, crossing.y + crossing.half + EDGE)
    else
      bottom = Math.min(bottom, crossing.y - crossing.half - EDGE)
  }
  return [top, bottom]
}

/** The sheep at the start of a field, in their lots, and the dog at the bottom. `random` gives numbers from 0 to 1. */
export function makeFlock(count: number, field: Field, random: () => number, { lambs = 0, rams = 0, lots = [MIDDLE] }: FlockMix = {}): Flock {
  const flock = emptyFlock(count, field)
  const spread = 13 * Math.sqrt(count / lots.length) * 0.62 + 12
  const rooms = lots.map(lot => roomFor(field, lot.y * field.height))
  for (let i = 0; i < count; i++) {
    const lot = lots[i % lots.length]
    const [top, bottom] = rooms[i % lots.length]
    const r = Math.sqrt(random()) * spread
    const angle = random() * 6.283
    flock.x[i] = Math.min(field.width - EDGE, Math.max(EDGE, field.width * lot.x + r * Math.cos(angle) * 1.25))
    flock.y[i] = Math.min(bottom, Math.max(top, field.height * lot.y + r * Math.sin(angle) * 0.8))
    flock.kind[i] = i < lambs ? LAMB : i < lambs + rams ? RAM : EWE
  }
  return flock
}

/** A flock with every sheep exactly where it is put, for tests and for pictures. */
export function flockOf(sheep: { x: number, y: number, kind?: number }[], field: Field, dog: { x: number, y: number }): Flock {
  const flock = emptyFlock(sheep.length, field)
  sheep.forEach(({ x, y, kind = EWE }, i) => {
    flock.x[i] = x
    flock.y[i] = y
    flock.kind[i] = kind
    flock.home[i] = y < field.wallY - 8 ? 1 : 0
  })
  flock.dog = { ...dog, vx: 0, vy: 0 }
  return flock
}

export function countHome(flock: Flock): number {
  let home = 0
  for (let i = 0; i < flock.count; i++)
    home += flock.home[i]
  return home
}

/** The furthest zone down the field that still has a sheep in it, or -1 when they are all home. */
export function lastZone(flock: Flock, field: Field): number {
  let last = -1
  for (let i = 0; i < flock.count; i++) {
    if (!flock.home[i])
      last = Math.max(last, zoneAt(field, flock.y[i]))
  }
  return last
}

/** How many sheep the dog is right on top of: inside the ring that "Show the fear ring" draws. They will scatter. */
export function countPanicked({ count, x, y, home, dog }: Flock): number {
  let panicked = 0
  for (let i = 0; i < count; i++) {
    const dx = x[i] - dog.x
    const dy = y[i] - dog.y
    if (!home[i] && dx * dx + dy * dy < FLOCK.panic * FLOCK.panic)
      panicked++
  }
  return panicked
}
