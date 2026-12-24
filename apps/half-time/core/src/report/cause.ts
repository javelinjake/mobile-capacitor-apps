import type { Diary } from '../grid/diary'
import type { Score } from '../grid/score'
import type { GridDay, Surge } from '../grid/types'
import { along } from '../grid/demand'
import { BLACKOUT_BELOW, PERFECT, RESERVOIR_SIZE, STEADY_WITHIN, WIND_FARM_OFF_ABOVE } from '../grid/numbers'

/** What the report puts a day down to. Each one has its own sentences in sentences.ts. */
export const CAUSES = [
  'gas-early',
  'gas-late',
  'reservoir-empty',
  'too-much',
  'a-bit-much',
  'not-enough',
  'close-call',
  'station-tripped',
  'wind-dropped',
  'crept-up',
  'hands-off',
  'dead-calm',
] as const
export type CauseId = typeof CAUSES[number]

export interface Cause {
  id: CauseId
  /** The second frequency was furthest from 50. */
  second: number
  /** The surge it happened in, if it did. */
  surge?: Surge
  /** How long before that surge the gas started to climb. */
  secondsEarly?: number
}

/** Where to look, and how much counts. None of this changes how the game plays. */
const LOOK = {
  /** Gas climbing by this much in a second is a player who has started it. */
  gasClimb: 0.05,
  /** GW gained by the time of the surge. Less than this was only a nudge. */
  worthwhile: 0.15,
  /** Starting this long before a surge counts as early. */
  earlyBy: 2,
  /** Nobody gets credit for a climb that began longer ago than this. */
  earliest: 30,
  /** This much of a full reservoir is as good as empty. */
  emptyBelow: 0.06,
  /** How far back to look for a station or the wind going. */
  back: 12,
  windFell: 0.7,
  nuclearFell: 0.5,
} as const

/** The second frequency was furthest from 50, on either side. */
export function worstSecond(diary: Diary): number {
  let worst = 0
  diary.hertz.forEach((hertz, second) => {
    if (Math.abs(hertz - PERFECT) > Math.abs(diary.hertz[worst]! - PERFECT))
      worst = second
  })
  return worst
}

/** How much of the gas on at a surge came from a climb that began at this second. */
function gainedSince(diary: Diary, second: number, surge: Surge): number {
  return diary.gas[surge.at]! - diary.gas[second]!
}

/**
 * How many seconds before a surge the player started the gas for it. 0 if they did not. It is the start of the last
 * climb that was still worth something when the surge came, whether or not the gas had got there by then.
 */
export function secondsEarly(diary: Diary, surge: Surge): number {
  const isClimbing = (second: number) => second > 0 && diary.gas[second]! - diary.gas[second - 1]! > LOOK.gasClimb
  const earliest = Math.max(0, surge.at - LOOK.earliest)

  for (let second = surge.at; second > earliest; second--) {
    if (!isClimbing(second))
      continue
    while (second > earliest && isClimbing(second))
      second--
    if (gainedSince(diary, second, surge) > LOOK.worthwhile)
      return surge.at - second
  }
  return 0
}

/** How much a line fell in the run-up to a moment. */
function fellBy(points: GridDay['wind'], second: number): number {
  return along(points, Math.max(0, second - LOOK.back)) - along(points, second)
}

function surgeDuring(day: GridDay, second: number): Surge | undefined {
  return day.surges.findLast(surge => second >= surge.at && second <= surge.at + surge.rise + surge.fade)
}

function causeOfSurge(diary: Diary, surge: Surge, second: number, score: Score): Cause {
  const early = secondsEarly(diary, surge)
  const found = { second, surge, secondsEarly: early }
  const isEmpty = diary.reservoir[second]! < RESERVOIR_SIZE * LOOK.emptyBelow
  const stayedLit = score.blackouts === 0

  if (isEmpty && !stayedLit)
    return { id: 'reservoir-empty', ...found }
  if (early >= LOOK.earlyBy)
    return { id: stayedLit ? 'gas-early' : 'not-enough', ...found }
  return { id: stayedLit ? 'close-call' : 'gas-late', ...found }
}

/** Finds the moment that mattered most, and what to put it down to. */
export function causeOf(day: GridDay, diary: Diary, score: Score): Cause {
  const second = worstSecond(diary)
  const hertz = diary.hertz[second]!

  if (Math.abs(hertz - PERFECT) <= STEADY_WITHIN)
    return { id: 'dead-calm', second }
  if (!diary.touched)
    return { id: 'hands-off', second }
  if (hertz > PERFECT)
    return { id: hertz > WIND_FARM_OFF_ABOVE ? 'too-much' : 'a-bit-much', second, surge: surgeDuring(day, second) }
  if (fellBy(day.nuclear, second) >= LOOK.nuclearFell)
    return { id: 'station-tripped', second }

  const surge = surgeDuring(day, second)
  if (surge)
    return causeOfSurge(diary, surge, second, score)
  if (diary.reservoir[second]! < RESERVOIR_SIZE * LOOK.emptyBelow && hertz < BLACKOUT_BELOW)
    return { id: 'reservoir-empty', second }
  if (fellBy(day.wind, second) >= LOOK.windFell)
    return { id: 'wind-dropped', second }
  return { id: 'crept-up', second }
}
