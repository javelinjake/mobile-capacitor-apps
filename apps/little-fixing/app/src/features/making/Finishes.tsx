import type { FinishId, Save } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import type { At } from './wanted'
import { copyKey, copySells, findItem, finishesLeft, isLumpyNow, pounds, salePlastic, uses, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { haptics } from '@/lib/feedback'
import { HowMuch } from './Choosing'
import { finishesFor } from './wanted'
import { comingWords } from './words'

/** What a copy for the stall is printed in: the usual plastic, or something prettier. */
export type Look = 'plain' | FinishId

/**
 * A copy for the stall can be in a finish, when it is made in PLA and you have some. The plain spool comes first, and each
 * says what is left on it and what the thing would sell for. Nothing here changes whether anything works. `beside` goes in
 * the next place after them.
 */
export function Finishes({ save, at, item, chosen, beside, onChoose }: {
  save: Save
  at: At
  item: string
  chosen: Look | null
  beside?: ReactNode
  onChoose: (look: Look) => void
}) {
  const needed = uses(findItem(village, item))
  const plastic = salePlastic(village, save, item)
  const usable = finishesFor(village, save, at, item)
  const looks: { id: Look, name: string, left: number, isShort: boolean }[] = [
    { id: 'plain', name: plastic, left: save.spools[plastic], isShort: save.spools[plastic] < needed },
    ...finishesLeft(village, save).map(({ id, name }) => ({ id, name: isLumpyNow(save, id) ? `Lumpy ${name.toLowerCase()}` : name, left: save.finishes[id], isShort: !usable.includes(id) })),
  ]
  return (
    <fieldset className="grid grid-cols-2 gap-[inherit]">
      <legend className="sr-only">Print it in</legend>
      {looks.map(({ id, name, left, isShort }) => {
        const copy = id === 'plain' ? { item } : { item, finish: id, ...(isLumpyNow(save, id) ? { isLumpy: true as const } : {}) }
        return (
          <label key={id} className="lf-choice lf-plastic lf-finish">
            <input
              type="radio"
              name="finish"
              className="sr-only"
              disabled={isShort}
              checked={chosen === id}
              onChange={() => {
                haptics.tick()
                onChoose(id)
              }}
            />
            <Icon id={copyKey(copy)} times={2} />
            <span className="flex flex-col">
              <HowMuch name={name} left={left} coming={id === 'plain' && left === 0 ? comingWords(save, plastic) : null} />
              {/* The line over them says that it is what they sell for. Here there is only room for the money. */}
              <span className="text-sm">
                {isShort && left > 0 ? null : <span className="sr-only">{'Sells for '}</span>}
                {isShort && left > 0 ? `Needs ${needed}` : pounds(copySells(village, copy))}
              </span>
            </span>
          </label>
        )
      })}
      {beside}
    </fieldset>
  )
}
