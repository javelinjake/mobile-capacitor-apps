import type { RaceId } from '../balance'
import type { EconomyState, Medal } from '../state'
import type { PartId } from './parts'
import { isTourRace } from '../balance'
import { startAgain } from '../moving'
import { DEFAULT_TOUR } from './config'
import { HOUSES } from './houses'
import { rollJobs } from './jobs'
import { PART_IDS } from './parts'
import { lastRaceOf, placeFor } from './place'
import { slotsIn } from './toolbox'

const tourMedals = (medals: EconomyState['medals']) => (Object.entries(medals) as [RaceId, Medal][]).filter(([id]) => isTourRace(id))

/** Whether the house the team is in is won, so that the next one is open: the House cup at home, the last race on tour. */
export function houseWon(state: Pick<EconomyState, 'medals' | 'tour'>): boolean {
  const { house } = state.tour
  return state.medals[house === 0 ? 'cup-1' : lastRaceOf(house)] !== undefined
}

/** Houses of the tour won so far, counting this one. */
export function housesWon(state: Pick<EconomyState, 'medals' | 'tour'>): number {
  return state.tour.golds.length + (state.tour.house > 0 && houseWon(state) ? 1 : 0)
}

/** Whole years of the tour won so far, none after the third. */
export function yearsWon(state: Pick<EconomyState, 'medals' | 'tour'>): number {
  return Math.floor(Math.min(HOUSES.length, housesWon(state)) / DEFAULT_TOUR.housesInYear)
}

/** Gold medals in the house on tour now. */
export function goldsHere({ medals }: Pick<EconomyState, 'medals'>): number {
  return tourMedals(medals).filter(([, medal]) => medal === 3).length
}

/** The year a house is in, from 1, and its place in that year, from 1. */
export function yearOf(house: number): { year: number, month: number } {
  const { housesInYear } = DEFAULT_TOUR
  return { year: Math.ceil(house / housesInYear), month: (house - 1) % housesInYear + 1 }
}

/** What leaving a house gives: its race part, or cogs once there are no more parts to win. */
export function rewardFor(house: number): { part: PartId } | { cogs: number } {
  const part = PART_IDS[house]
  return part ? { part } : { cogs: DEFAULT_TOUR.cogs.house }
}

/** Everything but what belongs to a race in a house on tour. */
function atHome<T>(byRace: Partial<Record<RaceId, T>>): Partial<Record<RaceId, T>> {
  return Object.fromEntries(Object.entries(byRace).filter(([id]) => !isTourRace(id)))
}

export type MoveOnResult = { ok: true, state: EconomyState, reward: ReturnType<typeof rewardFor> } | { ok: false, reason: 'hidden' | 'stale' }

/**
 * Goes on to the next house. Coins, parts and all but one car stay behind; the season's medals, the looks, the race
 * parts and every blueprint the laps are worth come too. `from` is the house the player was told they were leaving.
 */
export function moveOn(state: EconomyState, from: number): MoveOnResult {
  const { tour } = state
  if (tour.house !== from)
    return { ok: false, reason: 'stale' }
  if (!houseWon(state))
    return { ok: false, reason: 'hidden' }
  const house = from + 1
  const reward = rewardFor(from)
  const parts = 'part' in reward ? { ...tour.parts, [reward.part]: tour.parts[reward.part] ?? 1 } : tour.parts
  // A new part goes straight on if there is room for it.
  const fitted = 'part' in reward && tour.fitted.length < slotsIn(house) ? [...tour.fitted, reward.part] : tour.fitted
  const next: EconomyState = {
    ...startAgain(state, placeFor(house).balance),
    track: 0,
    medals: atHome(state.medals),
    plans: atHome(state.plans),
    tour: {
      ...tour,
      house,
      golds: from === 0 ? tour.golds : [...tour.golds, goldsHere(state)],
      cogs: tour.cogs + ('cogs' in reward ? reward.cogs : 0),
      parts,
      fitted,
      // The first board is full on the day the tour starts.
      jobs: from === 0 ? { ...tour.jobs, at: state.elapsed - (DEFAULT_TOUR.jobs.most - 1) * DEFAULT_TOUR.jobs.everyMs } : tour.jobs,
    },
  }
  return { ok: true, state: rollJobs(next), reward }
}
