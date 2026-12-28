import type { PlasticId, Save } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import type { At, Wanted } from './wanted'
import type { Coming } from './words'
import { find, salePlastic, uses, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { haptics } from '@/lib/feedback'
import { minutesFor } from './wanted'
import { andAlso, comingWords, samePlastic, takes, whereMore, whoWants } from './words'

/** What it takes and who wants it: the top of the printer page, under its name. */
export function AboutIt({ save, at, wanted }: { save: Save, at: At, wanted: Wanted }) {
  const who = whoWants(village, save, wanted)
  const also = andAlso(village, save, wanted)
  return (
    <>
      <p>{takes(village, minutesFor(village, save, at, wanted), wanted)}</p>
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
        const coming = left === 0 ? comingWords(save, id) : null
        const more = !isShort || coming ? null : left > 0 ? `Needs ${needed}` : whereMore(village, save, id)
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
            <HowMuch name={id} left={left} coming={coming} />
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

/**
 * "PLA, 3 left", or "ASA, due Thu" when there is none and more is on its way. That goes here and not under it, so that
 * a parcel never pushes the last of them off the bottom of the page.
 */
export function HowMuch({ name, left, coming }: { name: string, left: number, coming: Coming | null }) {
  if (coming) {
    return (
      <span className="text-xl">
        {`${name}, `}
        <span className="sr-only">{`none left, ${coming.aloud}`}</span>
        <span aria-hidden="true">{coming.inShort}</span>
      </span>
    )
  }
  return (
    <span className="text-xl">
      {`${name}, ${left === 0 ? 'none' : left} `}
      {left > 0 ? <span className="sr-only">{left === 1 ? 'print ' : 'prints '}</span> : null}
      left
    </span>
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
