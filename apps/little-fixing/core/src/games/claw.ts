import type { Save, Village } from '../rules/types'
import type { PrizeKind } from './numbers'
import type { Prize } from './prizes'
import { createDice } from '../rules/dice'
import { isNeatJob, whatShows } from '../rules/neat'
import { canPlay, missed, OPENS_WITH } from './goes'
import { CLAW } from './numbers'
import { prizeOf, prizesToday, win } from './prizes'

/**
 * The claw in Mr Cole's arcade. Slide it along, slide it back, and drop it. There is no hurry and nothing to time: how
 * well it holds on goes by the finger you fitted, by what it has hold of, and by whether it came down on the middle.
 */

/** Where the claw is hanging: how far along, from the chute, and how far back, from the glass. */
export interface Over {
  across: number
  back: number
}

/** Something on the floor of the case. The bear is not a prize. He lives there. */
export interface InCase extends Over {
  prize: Prize | null
}

/** By the chute, at the front. */
export const CLAW_STARTS: Over = { across: 0, back: 0 }

/**
 * What is in the case today. It changes in the night, all but the bear. There is an egg in place of a finish while there are
 * none to be had, so it is never as good as empty.
 */
export function caseToday(village: Village, save: Save, prizes = prizesToday(village, save, 'claw')): InCase[] {
  const dice = createDice(save, 'case')
  const isDuckDay = dice.int(1, CLAW.duckOneDayIn) === 1
  const kinds: [PrizeKind, number][] = [['duck', isDuckDay ? 1 : 0], ['egg', CLAW.eggs], ['finish', CLAW.finishes], ['card', 1]]
  const inside = kinds.flatMap(([kind, count]) => Array.from({ length: count }, (_, number) => prizeOf(kind, prizes, number) ?? (kind === 'finish' ? { kind: 'egg' as const } : [])).flat())
  const spots = dice.shuffle(CLAW.spots)
  const things = inside.map((prize, index): InCase => ({ prize, across: spots[index]![0], back: spots[index]![1] }))
  return [...things, { prize: null, across: CLAW.bear[0], back: CLAW.bear[1] }]
}

const between = (value: number, most: number) => Math.max(0, Math.min(most, value))

/** As far as the glass lets it, and no further. The same place back when it did not move. */
export function slideTo(from: Over, to: Partial<Over>): Over {
  const across = between(to.across ?? from.across, CLAW.across - 1)
  const back = between(to.back ?? from.back, CLAW.back - 1)
  return across === from.across && back === from.back ? from : { across, back }
}

export const slideBy = (from: Over, by: Partial<Over>): Over => slideTo(from, { across: from.across + (by.across ?? 0), back: from.back + (by.back ?? 0) })

/** What the claw would close on from here, and whether it is right over the middle of it. Null is bare floor. */
export function underTheClaw(things: readonly InCase[], { across, back }: Over): { thing: InCase, isMiddle: boolean } | null {
  const thing = things.find(candidate => candidate.back === back && Math.abs(candidate.across - across) <= CLAW.reach)
  return thing ? { thing, isMiddle: thing.across === across } : null
}

/** How the finger you fitted went in: a neat one, one that will do, and one with something wrong with it that shows. */
export type Grip = 'neat' | 'fine' | 'poor'

export function gripOf(village: Village, save: Save): Grip {
  const finger = OPENS_WITH.claw
  if (whatShows(village, save, finger))
    return 'poor'
  return isNeatJob(village, save, finger) ? 'neat' : 'fine'
}

/** Out of 100: how often it gets this as far as the chute. */
export function holdsOn(grip: Grip, kind: PrizeKind, isMiddle: boolean): number {
  return CLAW.holds[grip] - CLAW.slips[kind] - (isMiddle ? 0 : CLAW.edgeSlips)
}

/**
 * Why it slipped, when there is something in it for next time: over the middle it would have held today, or with a neat
 * finger it would. Otherwise it was only bad luck, and nobody says it was anything else.
 */
export type WhySlipped = 'edge' | 'finger' | 'luck'

/** What came of dropping it. Bare floor and the bear are not a go: you can have another. */
export interface Grab {
  save: Save
  came: 'floor' | 'bear' | 'slipped' | 'won'
  thing: InCase | null
  why?: WhySlipped
}

/**
 * Drops the claw. What it does is settled here and now, however long it then takes to show it, so a page that is closed
 * half way has changed nothing. The dice are the day's own: a better finger never does worse on the same day.
 */
export function dropClaw(village: Village, save: Save, things: readonly InCase[], over: Over): Grab {
  const under = underTheClaw(things, over)
  if (!under || !canPlay(village, save, 'claw'))
    return { save, came: 'floor', thing: null }
  const { thing, isMiddle } = under
  if (!thing.prize)
    return { save, came: 'bear', thing }
  const { kind } = thing.prize
  const grip = gripOf(village, save)
  const roll = createDice(save, 'claw').int(1, 100)
  const wouldHold = (finger: Grip, isOver: boolean) => roll <= holdsOn(finger, kind, isOver)
  if (wouldHold(grip, isMiddle))
    return { save: win(village, save, 'claw', thing.prize), came: 'won', thing }
  const why = wouldHold(grip, true) ? 'edge' : wouldHold('neat', isMiddle) ? 'finger' : 'luck'
  return { save: missed(village, save, 'claw'), came: 'slipped', thing, why }
}
