import type { Queue, Step } from '@ld/the-queue-core'
import { ENDING, LAST_PLACE, SOUND } from '@ld/the-queue-core'

/** What can be heard while they wait. */
export type Background = 'shuffle' | 'tut' | 'urn'

/** How long until each of them may be heard again, in seconds, and how many people there were at the last shuffle. */
export type Listening = Record<Background, number> & { people: number }

const within = ({ soonest, latest }: { soonest: number, latest: number }, random: number) => soonest + (latest - soonest) * random

export function startListening(people: number, random: () => number): Listening {
  return { people, shuffle: 0, tut: within(SOUND.tut, random()), urn: within(SOUND.urn, random()) }
}

/** What's heard in the next moment. Shuffling needs somebody to have joined, and the urn has to have been bought. */
export function listen(before: Listening, queue: Pick<Queue, 'people' | 'bought'>, seconds: number, random: () => number): { after: Listening, plays: Background[] } {
  const hasJoined = Math.floor(queue.people) > Math.floor(before.people)
  const after: Listening = { people: hasJoined ? before.people : queue.people, shuffle: before.shuffle - seconds, tut: before.tut - seconds, urn: before.urn - seconds }
  const isDue: Record<Background, boolean> = {
    shuffle: hasJoined && after.shuffle <= 0,
    tut: after.tut <= 0,
    urn: after.urn <= 0 && queue.bought.includes('urn'),
  }
  const plays = (['shuffle', 'tut', 'urn'] as const).filter(sound => isDue[sound])
  for (const sound of plays)
    after[sound] = within(SOUND[sound], random())
  if (isDue.shuffle)
    after.people = queue.people
  return { after, plays }
}

/**
 * How loud the queue is, from 0 to 1. It gets quieter from place to place, and in the ending it stops a moment after the
 * counters do. At the door there's nothing at all.
 */
export function loudness(step: Step, place: number, secondsInStep: number): number {
  const isHeard = step === 'playing' || step === 'round' || (step === 'quiet' && secondsInStep < ENDING.soundStopsAfter)
  return isHeard ? SOUND.atTheDoor * (SOUND.allTheWayRound / SOUND.atTheDoor) ** (place / LAST_PLACE) : 0
}
