import type { DayName } from './calendar'
import type { AreaId, Save, VillageId, VillagePerson } from './types'
import data from './villages.json'

/**
 * The villages down the line: when the railcar runs, which of them are open, and which of their jobs has come round. The
 * jobs themselves are ordinary parts, in a set of their own in `parts/`, so asking, measuring, printing and fitting know
 * nothing about any of this. A new village is a row in `villages.json` and a set of parts.
 */

export interface OtherVillage {
  id: VillageId
  name: string
  /** The first day the railcar goes there. */
  from: number
  /** Outdoors first, where the railcar stops. */
  rooms: string[]
  people: VillagePerson[]
  /** How many of `jobs` they let you have on the go at a time. Another comes up as each is mended. */
  jobsAtOnce: number
  /** How many of `jobs` are done before they trust you with the side quest. */
  opensSideAt: number
  /** What anybody will tell you about, in the order they come up. */
  jobs: string[]
  /** Three that turn out to be about the same thing, one after the other. */
  side: string[]
  /** What is wrong with the whole village. Both at once, after the last of `side`. */
  big: string[]
  gives: {
    /** Something new to print. */
    design: string
    /** What changes at home, by the name it goes by in `save.rewards`. */
    reward: string
    /** Only where the reward is a stall. Times are minutes since midnight. */
    stall?: { day: DayName, opens: number, closes: number }
  }
}

export interface Railcar {
  /** The part that brings it out, the morning after. */
  needs: string
  /** Village minutes, each way. */
  takes: number
  /** The first and the last one out. */
  from: number
  until: number
}

const { railcar: written, trainsOver: overhead, villages: rows } = data as unknown as { railcar: Railcar, trainsOver: { takes: number }, villages: OtherVillage[] }

export const railcar = written
/** The big trains, over Much Rattling on every hour: how many village minutes each one takes about it. */
export const trainsOver = overhead
export const villages = rows

/** Where the railcar goes from, at this end. */
export const RAILCAR_HOME = 'station'

const BY_ID = new Map<AreaId, OtherVillage>(villages.map(one => [one.id, one]))
const BY_PERSON = new Map<string, OtherVillage>(villages.flatMap(one => one.people.map(person => [person, one] as const)))
const BY_PART = new Map(villages.flatMap(one => partsOf(one).map(part => [part, one] as const)))

/** All eleven, in the order they come up. */
export function partsOf({ jobs, side, big }: OtherVillage): string[] {
  return [...jobs, ...side, ...big]
}

export function isVillage(area: AreaId): area is VillageId {
  return BY_ID.has(area)
}

export function villageCalled(id: VillageId): OtherVillage {
  return BY_ID.get(id)!
}

/** Which village a part belongs to. None, for everything at home. */
export function villageOf(partId: string): OtherVillage | null {
  return BY_PART.get(partId) ?? null
}

/** Where somebody lives, if that is down the line. */
export function villageOfPerson(who: string): OtherVillage | null {
  return BY_PERSON.get(who) ?? null
}

/** Out from under its sheet: the morning after the ticket machine works, and not before there is somewhere for it to go. */
export function railcarRuns(save: Save): boolean {
  const gear = save.fitted[railcar.needs]
  return gear !== undefined && gear.day < save.day && villages.some(({ from }) => save.day >= from)
}

export function isVillageOpen(save: Save, id: VillageId): boolean {
  return railcarRuns(save) && save.day >= villageCalled(id).from
}

/** Whether it would take you out this minute. */
export function railcarIsGoing({ minute }: Pick<Save, 'minute'>): boolean {
  return minute >= railcar.from && minute <= railcar.until
}

/**
 * Whether you could get on it here, to go there. Out, or on to the next village, it keeps its hours. Home it always goes:
 * the last one waits for you, however late it is, so nobody is ever stranded.
 */
export function canRide(save: Save, to: AreaId): boolean {
  if (!isVillage(to))
    return true
  return isVillageOpen(save, to) && railcarIsGoing(save)
}

/** How long it takes, each way. Asked for here and nowhere else, so that anything that makes it quicker has one place to say so. */
export function rideTakes(_save: Save): number {
  return railcar.takes
}

/** The last one lasts: with the big one in, there may still be a lamp post to see to. */
export type Stage = 'jobs' | 'side' | 'big'

const isIn = (save: Save) => (part: string) => save.fitted[part] !== undefined

/** How many of its eleven are in. */
export function countIn(save: Save, one: OtherVillage): number {
  return partsOf(one).filter(isIn(save)).length
}

export const isFinished = (save: Save, one: OtherVillage) => partsOf(one).every(isIn(save))

/** How far a village has got with you. */
export function stageOf(save: Save, one: OtherVillage): Stage {
  if (one.jobs.filter(isIn(save)).length < one.opensSideAt)
    return 'jobs'
  return one.side.every(isIn(save)) ? 'big' : 'side'
}

/**
 * Whether its turn has come: the six a few at a time, then the three in order, then the two. Everything at home has no turn
 * to wait for.
 */
export function isItsTurn(save: Save, partId: string): boolean {
  const one = villageOf(partId)
  if (!one)
    return true
  if (one.jobs.includes(partId))
    return isIn(save)(partId) || one.jobs.filter(job => !isIn(save)(job)).slice(0, one.jobsAtOnce).includes(partId)
  const stage = stageOf(save, one)
  if (one.big.includes(partId))
    return stage === 'big'
  return stage !== 'jobs' && one.side.slice(0, one.side.indexOf(partId)).every(isIn(save))
}

/** What is left there that could be done now, first things first. Empty once it is all in. */
export function whatIsNext(save: Save, one: OtherVillage): string[] {
  return partsOf(one).filter(part => !isIn(save)(part) && isItsTurn(save, part))
}

/** The scene that plays the first time you get off there: how anything knows you have been. */
export const arriving = (id: VillageId) => `arriving-${id}`

export const hasBeenTo = (save: Save, id: VillageId) => save.seen.includes(arriving(id))

/** Everything in one is in, whichever went in last: what it gives you, once. */
export function thanks(save: Save, partId: string): Save {
  const one = villageOf(partId)
  if (!one || !isFinished(save, one) || save.rewards.includes(one.gives.reward))
    return save
  const { design, reward } = one.gives
  return { ...save, rewards: [...save.rewards, reward], designs: save.designs.includes(design) ? save.designs : [...save.designs, design] }
}

/** The stalls you have been given down the line, and which day each of them has. */
export function stallsDownTheLine(save: Save): { area: VillageId, day: DayName, opens: number, closes: number }[] {
  return villages.flatMap(({ id, gives }) => gives.stall && save.rewards.includes(gives.reward) ? [{ area: id, ...gives.stall }] : [])
}
