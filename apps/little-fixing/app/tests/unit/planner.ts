import type { Plan, RoomId, Save } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { arePlansOut, canGo, isBuilt, isPeggedOut, moneyToFind, planChosen, planPeggedOut, plans, printsInYourBag, putInto, soFarOn } from '@ld/little-fixing-core'

/** As many as anybody has on the go at once. */
const AT_ONCE = 3
/** Kept back for plastic. */
const KEEPS = 100

const onTheGo = (save: Save): Plan[] => plans.filter(({ id }) => !isBuilt(save, id)).slice(0, AT_ONCE)
/** Nobody hands it all over the first time: half of what one costs at most, in one go. */
const moneyFor = (save: Save, plan: Plan) => Math.floor(Math.min(Math.max(0, save.cash - KEEPS), moneyToFind(save, plan), plan.money / 2))
const isWorthIt = (save: Save, plan: Plan) => !isPeggedOut(save, plan.id) || printsInYourBag(save, plan) > 0 || (moneyToFind(save, plan) > 0 && moneyFor(save, plan) >= Math.min(20, moneyToFind(save, plan)))

/** With the board in front of it: pegs in for the next three, and some of everything they want. */
export function seeToPlans(session: Session) {
  const save = () => session.getShown().save
  for (const plan of onTheGo(save())) {
    session.act(before => planPeggedOut(before, plan.id), true)
    if (plan.choices && !soFarOn(save(), plan.id).choice)
      session.act(before => planChosen(before, plan.id, plan.choices![0]!), true)
    session.act(before => putInto(before, plan.id, { money: moneyFor(before, plan), prints: printsInYourBag(before, plan) }), true)
  }
  session.closePage()
}

/** Builds the village plans, three at a time, at the board in the post office. */
export function createPlanner(session: Session, { goToThing, deal }: { goToThing: (room: RoomId, id: string) => void, deal: () => void }) {
  return {
    /** True when that is what it did with itself. */
    goAlong(): boolean {
      const { save } = session.getShown()
      if (!arePlansOut(save) || !canGo(save, 'street') || !onTheGo(save).some(plan => isWorthIt(save, plan)))
        return false
      goToThing('post-office', 'plans-board')
      deal()
      return true
    },
  }
}
