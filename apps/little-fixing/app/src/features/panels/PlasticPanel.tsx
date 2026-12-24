import type { PlasticId, Save, Village } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'
import { find, JOB, PRINTER, printMinutes } from '@ld/little-fixing-core'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { Panel } from './Panel'

/**
 * Choosing what to print it in. It shows the clue and what each plastic is good for, and never says which one is right.
 * All five are in sight at once: a choice you had to scroll to would look like a choice you do not have.
 */
export function PlasticPanel({ village, save, style, onChoose, onClose }: {
  village: Village
  save: Save
  style: CSSProperties
  onChoose: (plastic: PlasticId) => void
  onClose: () => void
}) {
  const [chosen, setChosen] = useState<PlasticId | null>(null)
  const part = find(village, JOB)
  const minutes = printMinutes(village, save.printers.find(printer => printer.id === PRINTER)!, JOB)
  return (
    <Panel
      title={part.name}
      beside={`${minutes} minutes`}
      style={style}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn flex-1 whitespace-nowrap" onClick={onClose}>Not now</button>
          <button type="button" className="btn btn-primary flex-[2] whitespace-nowrap" disabled={!chosen} onClick={() => chosen && onChoose(chosen)}>Print it</button>
        </>
      )}
    >
      <p className="text-clue">
        {part.clue}
        .
      </p>
      <fieldset className="grid grid-cols-2 gap-1.5">
        <legend className="sr-only">Print it in</legend>
        {village.plastics.map(({ id, inShort }) => {
          const left = save.spools[id]
          return (
            <label key={id} className="lf-choice lf-plastic flex-col px-1 last:col-span-2">
              <input
                type="radio"
                name="plastic"
                className="sr-only"
                disabled={left === 0}
                checked={chosen === id}
                onChange={() => {
                  haptics.tick()
                  setChosen(id)
                }}
              />
              <span className="text-xl leading-5">{left === 0 ? id : `${id}, ${left} left`}</span>
              <span className="text-sm leading-5">{left === 0 ? `${inShort}. Sold at the harbour` : inShort}</span>
            </label>
          )
        })}
      </fieldset>
    </Panel>
  )
}
