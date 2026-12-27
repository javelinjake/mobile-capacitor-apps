import type { Plan, PlanId, PlanSoFar, PlanStage, PlanTurn } from './plan-list'
import type { Box, Print, Save } from './types'
import { dayName } from './calendar'
import { THE_LIGHT } from './other-light'
import { band, findPlan, halfWay, plans, printsFor, sliding } from './plan-list'
import { bank } from './takings'
import { weatherOn } from './weather'

/**
 * The village plans: twelve things the village would like, from the morning after the light. Each takes money and some
 * printing, a bit at a time and in any order, and is there for good once it has all of both. What is printed for a plan is
 * only ever for that plan, so nothing you put in was wanted by anybody else.
 */

const FOR_A_PLAN = 'plan-'
const PIECES_OF_THE_LIGHT = 8
const NOTHING: PlanSoFar = { money: 0, prints: 0 }

/** The board is up, from the morning after the light. */
export function arePlansOut({ day, fitted }: Pick<Save, 'day' | 'fitted'>): boolean {
  const light = fitted[THE_LIGHT]
  return light !== undefined && light.pieces >= PIECES_OF_THE_LIGHT && light.day < day
}

type HasPlans = Pick<Save, 'plans'>

export const soFarOn = ({ plans: begun }: HasPlans, id: PlanId): PlanSoFar => begun[id] ?? NOTHING
/** There are pegs and string where it is going to be. */
export const isPeggedOut = ({ plans: begun }: HasPlans, id: PlanId): boolean => begun[id] !== undefined
/** All of it is there, for good. */
export const isBuilt = ({ plans: begun }: HasPlans, id: PlanId): boolean => begun[id]?.day !== undefined

/** How it is drawn, or null when there is nothing to see yet. */
export function stageOfPlan(save: HasPlans, id: PlanId): PlanStage | null {
  const begun = save.plans[id]
  if (!begun)
    return null
  if (begun.day !== undefined)
    return 'done'
  const plan = findPlan(id)
  return (begun.money / plan.money + begun.prints / printsFor(plan)) / 2 >= halfWay ? 'half' : 'pegs'
}

/** Pounds it could still do with, and prints. */
export const moneyToFind = (save: HasPlans, plan: Plan): number => plan.money - soFarOn(save, plan.id).money
export const printsToFind = (save: HasPlans, plan: Plan): number => printsFor(plan) - soFarOn(save, plan.id).prints

/** All it needs is in it. One begun when it cost more can be opened like that, with nothing left to do but build it. */
export const isAllIn = (save: HasPlans, plan: Plan): boolean => moneyToFind(save, plan) <= 0 && printsToFind(save, plan) <= 0

const countMade = ({ made = {} }: PlanSoFar) => Object.values(made).reduce((sum, count) => sum + count, 0)
/** Printed, in your bag, and not put in yet. */
export const printsInYourBag = (save: HasPlans, { id }: Plan): number => countMade(soFarOn(save, id)) - soFarOn(save, id).prints

const withPlan = (save: Save, id: PlanId, changes: Partial<PlanSoFar>): Save => ({ ...save, plans: { ...save.plans, [id]: { ...soFarOn(save, id), ...changes } } })

/** Pegs and string, which cost nothing. From here it can be printed for, and you can put things in at the place itself. */
export function pegOut(save: Save, id: PlanId): Save {
  return !arePlansOut(save) || isPeggedOut(save, id) ? save : withPlan(save, id, {})
}

/** What goes on the plinth. You can think again until it is up. */
export function choosePlan(save: Save, id: PlanId, choice: string): Save {
  const isOne = findPlan(id).choices?.some(one => one === choice)
  return !isOne || !arePlansOut(save) || isBuilt(save, id) || soFarOn(save, id).choice === choice ? save : withPlan(save, id, { choice })
}

/** Whether somebody has asked you something about it: from when it is half built, and you can think again for as long as you like. */
export const isAsking = (save: HasPlans, { id, turns }: Plan): boolean => turns !== undefined && ['half', 'done'].includes(stageOfPlan(save, id) ?? '')

/** What you say to that. */
export function turnPlan(save: Save, id: PlanId, turn: PlanTurn): Save {
  const plan = findPlan(id)
  return !isAsking(save, plan) || !plan.turns!.includes(turn) || soFarOn(save, id).turn === turn ? save : withPlan(save, id, { turn })
}

/** You have to say what it is before anybody can build it. */
export const isToBeChosen = (save: HasPlans, { id, choices }: Plan): boolean => choices !== undefined && soFarOn(save, id).choice === undefined

/**
 * Puts some in: as much of it as you have, and never more than it needs. With the last of it in, it is built, today and for
 * good, and so is one that had it all in already. The very same save when there is nothing to put in and more to find.
 */
