import type { RaceLap, SentTrack, Steer, SteerChange, TodayResponse } from '@ld/one-lap-core'
import { SEASONS_MADE } from '@ld/one-lap-content'
import { starTimesOf } from '@ld/one-lap-core'

// Tracks, laps and tables for the tests to use.

const made = SEASONS_MADE['winter-2026']!

export const TRACK: SentTrack = { id: '2026-12-24', name: made[0]!.name, feel: 'Mixed', points: made[0]!.points, quick: made[0]!.quick, stars: starTimesOf(made[0]!.quick) }

/** Steering written down before, handed out a step at a time. */
export function steeringFrom(changes: readonly SteerChange[]) {
  let next = 0
  let steer: Steer = 0
  return (step: number): Steer => {
    if (changes[next]?.[0] === step)
      steer = changes[next++]![1]
    return steer
  }
}

export const lap = (userId: string, steps: number, more: Partial<RaceLap> = {}): RaceLap => ({ userId, steps, pace: 'normal', changes: [], setAt: '2026-12-24T09:00:00.000Z', isLate: false, isAfter: false, ...more })

const NAMES = { me: 'Jo', leah: 'Leah', marcus: 'Marcus', dad: 'Dad', sam: 'Sam' }

/** You, three mates and Sam in one group. Only the mates given laps have driven. */
export function table(laps: RaceLap[]): TodayResponse {
  return {
    now: 0,
    day: TRACK.id,
    closesAt: 0,
    track: TRACK,
    me: { id: 'me', name: 'Jo', colour: 'marigold', seasons: [] },
    drivers: Object.entries(NAMES).map(([id, name]) => ({ id, name, colour: 'marigold' })),
    crews: [{ id: 'crew', name: 'The Paddock', code: 'paddock-K7MQ2P', members: Object.keys(NAMES).map(userId => ({ userId, since: '2026-12-01' })), winners: ['leah'] }],
    laps,
  }
}
