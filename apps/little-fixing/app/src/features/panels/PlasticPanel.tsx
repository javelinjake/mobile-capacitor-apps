import type { PlasticId, Save, Village } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'
import { find, JOB, PRINTER, printMinutes } from '@ld/little-fixing-core'
import { useState } from 'react'
import { haptics } from '@/lib/feedback'
import { Panel } from './Panel'

/** Choosing what to print it in. It shows the clue and what each plastic is good for, and never says which one is right. */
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
      style={style}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn flex-1" onClick={onClose}>Not now</button>
          <button type="button" className="btn btn-primary flex-[2]" disabled={!chosen} onClick={() => chosen && onChoose(chosen)}>Print it</button>
        </>
      )}
    >
      <p className="text-clue">
        {part.clue}
        .
      </p>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5">{`${minutes} minutes. Print it in:`}</legend>
        {village.plastics.map(({ id, goodFor }) => {
          const left = save.spools[id]
          return (
            <label key={id} className="lf-choice justify-start gap-3 text-left">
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
              <span className="w-16 shrink-0 text-xl leading-5">
                {id}
                <span className="block text-sm">{`${left} left`}</span>
              </span>
              <span className="leading-5">{left === 0 ? `${goodFor}. Sold at the harbour` : goodFor}</span>
            </label>
          )
        })}
      </fieldset>
    </Panel>
  )
}
