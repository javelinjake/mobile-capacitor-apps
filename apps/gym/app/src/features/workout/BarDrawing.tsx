import type { TrainingSettings } from '@/lib/workout/library'
import { platePlan } from '@/lib/workout/plates'

export function BarDrawing({ load, settings, apply }: { load: number, settings: TrainingSettings, apply: (grams: number) => void }) {
  const plan = platePlan(load, settings)
  const stack = plan.plates.map((grams, position) => ({ grams, position, slot: `plate-${position}` }))
  const width = Math.min(12, 72 / Math.max(1, stack.length))
  return (
    <div className="border-b border-dashed border-base-300 p-4 text-center">
      {plan.exact
        ? (
            <>
              <p className="measure">{plan.plates.length ? `${plan.plates.map(p => p / 1000).join(' + ')} kg each side` : 'Empty bar'}</p>
              <div className="bar-drawing" aria-hidden="true">
                <div className="bar-shaft" />
                {stack.map(p => <span key={p.slot} className="bar-plate" style={{ left: `calc(25% - ${p.position * width}px)`, width, height: `${Math.min(95, 35 + p.grams / 500)}%` }} />)}
                {stack.map(p => <span key={p.slot} className="bar-plate" style={{ right: `calc(25% - ${p.position * width}px)`, width, height: `${Math.min(95, 35 + p.grams / 500)}%` }} />)}
              </div>
              <p className="measure border-t pt-2">
                {load / 1000}
                {' '}
                kg ·
                {' '}
                {settings.bar / 1000}
                {' '}
                kg bar plus plates
              </p>
            </>
          )
        : (
            <>
              <p className="measure">No exact balance with your plates</p>
              <p className="my-2">
                {'Nearest: '}
                <strong>
                  {plan.total / 1000}
                  {' '}
                  kg
                </strong>
                . Your entered load is unchanged.
              </p>
              <button type="button" className="btn btn-outline" onClick={() => apply(plan.total)}>
                {`Use ${plan.total / 1000}`}
                {' '}
                kg
              </button>
            </>
          )}
    </div>
  )
}
