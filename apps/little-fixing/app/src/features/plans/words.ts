import type { Plan, PlanId, Save } from '@ld/little-fixing-core'
import { boxForPlan, isBuilt, isPeggedOut, lookAtPlan, planWords, pounds, printsFor, printsInYourBag, soFarOn, village } from '@ld/little-fixing-core'
import { listOf } from '@/lib/several'

/** What the board’s page says that is only arithmetic. Everything with a joke in it is in the core’s `story/plans.ts`. */

const prints = (count: number) => count === 1 ? '1 print' : `${count} prints`

/** What it takes and how far it has got, the money first and then the prints, or that it is there. */
export function progressLines(save: Save, plan: Plan): string[] {
  if (isBuilt(save, plan.id))
    return ['Built']
  const all = printsFor(plan)
  if (!isPeggedOut(save, plan.id))
    return [pounds(plan.money), prints(all)]
  const { money, prints: put } = soFarOn(save, plan.id)
  return [`${pounds(money)} of ${pounds(plan.money)}`, `${put} of ${prints(all)}`]
}

/** The same on one line, for under its name on the board. */
export const progressOf = (save: Save, plan: Plan): string => progressLines(save, plan).join(isPeggedOut(save, plan.id) ? ', ' : ' and ')

/** What there is to see there, or what it is when nobody has begun it. */
export const lookOfPlan = (save: Save, id: PlanId): string => isPeggedOut(save, id) ? lookAtPlan(save, id) : planWords[id].about

/** What of yours is waiting to go in. */
export function inYourBag(save: Save, plan: Plan): string | null {
  const ready = printsInYourBag(save, plan)
  return ready > 0 ? `${ready} in your bag.` : null
}

/** What there still is to lay out for it, by name: they are not all pegs. */
export function toPrintWords(save: Save, plan: Plan): string | null {
  const left = boxForPlan(save, plan).pieces.map(({ item }) => item)
  return left.length > 0 ? `To print: ${listOf(village, left)}.` : null
}

export function putInWords(money: number, things: number): string {
  return `Put in ${[...money > 0 ? [pounds(money)] : [], ...things > 0 ? [prints(things)] : []].join(' and ')}`
}
