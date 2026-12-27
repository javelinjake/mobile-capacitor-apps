import type { Rng } from '@ld/utils/random/rng'
import rules from './trees.json'

/**
 * A beat is knocks with short gaps and waits between them, and the waits are the whole of it: “knock-knock, knock” and
 * “knock, knock-knock” are three knocks each. So it is only ever written down as what comes between one knock and the next.
 */

/** 1 is straight on, 2 is a wait. There is one fewer of them than there are knocks. */
export type Gap = 1 | 2
export type Beat = readonly Gap[]

/** How many knocks there are in each go before the next wait: 2, 1, 3 is “knock-knock, knock, knock-knock-knock”. */
export function groupsOf(beat: Beat): number[] {
  return beat.reduce<number[]>((groups, gap) => gap === 2 ? [...groups, 1] : [...groups.slice(0, -1), groups.at(-1)! + 1], [1])
}

/** In how many places two beats are not the same. */
export const apart = (one: Beat, other: Beat): number => one.filter((gap, index) => gap !== other[index]).length

/** Every beat of so many knocks that a person could hold in their head: some waits, not too many, and never a long run without one. */
export function everyBeat(knocks: number, [fewest, most]: readonly [number, number]): Beat[] {
  const all = Array.from({ length: 2 ** (knocks - 1) }, (_, number): Beat => Array.from({ length: knocks - 1 }, (_gap, bit) => number >> bit & 1 ? 2 : 1))
  return all.filter((beat) => {
    const waits = beat.filter(gap => gap === 2).length
    return waits >= fewest && waits <= most && Math.max(...groupsOf(beat)) <= rules.mostTogether
  })
}

/** The one Fitz taps, and two more that are plainly not it nor each other, in any order. */
export function beatAndChoices(dice: Rng, knocks: number, waits: readonly [number, number]): { beat: Beat, choices: Beat[] } {
  const isPlain = (one: Beat, other: Beat) => apart(one, other) >= rules.differBy
  const [beat, ...rest] = dice.shuffle(everyBeat(knocks, waits)) as [Beat, ...Beat[]]
  const others = rest.filter(other => isPlain(beat, other))
  const pairs = others.flatMap((one, index) => others.slice(index + 1).filter(other => isPlain(one, other)).map(other => [one, other]))
  return { beat, choices: dice.shuffle([beat, ...pairs[0]!]) }
}

/** When each knock comes, in seconds from the first. */
export function knocksAt(beat: Beat, isSlower = false): number[] {
  const { short, long, slower } = rules.tempo
  return beat.reduce<number[]>((times, gap) => [...times, times.at(-1)! + (gap === 2 ? long : short) * (isSlower ? slower : 1)], [0])
}

/** The quiet after the last one, before it is your turn. */
export const REST = rules.tempo.rest

/** Somebody who has stopped this long half way through is starting again, and nobody counts it. */
export const STARTS_AGAIN_AFTER = rules.ear.startsAgainAfter

/** How unlike a beat what you tapped was, whatever speed you tapped it at: 0 is exactly it. */
export function unlike(times: readonly number[], beat: Beat): number {
  const gaps = times.slice(1).map((time, index) => time - times[index]!)
  const pace = gaps.reduce((sum, gap) => sum + gap, 0) / beat.reduce<number>((sum, gap) => sum + gap, 0)
  if (gaps.length !== beat.length || !(pace > 0))
    return Infinity
  return Math.sqrt(gaps.reduce((sum, gap, index) => sum + (gap / pace - beat[index]!) ** 2, 0) / gaps.length)
}

/**
 * Which of them you were tapping. It is only ever whichever of the three yours was most like, at any speed, so nobody has to
 * be a drummer. Null is for something that was not much like any of them, and that costs nothing either.
 */
export function heardAs(times: readonly number[], choices: readonly Beat[]): Beat | null {
  const [nearest] = [...choices].sort((one, other) => unlike(times, one) - unlike(times, other))
  return nearest && unlike(times, nearest) <= rules.ear.slack ? nearest : null
}
