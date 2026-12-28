import type { PlanId, PlinthId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { amountsFor, boxForPlan, findPlan, isAllIn, isBuilt, isPeggedOut, planChosen, planPeggedOut, planTurned, planWords, printsInYourBag, putInto, soFarOn, tallyOfPlans } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { OnePlan } from '@/features/plans/OnePlan'
import { PlanList } from '@/features/plans/PlanList'
import { putInWords } from '@/features/plans/words'

/** What is picked out for you until you say, so there is always something to press. */
const FIRST_CHOICE: PlinthId = 'gate-handle'

/**
 * The village plans: the board in the post office, with all twelve on it, or one of them at the place where it is going up.
 * Money and prints go in a bit at a time. The last of it shuts the page, and you are there to see it: from the board, you are taken there.
 */
export function PlansPanel({ page, shown: { save }, style, play }: PageProps<'plans'>) {
  const [picked, pick] = useState<PlanId | null>(page.plan ?? null)
  const [wanted, setWanted] = useState<number | null>(null)
  // Back at the board, you are at the plan you were looking at.
  const [cameFrom, setCameFrom] = useState<PlanId | null>(null)

  const choice = (soFarOn(save, 'plinth').choice ?? FIRST_CHOICE) as PlinthId
  if (picked === null) {
    const { done, of } = tallyOfPlans(save)
    return (
      <Panel key="board" title="The village plans" beside={`${done} of ${of}`} style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Step back</button>}>
        <p className="text-lg">{done === of ? 'That’s all of them. Somebody’s written “thank you” across the bottom, very small.' : 'Things we’d like. No hurry. Put in what you can, when you’re passing.'}</p>
        <PlanList
          save={save}
          choice={choice}
          cameFrom={cameFrom}
          onPick={(id) => {
            setCameFrom(id)
            pick(id)
          }}
        />
      </Panel>
    )
  }

  const plan = findPlan(picked)
  const leave = page.plan ? play.closePage : () => pick(null)
  const leaving = page.plan ? 'Not now' : 'Back'
  const amounts = [0, ...amountsFor(save, picked)]
  // As near as there is to what you put in last time, and to begin with a good handful: never more than half of what it costs.
  const money = amounts.filter(pounds => pounds <= (wanted ?? plan.money / 2)).at(-1)!
  const prints = printsInYourBag(save, plan)
  const canPrint = boxForPlan(save, plan).pieces.length > 0
  const layOut = () => play.open({ kind: 'plate', box: `plan-${picked}` })

  function put() {
    const id = plan.id
    const change = (before: typeof save) => putInto(plan.choices ? planChosen(before, id, choice).save : before, id, { money, prints }, !page.plan)
    play.act(change, !isBuilt(change(save).save, id))
  }
  function foot() {
    if (isBuilt(save, plan.id))
      return <button type="button" className="btn btn-primary flex-1" onClick={leave}>{page.plan ? 'Step back' : 'Back to the board'}</button>
    const [words, press] = !isPeggedOut(save, plan.id)
      ? ['Put in pegs and string', () => play.act(before => planPeggedOut(before, plan.id), true)] as const
      : isAllIn(save, plan) ? ['Build it', put] as const : money > 0 || prints > 0 ? [putInWords(money, prints), put] as const : canPrint ? ['Print some', layOut] as const : [null, leave] as const
    return (
      <>
        <button type="button" className={`btn ${words ? 'btn-outline px-4' : 'btn-primary flex-1'}`} onClick={leave}>{leaving}</button>
        {words ? <button type="button" className="btn btn-primary min-w-0 flex-1 px-2" onClick={press}>{words}</button> : null}
      </>
    )
  }

  return (
    <Panel key={picked} title={planWords[picked].name} style={style} onClose={leave} footer={foot()}>
      <OnePlan
        save={save}
        plan={plan}
        choice={choice}
        onChoose={next => play.act(before => planChosen(before, plan.id, next), true)}
        onTurn={turn => play.act(before => planTurned(before, plan.id, turn), true)}
        money={money}
        amounts={amounts}
        onMoney={setWanted}
        printing={canPrint && (money > 0 || prints > 0) ? <button type="button" className="btn btn-outline" onClick={layOut}>Print some for it</button> : null}
      />
    </Panel>
  )
}