export function putIn(save: Save, id: PlanId, { money = 0, prints = 0 }: { money?: number, prints?: number }, name: string): Save {
  const plan = findPlan(id)
  if (!arePlansOut(save) || isBuilt(save, id) || isToBeChosen(save, plan))
    return save
  const pounds = Math.max(0, Math.floor(Math.min(money, save.cash, moneyToFind(save, plan))))
  const things = Math.max(0, Math.floor(Math.min(prints, printsInYourBag(save, plan))))
  if (pounds === 0 && things === 0 && !isAllIn(save, plan))
    return save
  const before = soFarOn(save, id)
  const after = { money: before.money + pounds, prints: before.prints + things }
  const isAllThere = after.money >= plan.money && after.prints >= printsFor(plan)
  const paid = pounds > 0 ? bank(save, { what: 'bought', name, count: 1, money: -pounds }) : save
  return withPlan(paid, id, { ...after, ...(isAllThere ? { day: save.day } : {}) })
}

/** What is still to come off a printer for one, laid out and packed the way a box is. Nobody pays for it, and nobody posts it. */
export function boxForPlan(save: HasPlans, { id, plastic, pieces }: Plan): Box {
  const { made = {} } = soFarOn(save, id)
  const left = Object.entries(pieces).flatMap(([item, count]) => Array.from({ length: Math.max(0, count - (made[item] ?? 0)) }, () => ({ item, price: 0, isDone: false })))
  return { id: `${FOR_A_PLAN}${id}`, plastic, pieces: left, day: 0, note: 0 }
}

/** One for every plan with pegs in and something still to print. */
export const planBoxes = (save: HasPlans): Box[] => plans.filter(({ id }) => isPeggedOut(save, id)).map(plan => boxForPlan(save, plan)).filter(({ pieces }) => pieces.length > 0)

/** Everything there is to lay out, for whoever sent a box and for the village. */
export const everyBox = (save: Pick<Save, 'plans' | 'boxes'>): Box[] => [...save.boxes, ...planBoxes(save)]

/** The plan a print or a box is for, or null when it is for somebody. */
export function planItIsFor(whoFor: string | undefined): Plan | null {
  return whoFor?.startsWith(FOR_A_PLAN) ? plans.find(({ id }) => id === whoFor.slice(FOR_A_PLAN.length)) ?? null : null
}

/** These have just come off a printer, and go in your bag until you pass the place. */
export function intoYourBag(save: Save, prints: readonly Print[]): Save {
  return prints.reduce((after, { part, for: whoFor }) => {
    const plan = planItIsFor(whoFor)
    if (!plan)
      return after
    const { made = {} } = soFarOn(after, plan.id)
    const already = made[part] ?? 0
    return already < (plan.pieces[part] ?? 0) ? withPlan(after, plan.id, { made: { ...made, [part]: already + 1 } }) : after
  }, save)
}

/** How many of the twelve are built, for anybody who is counting. */
export const tallyOfPlans = (save: HasPlans): { done: number, of: number } => ({ done: plans.filter(({ id }) => isBuilt(save, id)).length, of: plans.length })

export const isDry = (save: Pick<Save, 'seed' | 'day'>) => !['rain', 'fog', 'snow'].includes(weatherOn(save))
export const isBetween = ({ minute }: Pick<Save, 'minute'>, { from, until }: { from: number, until: number }) => minute >= from && minute < until

/** Two evenings a week, when it is dry, there is a tune from the end of the pier. */
export const isBandPlaying = (save: Save): boolean => isBuilt(save, 'bandstand') && band.days.includes(dayName(save.day)) && isBetween(save, band) && isDry(save)
/** Out of school, and straight to the top of it. */
export const isSlideBusy = (save: Save): boolean => isBuilt(save, 'slide') && isBetween(save, sliding) && isDry(save)

/** At least as many as are in the ground already: what was put in must have been printed. */
function madeFor(plan: Plan, made: Record<string, number>, prints: number): Record<string, number> {
  const pieces = Object.entries(plan.pieces).map(([item, count]) => ({ item, count, has: Math.min(count, made[item] ?? 0) }))
  let missing = prints - pieces.reduce((sum, { has }) => sum + has, 0)
  return Object.fromEntries(pieces.map(({ item, count, has }): [string, number] => {
    const more = Math.max(0, Math.min(missing, count - has))
    missing -= more
    return [item, has + more]
  }).filter(([, has]) => has > 0))
}

/** Lets go of what this version of the game has no plan for, and of anything put in over the top. What is built stays built. */
export function tidyPlans({ plans: begun }: HasPlans): Save['plans'] {
  const known = plans.filter(({ id }) => begun[id] !== undefined).map((plan) => {
    const { money, prints, made = {}, choice, turn, day } = begun[plan.id]!
    const isKnown = plan.choices?.some(one => one === choice)
    const isTurn = plan.turns?.some(one => one === turn)
    const isDone = day !== undefined && (!plan.choices || isKnown)
    const put = isDone ? printsFor(plan) : Math.min(prints, printsFor(plan))
    const all = madeFor(plan, made, put)
    return [plan.id, {
      money: isDone ? plan.money : Math.min(money, plan.money),
      prints: put,
      ...(Object.keys(all).length > 0 ? { made: all } : {}),
      ...(isKnown ? { choice } : {}),
      ...(isTurn ? { turn } : {}),
      ...(isDone ? { day } : {}),
    }]
  })
  return Object.fromEntries(known)
}
