import type { Plan, PlanId, RoomId, Save } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { arePlansOut, canGo, findPlan, isBuilt, isPeggedOut, moneyToFind, planChosen, planPeggedOut, plans, printsInYourBag, putInto, soFarOn } from '@ld/little-fixing-core'

/** As many as anybody has on the go at once. */
const AT_ONCE = 3
/** It takes what it has printed for this one to the place itself, and sees to the others at the board. */
const BY_HAND: PlanId = 'slide'
/** Kept back for plastic. */
const KEEPS = 100

const onTheGo = (save: Save): Plan[] => plans.filter(({ id }) => !isBuilt(save, id)).slice(0, AT_ONCE)
/** Nobody hands it all over the first time: half of what one costs at most, in one go. */
const moneyFor = (save: Save, plan: Plan) => Math.floor(Math.min(Math.max(0, save.cash - KEEPS), moneyToFind(save, plan), plan.money / 2))
const printsAtTheBoard = (save: Save, plan: Plan) => plan.id === BY_HAND ? 0 : printsInYourBag(save, plan)
const isWorthIt = (save: Save, plan: Plan) => !isPeggedOut(save, plan.id) || printsAtTheBoard(save, plan) > 0 || (moneyToFind(save, plan) > 0 && moneyFor(save, plan) >= Math.min(20, moneyToFind(save, plan)))

/** With the board in front of it: pegs in for the next three, and some of everything they want. At the place, all it has for that one. */
export function seeToPlans(session: Session, isHere?: PlanId) {
  const save = () => session.getShown().save
  if (isHere) {
    session.act(before => putInto(before, isHere, { money: moneyFor(before, findPlan(isHere)), prints: printsInYourBag(before, findPlan(isHere)) }), true)
    return session.closePage()
  }
  for (const plan of onTheGo(save())) {
    session.act(before => planPeggedOut(before, plan.id), true)
    if (plan.choices && !soFarOn(save(), plan.id).choice)
      session.act(before => planChosen(before, plan.id, plan.choices![0]!), true)
    session.act(before => putInto(before, plan.id, { money: moneyFor(before, plan), prints: printsAtTheBoard(before, plan) }, true), true)
    // It has gone off to look at it. The rest will keep.
    if (isBuilt(save(), plan.id))
      return session.closePage()
  }
  session.closePage()
}

/** Builds the village plans, three at a time, at the board in the post office. */
export function createPlanner(session: Session, { goToThing, deal }: { goToThing: (room: RoomId, id: string) => void, deal: () => void }) {
  return {
    /** True when that is what it did with itself. */
    goAlong(): boolean {
      const { save } = session.getShown()
      if (!arePlansOut(save) || !canGo(save, 'street'))
        return false
      if (!isBuilt(save, BY_HAND) && printsInYourBag(save, findPlan(BY_HAND)) > 0) {
        goToThing('street', `plan-${BY_HAND}`)
        deal()
        return true
      }
      if (!onTheGo(save).some(plan => isWorthIt(save, plan)))
        return false
      goToThing('post-office', 'plans-board')
      deal()
      return true
    },
  }
}
