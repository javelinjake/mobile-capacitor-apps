import type { Plan, PlanTurn, PlinthId, Save } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import { isAsking, isBuilt, isPeggedOut, planWords, plinthWords, pounds, soFarOn, turnWords } from '@ld/little-fixing-core'
import { haptics } from '@/lib/feedback'
import { planUrl } from '@/world/art/plans/picture'
import { inYourBag, lookOfPlan, progressLines, toPrintWords } from './words'

/** One plan: how it stands, what it is made of and why, and how much of yours is going in. What you press is at the foot of the page. */
export function OnePlan({ save, plan, choice, onChoose, onTurn, money, amounts, onMoney, printing }: {
  save: Save
  plan: Plan
  choice: PlinthId
  onChoose: (choice: PlinthId) => void
  /** Your answer to whoever asked about it, half way. */
  onTurn: (turn: PlanTurn) => void
  money: number
  amounts: readonly number[]
  onMoney: (money: number) => void
  /** The button for laying some out, while there is anything left to print. */
  printing: ReactNode
}) {
  const yours = isBuilt(save, plan.id) ? null : inYourBag(save, plan)
  const toPrint = toPrintWords(save, plan)
  const asked = isAsking(save, plan) ? turnWords[plan.id as keyof typeof turnWords] : null
  const [isDone, isBegun] = [isBuilt(save, plan.id), isPeggedOut(save, plan.id)]
  return (
    <>
      <div className="flex items-center gap-3">
        <div className="lf-plan-big" data-built={isBegun || undefined}>
          <img src={planUrl(save, plan.id, choice)} alt="" />
        </div>
        <div role="status" className="min-w-0 flex-1">
          {progressLines(save, plan).map(line => <p key={line} className="text-lg text-primary">{line}</p>)}
          {yours ? <p>{yours}</p> : null}
        </div>
      </div>
      <p className="text-lg">{lookOfPlan(save, plan.id)}</p>
      {asked
        ? (
            <Pick label={asked.question} columns="grid-cols-1" options={plan.turns!} value={soFarOn(save, plan.id).turn} onPick={onTurn}>
              {turn => <Named {...asked.options[turn]!} />}
            </Pick>
          )
        : null}
      {isDone
        ? null
        : (
            <>
              {plan.choices
                ? (
                    <Pick label="What’s to go on it?" columns="grid-cols-1" options={plan.choices} value={choice} onPick={onChoose}>
                      {option => <Named {...plinthWords[option]} />}
                    </Pick>
                  )
                : null}
              {isBegun && amounts.length > 1
                ? <Pick label="How much money?" columns="grid-cols-[repeat(auto-fill,minmax(5rem,1fr))]" options={amounts} value={money} onPick={onMoney}>{option => option === 0 ? 'None' : pounds(option)}</Pick>
                : null}
              {toPrint ? <p>{toPrint}</p> : null}
              <p className="lf-why">{planWords[plan.id].because}</p>
              {isBegun ? printing : null}
            </>
          )}
    </>
  )
}

/** What one of them is, and what about it. */
function Named({ name, about }: { name: string, about: string }) {
  return (
    <span className="flex-1 text-left">
      {name}
      <span className="block text-sm">{about}</span>
    </span>
  )
}

/** One of a few, with radio buttons underneath, so the arrow keys and a screen reader know what they are. */
function Pick<Option extends string | number>({ label, columns, options, value, onPick, children }: {
  label: string
  columns: string
  options: readonly Option[]
  /** Nothing until you have said. */
  value: string | number | undefined
  onPick: (option: Option) => void
  children: (option: Option) => ReactNode
}) {
  return (
    <fieldset className={`grid gap-2 ${columns}`}>
      <legend className="mb-1">{label}</legend>
      {options.map(option => (
        <label key={option} className="lf-choice">
          <input
            type="radio"
            name={label}
            className="sr-only"
            checked={option === value}
            onChange={() => {
              haptics.tick()
              onPick(option)
            }}
          />
          {children(option)}
        </label>
      ))}
    </fieldset>
  )
}
