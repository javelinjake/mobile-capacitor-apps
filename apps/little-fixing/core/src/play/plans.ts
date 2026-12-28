import type { RoomId, Standing } from '../places/types'
import type { PlanId, PlanTurn } from '../rules/plan-list'
import type { Save, Who } from '../rules/types'
import type { Tile } from '../rules/walk'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { isFree, walkTo } from '../places/looking'
import { ROOM_OF_PLAN } from '../places/plans'
import { rooms } from '../places/rooms'
import { monthOf } from '../rules/calendar'
import { handfuls, plans } from '../rules/plan-list'
import { arePlansOut, choosePlan, isBandPlaying, isBuilt, isPeggedOut, isSlideBusy, moneyToFind, pegOut, printsInYourBag, putIn, soFarOn, stageOfPlan, turnPlan } from '../rules/plans'
import { village as theVillage } from '../rules/village'
import { ahead } from '../rules/walk'
import * as words from '../story/plans'
import { inTheBeds, turnWords } from '../story/plans-after'
import { capital } from '../words'
import { tell } from './outcome'
import { benchSitter, isBenchFree, roofWaiter, sitOnTheBench } from './passing-by'
import { printerToSend } from './sending'
import { eveningAhead } from './small-things'

/** The village plans, at the board and at the place itself: what A says, what a press does, and who has a word to say about each. */

const { planWords, plinthWords, planLabels } = words

export function planLabel(save: Save, id: PlanId): string {
  if (id === 'bench' && isBenchFree(save))
    return planLabels.sit
  return planLabels[isBuilt(save, id) || !isPeggedOut(save, id) ? 'done' : 'building'](planWords[id].short)
}

/** What is going on there at this very minute, or this month. Nothing, and it is only itself. */
const HAPPENING: Partial<Record<PlanId, (save: Save) => string | null | undefined>> = {
  bench: save => benchSitter(save)?.says,
  roof: save => roofWaiter(save)?.says,
  beds: ({ day }) => inTheBeds[monthOf(day)],
  slide: save => isSlideBusy(save) ? words.SLIDE_BUSY : null,
  bandstand: save => isBandPlaying(save) ? words.BAND_PLAYING : null,
}
const isTurn = (id: PlanId): id is keyof typeof turnWords => id in turnWords

/** What there is to see there now. On the plinth it is whatever you chose. */
export function lookAtPlan(save: Save, id: PlanId): string {
  const stage = stageOfPlan(save, id)
  if (!stage)
    return words.EMPTY_PLINTH
  if (stage !== 'done')
    return planWords[id].looks[stage]
  const happening = HAPPENING[id]?.(save)
  if (happening)
    return happening
  const { choice, turn } = soFarOn(save, id)
  if (turn && isTurn(id))
    return turnWords[id].options[turn as PlanTurn]!.done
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
  if (id === 'bench' && isBenchFree(save))
    return sitOnTheBench(save)
  return isBuilt(save, id) ? { save, says: tell(lookAtPlan(save, id)) } : { save, says: [], then: { kind: 'plans', plan: id } }
}

export const planPeggedOut = (save: Save, id: PlanId): Outcome => ({ save: pegOut(save, id), says: [] })
export const planChosen = (save: Save, id: PlanId, choice: string): Outcome => ({ save: choosePlan(save, id, choice), says: [] })

/** Your answer to whoever asked, half way. */
export const planTurned = (save: Save, id: PlanId, turn: PlanTurn): Outcome => ({ save: turnPlan(save, id, turn), says: [] })

/** Where to stand to see it: below it when there is room, clear of whatever is being said, or else the nearest way round to it. */
export function inFrontOf(save: Save, id: PlanId): Standing & { room: RoomId } {
  const room = rooms[ROOM_OF_PLAN[id]]
  const { at } = room.things.find(({ use }) => use.kind === 'plan' && use.plan === id)!
  const from = Object.values(room.entrances)[0]!
  const wayTo = (tile: Tile) => walkTo(room, save, from.at, tile, [])
  const below = at.map(tile => ahead(tile, 'down')).find((tile) => {
    const end = isFree(room, save, tile, []) ? wayTo(tile).path.at(-1) : undefined
    return end?.x === tile.x && end.y === tile.y
  })
  if (below)
    return { room: room.id, at: below, facing: 'up' }
  const { path, turn } = wayTo(at[0]!)
  return { room: room.id, at: path.at(-1) ?? from.at, facing: turn ?? from.facing }
}

/**
 * Money, prints or both. The last of it is worth stopping you for, and so is the middle of one of the bigger ones, when
 * somebody has a question. Nobody finishes a slide from inside the post office: with the last of it put in at the board,
 * you are taken to see it.
 */
export function putInto(save: Save, id: PlanId, what: { money?: number, prints?: number }, isAtTheBoard = false): Outcome {
  const { short, built } = planWords[id]
  const after = putIn(save, id, what, capital(short))
  if (after !== save && isTurn(id) && stageOfPlan(after, id) === 'half' && stageOfPlan(save, id) !== 'half')
    return { save: after, says: [turnWords[id].asks], then: { kind: 'plans', plan: id } }
  if (after === save || !isBuilt(after, id))
    return { save: after, says: [] }
  return { save: after, says: tell(built), ...isAtTheBoard ? { to: inFrontOf(save, id) } : {} }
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

/** For the line at the bottom, on a day with nothing else in it: an evening with somebody, a board you have not been to see, prints with somewhere to go, and a printer that could go further than that. */
export function planToSeeTo(save: Save): Next | null {
  if (!arePlansOut(save))
    return null
  const evening = eveningAhead(save)
  if (evening)
    return evening
  const ready = plans.find(plan => !isBuilt(save, plan.id) && printsInYourBag(save, plan) > 0)
  if (ready)
    return { words: words.takeThemTo(planWords[ready.id].short, printsInYourBag(save, ready)), to: { room: ROOM_OF_PLAN[ready.id], thing: `plan-${ready.id}` } }
  return Object.keys(save.plans).length === 0 && !save.seen.includes(BEEN_TO_THE_BOARD) ? { words: words.NEW_BOARD, to: { room: 'post-office', thing: 'plans-board' } } : printerToSend(theVillage, save)
}
