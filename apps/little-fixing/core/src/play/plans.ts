import type { PlanId } from '../rules/plan-list'
import type { Save, Who } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { ROOM_OF_PLAN } from '../places/plans'
import { handfuls, plans } from '../rules/plan-list'
import { arePlansOut, choosePlan, isBandPlaying, isBenchTaken, isBuilt, isPeggedOut, isSlideBusy, moneyToFind, pegOut, printsInYourBag, putIn, soFarOn, stageOfPlan } from '../rules/plans'
import * as words from '../story/plans'
import { capital } from '../words'
import { tell } from './outcome'

/** The village plans, at the board and at the place itself: what A says, what a press does, and who has a word to say about each. */

const { planWords, plinthWords, planLabels } = words

export const planLabel = (save: Save, id: PlanId): string => planLabels[isBuilt(save, id) || !isPeggedOut(save, id) ? 'done' : 'building'](planWords[id].short)

const HAPPENING: Partial<Record<PlanId, [(save: Save) => boolean, string]>> = {
  bench: [isBenchTaken, words.BENCH_TAKEN],
  slide: [isSlideBusy, words.SLIDE_BUSY],
  bandstand: [isBandPlaying, words.BAND_PLAYING],
}

/** What there is to see there now. On the plinth it is whatever you chose. */
export function lookAtPlan(save: Save, id: PlanId): string {
  const stage = stageOfPlan(save, id)
  if (!stage)
    return words.EMPTY_PLINTH
  if (stage !== 'done')
    return planWords[id].looks[stage]
  const [isOn, says] = HAPPENING[id] ?? []
  if (isOn?.(save))
    return says!
  const { choice } = soFarOn(save, id)
  return choice ? plinthWords[choice as keyof typeof plinthWords].done : planWords[id].looks.done
}

const BEEN_TO_THE_BOARD = 'been-plans-board'

/** The first time you look at it is remembered, so nobody goes on sending you there. */
export function atTheBoard(save: Save): Outcome {
  const seen = save.seen.includes(BEEN_TO_THE_BOARD) ? save : { ...save, seen: [...save.seen, BEEN_TO_THE_BOARD] }
  return { save: seen, says: [], then: { kind: 'plans' } }
}

/** Finished, there is only something to look at. Until then it is the same page as at the board, open at this one. */
export function atThePlan(save: Save, id: PlanId): Outcome {
  return isBuilt(save, id) ? { save, says: tell(lookAtPlan(save, id)) } : { save, says: [], then: { kind: 'plans', plan: id } }
}

export const planPeggedOut = (save: Save, id: PlanId): Outcome => ({ save: pegOut(save, id), says: [] })
export const planChosen = (save: Save, id: PlanId, choice: string): Outcome => ({ save: choosePlan(save, id, choice), says: [] })

/** Money, prints or both. Only the last of it is worth stopping you for. */
export function putInto(save: Save, id: PlanId, what: { money?: number, prints?: number }): Outcome {
  const { short, built } = planWords[id]
  const after = putIn(save, id, what, capital(short))
  return { save: after, says: after !== save && isBuilt(after, id) ? tell(built) : [] }
}

const saidIt = (id: PlanId, who: Who) => `plan-${id}-${who}`

/** Somebody who has been to see one, and has not told you yet. */
export function thanksFor(save: Save, who: Who): Outcome | null {
  const plan = plans.find(({ id }) => isBuilt(save, id) && planWords[id].thanks[who] && !save.seen.includes(saidIt(id, who)))
  return plan ? { save: { ...save, seen: [...save.seen, saidIt(plan.id, who)] }, says: [{ who, words: planWords[plan.id].thanks[who]! }] } : null
}

/** As many handfuls as there is any use in. Nobody puts £20 at a time into something that wants two thousand. */
const FEW = 3

/** What it can have in one go: a handful or two, and all that it needs, or all you have towards it. */
export function amountsFor(save: Save, id: PlanId): number[] {
  const plan = plans.find(one => one.id === id)!
  const most = Math.max(0, Math.floor(Math.min(save.cash, moneyToFind(save, plan))))
  return [...handfuls.filter(pounds => pounds < most).slice(-FEW), ...(most > 0 ? [most] : [])]
}

/** For the line at the bottom, on a day with nothing else in it: a board you have not been to see, and prints with somewhere to go. */
export function planToSeeTo(save: Save): Next | null {
  if (!arePlansOut(save))
    return null
  const ready = plans.find(plan => !isBuilt(save, plan.id) && printsInYourBag(save, plan) > 0)
  if (ready)
    return { words: words.takeThemTo(planWords[ready.id].short, printsInYourBag(save, ready)), to: { room: ROOM_OF_PLAN[ready.id], thing: `plan-${ready.id}` } }
  return Object.keys(save.plans).length === 0 && !save.seen.includes(BEEN_TO_THE_BOARD) ? { words: words.NEW_BOARD, to: { room: 'post-office', thing: 'plans-board' } } : null
}
