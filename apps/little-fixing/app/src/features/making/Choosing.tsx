import type { PlasticId, Save } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import type { At, Wanted } from './wanted'
import { find, salePlastic, uses, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { haptics } from '@/lib/feedback'
import { minutesFor } from './wanted'
import { andAlso, samePlastic, takes, whereMore, whoWants } from './words'

/** What it takes, a way to something else, and who wants it: the top of the printer page, under its name. */
export function AboutIt({ save, at, wanted, onOther }: { save: Save, at: At, wanted: Wanted, onOther: (() => void) | null }) {
  const who = whoWants(village, save, wanted)
  const also = andAlso(village, save, wanted)
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p>{takes(village, minutesFor(village, save, at, wanted), wanted)}</p>
        {onOther ? <button type="button" className="btn btn-outline -mb-1 min-h-11! shrink-0 px-3 text-base" onClick={onOther}>Something else</button> : null}
      </div>
      <p className={who.startsWith('“') ? 'text-clue' : undefined}>{who}</p>
      {also ? <p>{also}</p> : null}
    </>
  )
}

/**
 * The five plastics, all in sight at once: a choice you had to scroll to would look like a choice you do not have. It
 * says what each is good for and never which one is right, unless "Name the plastic" is on. `beside` goes in the sixth
 * place, next to Nylon, which has the whole row without it.
 */
export function Plastics({ save, item, chosen, namesPlastic, beside, onChoose }: {
  save: Save
  item: string
  chosen: PlasticId | null
  namesPlastic: boolean
  beside?: ReactNode
  onChoose: (plastic: PlasticId) => void
}) {
  const part = find(village, item)
  const needed = uses(part)
  return (
    <fieldset className="grid grid-cols-2 gap-[inherit]">
      <legend className="sr-only">Print it in</legend>
      {village.plastics.map(({ id, inShort }) => {
        const left = save.spools[id]
        const isShort = left < needed
        const more = !isShort ? null : left > 0 ? `Needs ${needed}` : whereMore(village, save, id)
        const suits = namesPlastic && id === part.plastic
        return (
          <label key={id} className={`lf-choice lf-plastic ${suits ? 'lf-suits' : ''}`}>
            <input
              type="radio"
              name="plastic"
              className="sr-only"
              disabled={isShort}
              checked={chosen === id}
              onChange={() => {
                haptics.tick()
                onChoose(id)
              }}
            />
            <span className="text-xl">
              {`${id}, ${left === 0 ? 'none' : left} `}
              {left > 0 ? <span className="sr-only">{left === 1 ? 'print ' : 'prints '}</span> : null}
              left
            </span>
            {/* With the width of two, Nylon says it all on one line. */}
            <span className="flex flex-wrap justify-center gap-x-2 text-sm">
              <span>{more ? `${inShort}.` : inShort}</span>
              {more ? <span>{more}</span> : null}
            </span>
            {suits ? <span className="text-sm">Suits this job</span> : null}
          </label>
        )
      })}
      {beside}
    </fieldset>
  )
}

/** A copy to sell is made in what the first one was, so there is nothing to choose. */
export function SamePlastic({ save, item }: { save: Save, item: string }) {
  const plastic = salePlastic(village, save, item)
  const left = save.spools[plastic]
  return (
    <div className="flex items-center gap-3 rounded-box bg-base-200 px-3 py-2">
      <Icon id={`spool-${plastic}`} />
      <p>
        <span className="block text-lg">{`${plastic}, ${left} ${left === 1 ? 'print' : 'prints'} left`}</span>
        <span className="block text-sm">{samePlastic(village, item)}</span>
      </p>
    </div>
  )
}
