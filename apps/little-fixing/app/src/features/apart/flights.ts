import type { apart } from '@ld/little-fixing-core'

/** How each kind of thing gets from where it was to where it is put down. All of it is for show: it is off as soon as you touch it. */

type Kind = apart.Kind

/** Where something is on its way, from 0 where it was to 1 where it is going, and what it is doing meanwhile. */
export interface Pose {
  /** How much of the way it has gone, and how much of its size it has lost. */
  along: number
  /** Pixels up off the mat, and to the side. */
  lift: number
  aside: number
  /** Turns, clockwise. */
  turn: number
  /** How many times as wide, and as high. */
  wide: number
  high: number
  alpha: number
}

const STILL: Pose = { along: 0, lift: 0, aside: 0, turn: 0, wide: 1, high: 1, alpha: 1 }
const ease = (through: number) => through < 0.5 ? 2 * through ** 2 : 1 - (2 - 2 * through) ** 2 / 2
const arc = (through: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, through)))

/** Milliseconds, and what happens in them. */
const OFF: Record<Kind, { takes: number, at: (through: number) => Pose }> = {
  // Three turns under your finger, and then it rolls away.
  screw: {
    takes: 760,
    at(through) {
      const out = Math.min(1, through / 0.45)
      const roll = ease(Math.max(0, (through - 0.45) / 0.55))
      return { ...STILL, along: roll, lift: 6 * out * (1 - roll) + 10 * arc(roll), turn: -3 * out + 3 * roll }
    },
  },
  panel: {
    takes: 520,
    at: through => ({ ...STILL, along: ease(through), aside: 26 * arc(through) }),
  },
  // Up, over, and down.
  clip: {
    takes: 460,
    at: through => ({ ...STILL, along: ease(through), lift: 44 * arc(through), turn: ease(through) }),
  },
  // It does not go quietly.
  spring: {
    takes: 1100,
    at(through) {
      const wobble = Math.cos(through * Math.PI * 9) * 0.45 * (1 - through) ** 1.5
      return { ...STILL, along: ease(through), lift: Math.abs(Math.sin(through * Math.PI * 3)) * 52 * (1 - through), wide: 1 + wobble, high: 1 - wobble * 0.6 }
    },
  },
  wire: {
    takes: 620,
    at: through => ({ ...STILL, along: ease(through), turn: Math.sin(through * Math.PI * 6) * 0.05 * (1 - through), lift: 10 * arc(through) }),
  },
  gear: {
    takes: 700,
    at: through => ({ ...STILL, along: ease(through), turn: ease(through), lift: 5 * arc(through) }),
  },
  bit: {
    takes: 480,
    at: through => ({ ...STILL, along: ease(through), lift: 18 * arc(through) }),
  },
  // It goes into a cloth, and the cloth goes down with the rest.
  water: {
    takes: 760,
    at: through => ({ ...STILL, along: ease(through), high: 1 - 0.5 * arc(through) }),
  },
  // Out of the top of the picture, going round and round.
  bee: {
    takes: 1500,
    at: through => ({ ...STILL, along: through, aside: Math.sin(through * Math.PI * 5) * 30, lift: 12 * Math.sin(through * Math.PI * 12) }),
  },
}

/** The first of two goes, which only moves it along: a plate slides, a bee walks, and a screw turns where it is. */
const ALONG: Partial<Record<Kind, { takes: number, at: (through: number) => Pose }>> = {
  screw: { takes: 420, at: through => ({ ...STILL, along: 1, turn: ease(through) }) },
  bee: { takes: 1100, at: through => ({ ...STILL, along: through, lift: Math.abs(Math.sin(through * Math.PI * 10)) * 3 }) },
}
const SLIDES = { takes: 300, at: (through: number): Pose => ({ ...STILL, along: ease(through) }) }

export interface Flight {
  id: string
  kind: Kind
  /** It is off, and not only further along. */
  isOff: boolean
  startedAt: number
}

const courseOf = ({ kind, isOff }: Pick<Flight, 'kind' | 'isOff'>) => isOff ? OFF[kind] : ALONG[kind] ?? SLIDES

/** How it stands at this moment. Null once it is there. */
export function poseOf(flight: Flight, now: number): Pose | null {
  const { takes, at } = courseOf(flight)
  const through = Math.max(0, now - flight.startedAt) / takes
  return through >= 1 ? null : at(through)
}

export const takesFor = (flight: Pick<Flight, 'kind' | 'isOff'>): number => courseOf(flight).takes
