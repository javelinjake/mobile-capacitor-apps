import type { Plan } from '../rules/plan-list'
import type { Box, Save } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { plans } from '../rules/plan-list'
import { arePlansOut, boxForPlan, choosePlan, isBuilt, isPeggedOut, moneyToFind, pegOut, printsInYourBag, putIn } from '../rules/plans'

/** The village plans, for somebody who builds all twelve: in the order they are on the board, a few at a time. */

/** As many as anybody has on the go at once. */
const AT_ONCE = 3
/** Kept back, so there is always the price of a spool. */
const KEEPS = 100
/** Worth going in for by itself. */
const WORTH_A_WALK = 50
/** Reading about one, and saying how much. */
const AT_THE_BOARD = 15

const onTheGo = (save: Save): Plan[] => plans.filter(({ id }) => !isBuilt(save, id)).slice(0, AT_ONCE)
const spare = ({ cash }: Save) => Math.max(0, cash - KEEPS)

function seeTo(save: Save, plan: Plan): Save {
  const chosen = plan.choices ? choosePlan(save, plan.id, plan.choices[0]!) : save
  return putIn(pegOut(chosen, plan.id), plan.id, { money: spare(save), prints: printsInYourBag(save, plan) }, plan.id)
}

const isWorthIt = (save: Save) => (plan: Plan) => !isPeggedOut(save, plan.id) || printsInYourBag(save, plan) > 0 || (moneyToFind(save, plan) > 0 && spare(save) >= Math.min(WORTH_A_WALK, moneyToFind(save, plan)))

export const hasPlansLeft = (save: Save, { buildsPlans }: Kind): boolean => buildsPlans !== undefined && plans.some(({ id }) => !isBuilt(save, id))

/** All at the board, which is beside Pat’s counter. */
export function planErrands(save: Save, { buildsPlans }: Kind): Errand[] {
  if (!buildsPlans || !arePlansOut(save) || !onTheGo(save).some(isWorthIt(save)))
    return []
  return [{ at: 'Pat', seconds: AT_THE_BOARD * onTheGo(save).filter(isWorthIt(save)).length, act: now => onTheGo(now).reduce(seeTo, now), isRepair: true }]
}

/** What is still to print for the ones they have begun. */
export const boxesForPlans = (save: Save, { buildsPlans }: Kind): Box[] => buildsPlans ? onTheGo(save).filter(({ id }) => isPeggedOut(save, id)).map(plan => boxForPlan(save, plan)) : []
