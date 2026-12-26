import type { BreakId, PlasticId } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import { BREAKS, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { goodFor, WHAT_BROKE, WHAT_NEXT } from './words'

/** The four ways a thing can break, or the five things to make it of again. As many as fit, and always in the same places. */

/** `picked` is the one the handheld’s arrows have come to. A presses it. */
interface Choosing<Id> { picked: Id | null, onChoose: (id: Id) => void }

export function Breaks({ picked, onChoose }: Choosing<BreakId>) {
  return (
    <Group name={WHAT_BROKE}>
      {BREAKS.map(({ id, name }) => (
        <Choice key={id} id={id} isPicked={picked === id} onPress={() => onChoose(id)} className="lf-break">
          <Icon id={`break-${id}`} times={3} />
          <span>{name}</span>
        </Choice>
      ))}
    </Group>
  )
}

export function Plastics({ picked, onChoose }: Choosing<PlasticId>) {
  return (
    <Group name={WHAT_NEXT}>
      {village.plastics.map(({ id }) => (
        <Choice key={id} id={id} isPicked={picked === id} onPress={() => onChoose(id)}>
          <Icon id={`spool-${id}`} times={2} />
          <span className="flex min-w-0 flex-col text-left leading-tight">
            <span>{id}</span>
            <span className="text-sm">{goodFor(id)}</span>
          </span>
        </Choice>
      ))}
    </Group>
  )
}

function Group({ name, children }: { name: string, children: ReactNode }) {
  return (
    <div role="group" aria-label={name} className="lf-ways">
      <p className="lf-ways-name" aria-hidden="true">{name}</p>
      {children}
    </div>
  )
}

function Choice({ id, isPicked, onPress, className = '', children }: { id: string, isPicked: boolean, onPress: () => void, className?: string, children: ReactNode }) {
  return (
    <button type="button" id={`lf-way-${id}`} data-main={isPicked || undefined} data-picked={isPicked || undefined} className={`lf-way ${className}`} onClick={onPress}>
      {children}
    </button>
  )
}
