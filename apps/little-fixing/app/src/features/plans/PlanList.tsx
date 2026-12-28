import type { PlanId, PlinthId, Save } from '@ld/little-fixing-core'
import { isBuilt, plans, planWords } from '@ld/little-fixing-core'
import { useEffect, useRef } from 'react'
import { planUrl } from '@/world/art/plans/picture'
import { progressOf } from './words'

/** The twelve, as they are pinned up. What is built is in colour, and the rest are still drawings. */
export function PlanList({ save, choice, cameFrom, onPick }: { save: Save, choice: PlinthId, cameFrom: PlanId | null, onPick: (id: PlanId) => void }) {
  const list = useRef<HTMLUListElement>(null)
  // Down the page as well, where you left it.
  useEffect(() => {
    list.current?.querySelector('[data-autofocus]')?.scrollIntoView?.({ block: 'center' })
  }, [])
  return (
    <ul ref={list} className="lf-plans" aria-label="The plans">
      {plans.map(plan => (
        <li key={plan.id}>
          <button type="button" data-autofocus={plan.id === cameFrom || undefined} className="lf-choice lf-plan" data-built={isBuilt(save, plan.id) || undefined} onClick={() => onPick(plan.id)}>
            <span className="lf-plan-drawing"><img src={planUrl(save, plan.id, choice, true)} alt="" /></span>
            <span className="min-w-0 flex-1 text-left">
              {planWords[plan.id].name}
              <span className="block text-sm text-[color-mix(in_oklab,var(--color-primary)_65%,var(--color-base-content))]">{progressOf(save, plan)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
