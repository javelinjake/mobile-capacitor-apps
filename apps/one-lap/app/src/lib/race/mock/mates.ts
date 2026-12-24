import type { ColourId, Pace, RaceLap, Robot, SentTrack } from '@ld/one-lap-core'
import { SEASONS_MADE } from '@ld/one-lap-content'
import { COLOURS, driveWithRobot, kindFor, raceDay } from '@ld/one-lap-core'
import { dayKeyToNumber, dayStart } from '@ld/utils/date/local-time'
import { RACE_CLOCK } from '@/lib/words'

// Everybody else in the pretend world. They are robots, so they drive the same lap each time and are never late.

export interface Mate {
  id: string
  name: string
  colour: ColourId
  robot: Robot
  /** Has not got round to today yet. */
  isLazy?: boolean
}

const mate = (id: string, name: string, colour: ColourId, robot: Robot, isLazy = false): Mate => ({ id, name, colour, robot, isLazy })

export const PADDOCK: readonly Mate[] = [
  mate('leah', 'Leah', 'gulf-coast', { near: 25, look: 0.19, dead: 0.06, every: 9 }),
  mate('marcus', 'Marcus', 'pit-lane', { near: 25, look: 0.18, dead: 0.07, every: 14 }),
  mate('priya', 'Priya', 'watermelon', { near: 24, look: 0.18, dead: 0.08, every: 17 }),
  mate('dad', 'Dad', 'racing-green', { near: 24, look: 0.17, dead: 0.10, every: 24, drifts: { chance: 0.04, steps: 40 } }),
  mate('sam', 'Sam', 'grape', { near: 25, look: 0.18, dead: 0.08, every: 16 }, true),
  mate('theo', 'Theo', 'marigold', { near: 24, look: 0.17, dead: 0.10, every: 20 }, true),
]

const WORK_NAMES = ['Kofi', 'Hannah', 'Bartholomew', 'Jess', 'Oluwaseun', 'Mike', 'Alexandra', 'Raj', 'Chloe', 'Tomasz', 'Beth', 'Christopher', 'Ines', 'Dev', 'Maddy', 'George', 'Yusuf', 'Big Dave', 'Ros']

/** Nineteen of them, with some long names: with you, as full as a group gets. */
export const WORK_LOT: readonly Mate[] = WORK_NAMES.map((name, i) => mate(`work-${i}`, name, COLOURS[(i * 3) % COLOURS.length]!.id, {
  near: 23 + i % 4,
  look: 0.16 + (i % 5) * 0.01,
  dead: 0.05 + (i % 6) * 0.01,
  every: 8 + i,
}, i % 5 === 4))

/** The driver behind the links a test opens. In none of your groups. */
export const STRANGER = mate('stranger', 'Kofi', 'racing-green', { near: 25, look: 0.19, dead: 0.05, every: 10 })
/** You, on the days before the pretend world began. */
export const PAST_YOU = mate('past-you', 'You', 'marigold', { near: 25, look: 0.18, dead: 0.07, every: 12 })

const MADE = SEASONS_MADE['winter-2026']!

/** A day's track. Outside the winter there is one for, the winter's go round again. */
export function mockTrack(day: string): SentTrack {
  const { name, points } = MADE.find(one => one.day === day) ?? MADE[dayKeyToNumber(day) % MADE.length]!
  return { day, name, points, feel: kindFor(day).feel }
}

const driven = new Map<string, Pick<RaceLap, 'steps' | 'changes'> | null>()

function robotLap({ id, robot }: Mate, day: string, pace: Pace) {
  const key = `${id} ${day} ${pace}`
  const known = driven.get(key)
  if (known !== undefined)
    return known
  const { steps, changes } = driveWithRobot(mockTrack(day), robot, pace)
  const lap = steps === null ? null : { steps, changes }
  driven.set(key, lap)
  return lap
}

/** A mate's lap of a day's track, or nothing for a day they missed. */
export function mateLap(who: Mate, day: string, pace: Pace, now: number): RaceLap | null {
  const number = [...who.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  // Whoever sent you a link has driven the day it is about.
  const missed = who.id === STRANGER.id ? false : day === raceDay(now) ? who.isLazy : (dayKeyToNumber(day) * 5 + number * 3) % 13 < 2
  // The slower car is somebody else’s idea, except for Dad.
  if (missed || (pace === 'slower' && who.id !== 'dad'))
    return null
  const lap = robotLap(who, day, pace)
  const setAt = Math.min(dayStart(day, RACE_CLOCK) + 7 * 3_600_000 + (number % 60) * 60_000, now - 1000)
  return lap && { userId: who.id, pace, ...lap, setAt: new Date(setAt).toISOString(), isLate: false, isAfter: false }
}
