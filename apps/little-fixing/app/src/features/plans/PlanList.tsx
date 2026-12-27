import type { PlanId, PlinthId, Save } from '@ld/little-fixing-core'
import { isBuilt, plans, planWords } from '@ld/little-fixing-core'
import { planUrl } from '@/world/art/plans/picture'
import { progressOf } from './words'

/** The twelve, as they are pinned up. What is built is in colour, and the rest are still drawings. */
export function PlanList({ save, choice, onPick }: { save: Save, choice: PlinthId, onPick: (id: PlanId) => void }) {
  return (
    <ul className="lf-plans" aria-label="The plans">
      {plans.map(plan => (
        <li key={plan.id}>
          <button type="button" id={`plan-${plan.id}`} className="lf-choice lf-plan" data-built={isBuilt(save, plan.id) || undefined} onClick={() => onPick(plan.id)}>
            <span className="lf-plan-drawing"><img src={planUrl(save, plan.id, choice, true)} alt="" /></span>
            <span className="min-w-0 flex-1 text-left">
              {planWords[plan.id].name}
              <span className="block text-sm text-primary">{progressOf(save, plan)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
