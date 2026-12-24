import type { CareerConfig, EconomyState, FittedPart, Plan, Race } from '@ld/skirting-board-gp-core'
import { fittedParts, partsOf, runRace, slotsIn, teamLevel, teamPace } from '@ld/skirting-board-gp-core'

/** One of the player's gadgets before a race: the time it takes off with this plan. */
export interface GadgetSaving extends FittedPart {
  fitted: boolean
  /** On top of the others on the car. */
  ms: number
  /** On an empty car: what the list is ordered by, so putting one on moves nothing under the player's thumb. */
  alone: number
}

/** Too small to be worth a place in the list: under a hundredth of a second. */
const LEAST_MS = 10

/** Every gadget the player has, the most useful in this race first. */
export function gadgetSavings(economy: EconomyState, career: CareerConfig, race: Race, plan: Plan): GadgetSaving[] {
  const fitted = fittedParts(economy)
  const pace = teamPace(career, race, teamLevel(economy))
  const time = (parts: FittedPart[]) => runRace(career, race, { ...plan, parts }, pace).ms
  const seen = (ms: number) => ms < LEAST_MS ? 0 : ms
  const [now, bare] = [time(fitted), time([])]
  return partsOf(economy).map((part) => {
    const on = fitted.some(each => each.id === part.id)
    const ms = on ? time(fitted.filter(each => each.id !== part.id)) - now : now - time([...fitted, part])
    return { ...part, fitted: on, ms: seen(ms), alone: seen(bare - time([part])) }
  }).sort((a, b) => b.alone - a.alone)
}

/** The gadget left at home that would have saved the most, and by how much, or null when the right ones were on. */
export function betterGadget(economy: EconomyState, career: CareerConfig, race: Race, plan: Plan): GadgetSaving | null {
  const savings = gadgetSavings(economy, career, race, plan).sort((a, b) => b.ms - a.ms)
  const on = savings.filter(part => part.fitted)
  const best = savings.find(part => !part.fitted)
  const full = on.length >= slotsIn(economy.tour.house)
  const ms = best ? best.ms - (full ? on.at(-1)?.ms ?? 0 : 0) : 0
  return best && ms >= LEAST_MS && slotsIn(economy.tour.house) > 0 ? { ...best, ms } : null
}
