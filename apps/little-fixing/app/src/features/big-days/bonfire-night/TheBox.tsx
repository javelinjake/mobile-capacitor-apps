import type { bonfireGame } from '@ld/little-fixing-core'
import { bonfireGame as game } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { CHOICES, kindWords, nameOf } from './words'

/** What is left in the box. `wayTo` says which of them the handheld’s arrows have come to. */
export function TheBox({ box, order, wayTo, onPut, onTakeOut }: {
  box: readonly bonfireGame.Kind[]
  order: bonfireGame.Order
  wayTo: (id: string) => Record<string, string | boolean | undefined>
  onPut: (kind: bonfireGame.Kind) => void
  onTakeOut: () => void
}) {
  return (
    <div role="group" aria-label="In the box" className="lf-ways lf-ways-four">
      {CHOICES.flat().map((choice) => {
        if (choice === 'out') {
          return (
            <button key={choice} type="button" {...wayTo(choice)} className="lf-way" onClick={onTakeOut}>
              <span aria-hidden="true" className="lf-out flex h-[2.625rem] items-center text-3xl leading-none">↶</span>
              <span className="whitespace-nowrap">Take out</span>
            </button>
          )
        }
        const left = game.leftOf(box, order, choice)
        return (
          <button key={choice} type="button" {...wayTo(choice)} aria-label={kindWords(box, order, choice)} aria-disabled={left === 0} className="lf-way" onClick={() => onPut(choice)}>
            <span className="flex items-center gap-1">
              <Icon id={`firework-${choice}`} />
              <span className="text-lg">{left}</span>
            </span>
            <span>{nameOf(choice)}</span>
          </button>
        )
      })}
    </div>
  )
}
