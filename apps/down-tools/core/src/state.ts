import type { Balance } from './config'
import type { CrewId, GearId, KitId, PerkId } from './ids'
import { CREW_IDS, GEAR_IDS, PERK_IDS } from './ids'

/** Everything about the hole, the crew and the player. Replaced, never changed. */
export interface DigState {
  /** Decides what is buried where. */
  seed: number
  /** Holes filled in so far. */
  holes: number
  /** Which place is being dug: an index into `SITES`. */
  site: number
  /** Times out of the other side, at any site. */
  through: number

  /** Courses dug in this hole, and the digging done on the next. */
  course: number
  worn: number
  money: number
  /** Everything this hole has brought in. */
  earned: number
  gear: Record<GearId, number>
  crew: Record<CrewId, number>
  kit: KitId[]
  /** Times Dave has been overtaken in this hole. */
  dave: number
  /** How full the hurry bar is. */
  hurry: number

  /** Kept for good from here on. */
  deepest: number
  shelf: Record<string, number>
  places: string[]
  /** Know-how in hand, and everything ever learned. */
  knowHow: number
  learned: number
  perks: Record<PerkId, number>
  taps: number
  daves: number
  /** Milliseconds of digging ever. */
  elapsed: number
}

function none<Id extends string>(ids: readonly Id[]): Record<Id, number> {
  return Object.fromEntries(ids.map(id => [id, 0])) as Record<Id, number>
}

/** What starts again with every hole. */
export function freshHole(balance: Balance, perks: Record<PerkId, number>) {
  return {
    course: perks.start * balance.perks.start.step,
    worn: 0,
    money: 0,
    earned: 0,
    gear: none(GEAR_IDS),
    crew: none(CREW_IDS),
    kit: [] as KitId[],
    dave: 0,
    hurry: 0,
  }
}

export function newDig(balance: Balance, seed: number): DigState {
  const perks = none(PERK_IDS)
  return {
    seed,
    holes: 0,
    site: 0,
    through: 0,
    ...freshHole(balance, perks),
    deepest: 0,
    shelf: {},
    places: [],
    knowHow: 0,
    learned: 0,
    perks,
    taps: 0,
    daves: 0,
    elapsed: 0,
  }
}
