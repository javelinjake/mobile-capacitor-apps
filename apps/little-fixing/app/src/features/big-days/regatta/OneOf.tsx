import type { ReactNode } from 'react'
import { Icon } from '@/components/Icon'
import { ASK } from './words'

/** Three to choose from in a row, with one of them always chosen. The arrows go along it, and choose as they go. */
export function OneOf<Id extends string>({ name, ids, chosen, words, isHere, iconFor, noteFor, onChoose }: {
  name: string
  ids: readonly Id[]
  chosen: Id
  words: Record<Id, string>
  /** The arrows are on this row. */
  isHere: boolean
  iconFor?: (id: Id) => string
  noteFor?: (id: Id) => string | null
  onChoose: (id: Id) => void
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-sm leading-[1rem]" aria-hidden>{name}</p>
      <div role="radiogroup" aria-label={name} className="lf-ways lf-ways-three">
        {ids.map(id => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={chosen === id}
            tabIndex={chosen === id ? 0 : -1}
            data-way={id}
            data-picked={(isHere && chosen === id) || undefined}
            data-haptics="none"
            className={`lf-way ${chosen === id ? 'lf-chosen' : ''}`}
            onClick={() => onChoose(id)}
          >
            <Pictured icon={iconFor?.(id)}>{words[id]}</Pictured>
            {noteFor?.(id) && <span className="text-sm leading-[1rem]">{noteFor(id)}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

/** At the foot of both halves of it. She is never cross about it, however many times. A presses it once the arrows are on it. */
export function AskMags({ isPicked, ask }: { isPicked: boolean, ask: () => void }) {
  return <button type="button" className={`btn ${isPicked ? 'btn-primary' : 'btn-outline'} flex-1 px-1`} data-picked={isPicked || undefined} onClick={ask}>{ASK}</button>
}

function Pictured({ icon, children }: { icon?: string, children: ReactNode }) {
  return (
    <>
      {icon && <Icon id={icon} times={2} />}
      <span>{children}</span>
    </>
  )
}
