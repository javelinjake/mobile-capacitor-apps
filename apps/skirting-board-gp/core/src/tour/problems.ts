import type { EconomyState } from '../state'
import { isTourRace } from '../balance'
import { DEFAULT_TOUR } from './config'
import { houseWon } from './move'
import { findRaceOnTour } from './place'
import { canFit, fittedParts, MAX_PART_LEVEL } from './toolbox'

/** Every rule a valid tour keeps, for `economyProblems`. Returns the broken ones. */
export function tourProblems(state: EconomyState): string[] {
  const { tour } = state
  const problems: string[] = []
  const races = Object.keys({ ...state.medals, ...state.plans }).filter(isTourRace)
  if (races.some(id => !findRaceOnTour(tour.house, id)))
    problems.push('a race from another house')
  if (tour.golds.length !== Math.max(0, tour.house - 1))
    problems.push('houses that do not add up')
  if (tour.house > 0 && !houseWon({ medals: state.medals, tour: { ...tour, house: 0 } }))
    problems.push('on tour without the House cup')
  if (Object.values(tour.parts).some(level => level < 1 || level > MAX_PART_LEVEL))
    problems.push('a race part past its best')
  if (fittedParts(state).length !== tour.fitted.length || !canFit(state, fittedParts(state)))
    problems.push('race parts that do not fit')
  const { open, serial } = tour.jobs
  if (open.length > DEFAULT_TOUR.jobs.most || open.some((job, index) => job.serial >= serial || job.serial <= (open[index - 1]?.serial ?? -1)))
    problems.push('jobs out of order')
  return problems
}
