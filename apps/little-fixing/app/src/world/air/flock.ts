import type { Dress } from '../art/kit/months'
import type { Area } from '../camera'
import { paintFarBee, paintFarGull, paintLeaf, paintPetal, paintStraw, paintSwift, paintThread } from '../art/months/air'
import { scatter } from '../art/paint'

/**
 * The small things in the air: leaves, petals, swifts. There are never more than `FLOCK` of them, wherever you are and
 * however big the screen is. What leaves one side of the screen comes back in at the other.
 */

export const FLOCK = 10

export interface Flying {
  x: number
  y: number
  frame: number
  /** Which of its kind it is: they are not all the same colour. */
  which: number
}

interface Kind {
  count: number
  paint: (which: number, frame: number) => HTMLCanvasElement
  /** How many of the kind there are to paint, and how many frames each has. */
  sorts: number
  frames: number
  secondsAFrame: number
  /** Where one is, in seconds since whenever. It is wrapped round the screen afterwards. */
  path: (index: number, now: number) => { x: number, y: number }
}

const roll = (index: number, salt: number) => scatter(index, 5, 920 + salt)

/** Down, slowly, and from side to side. */
function fall(speed: number): Kind['path'] {
  return (index, now) => ({
    x: roll(index, 1) * 600 - now * 5 + 9 * Math.sin(now * 1.3 + index * 1.9),
    y: roll(index, 2) * 700 + now * speed * (0.75 + 0.5 * roll(index, 3)),
  })
}

/** Along, quickly, and up and down. */
const blow: Kind['path'] = (index, now) => ({
  x: roll(index, 1) * 600 + now * (95 + 60 * roll(index, 3)),
  y: roll(index, 2) * 700 + now * 9 + 8 * Math.sin(now * 3.1 + index * 1.9),
})

const KINDS = {
  leaves: { count: 7, paint: paintLeaf, sorts: 3, frames: 3, secondsAFrame: 0.34, path: fall(15) },
  petals: { count: 6, paint: paintPetal, sorts: 3, frames: 3, secondsAFrame: 0.42, path: fall(11) },
  blownLeaves: { count: FLOCK, paint: paintLeaf, sorts: 3, frames: 3, secondsAFrame: 0.12, path: blow },
  blownPetals: { count: FLOCK, paint: paintPetal, sorts: 3, frames: 3, secondsAFrame: 0.14, path: blow },
  straw: { count: FLOCK, paint: paintStraw, sorts: 3, frames: 2, secondsAFrame: 0.16, path: blow },
  // Round and round, very fast, for no reason anybody has ever got out of them.
  swifts: {
    count: 4,
    paint: paintSwift,
    sorts: 1,
    frames: 2,
    secondsAFrame: 0.11,
    path: (index, now) => ({ x: roll(index, 1) * 140 + now * 84 + 30 * Math.sin(now * 0.9 + index), y: roll(index, 2) * 80 + 34 * Math.sin(now * 0.8 + index * 0.7) }),
  },
  bees: {
    count: 6,
    paint: paintFarBee,
    sorts: 1,
    frames: 2,
    secondsAFrame: 0.06,
    path: (index, now) => ({ x: roll(index, 1) * 600 + now * 6 + 17 * Math.sin(now * 1.1 + index * 2.1), y: roll(index, 2) * 700 + 10 * Math.sin(now * 2.3 + index) }),
  },
  gulls: {
    count: 3,
    paint: paintFarGull,
    sorts: 1,
    frames: 2,
    secondsAFrame: 0.45,
    path: (index, now) => ({ x: roll(index, 1) * 500 + now * (26 + index * 5), y: roll(index, 2) * 300 + 12 * Math.sin(now * 0.5 + index * 2) }),
  },
  threads: {
    count: 5,
    paint: paintThread,
    sorts: 3,
    frames: 2,
    secondsAFrame: 1.1,
    path: (index, now) => ({ x: roll(index, 1) * 600 + now * 9, y: roll(index, 2) * 700 + 5 * Math.sin(now * 0.6 + index) }),
  },
} satisfies Record<string, Kind>

export type Flock = keyof typeof KINDS
export const kindOf = (flock: Flock): Kind => KINDS[flock]

const ON_A_STILL_DAY: Partial<Record<Dress['month'], Flock>> = { June: 'swifts', July: 'bees', August: 'gulls', September: 'threads', October: 'leaves', April: 'petals' }
const IN_A_WIND: Partial<Record<Dress['month'], Flock>> = { September: 'blownLeaves', October: 'blownLeaves', November: 'blownLeaves', April: 'blownPetals', May: 'blownPetals' }

/** They have gone to bed by the time the lamps are lit. A leaf comes down whenever it likes. */
const HAS_A_BED: readonly Flock[] = ['swifts', 'bees', 'gulls']

/** What is about now. Nothing on a dry day in May, which is as it was drawn, and nothing flies in the wet. `lamps` is how far they are lit, from 0 to 1. */
export function flockOf({ month, weather, where }: Dress, lamps: number): Flock | null {
  if (where === 'indoors')
    return null
  if (weather === 'wind')
    return IN_A_WIND[month] ?? 'straw'
  const about = weather === 'dry' ? ON_A_STILL_DAY[month] : undefined
  return !about || (lamps > 0.5 && HAS_A_BED.includes(about)) ? null : about
}

/** How far off the screen a thing goes before it comes back in at the other side. */
const MARGIN = 14
const wrap = (value: number, from: number, span: number) => from + (((value - from) % span) + span) % span

/** Where they all are, in the place’s own pixels, on the part of it you can see. With things calm they hang where they are. */
export function flying(flock: Flock, { now, isCalm }: { now: number, isCalm: boolean }, view: Area): Flying[] {
  const { count, sorts, frames, secondsAFrame, path } = kindOf(flock)
  const time = isCalm ? 0 : now
  return Array.from({ length: count }, (_, index) => {
    const { x, y } = path(index, time)
    return {
      x: Math.round(wrap(x, view.x - MARGIN * 2, view.width + MARGIN * 3)),
      y: Math.round(wrap(y, view.y - MARGIN, view.height + MARGIN * 2)),
      frame: isCalm ? index % frames : Math.floor(time / secondsAFrame + index * 0.6) % frames,
      which: index % sorts,
    }
  })
}
