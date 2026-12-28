import type { BreakId, PlasticId } from '@ld/little-fixing-core'
import type { ReactNode } from 'react'
import { BREAKS, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { goodFor, WHAT_BROKE, WHAT_NEXT } from './words'

/** The four ways a thing can break, two across, or the five things to make it of again, three across. */
export const BREAK_ROWS = inRowsOf(2, BREAKS.map(({ id }) => id))
export const PLASTIC_ROWS = inRowsOf(3, village.plastics.map(({ id }) => id))

function inRowsOf<Id>(across: number, ids: readonly Id[]): Id[][] {
  return Array.from({ length: Math.ceil(ids.length / across) }, (_, row) => ids.slice(row * across, (row + 1) * across))
}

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

/** `isOnlyRoom` holds their place open and is no more than that: nothing on it has a name for the arrows to find instead of the real one. */
export function Plastics({ picked, isOnlyRoom = false, onChoose }: Choosing<PlasticId> & { isOnlyRoom?: boolean }) {
  return (
    <Group name={WHAT_NEXT} className="lf-ways-three">
      {village.plastics.map(({ id }) => (
        <Choice key={id} id={isOnlyRoom ? undefined : id} isPicked={picked === id} onPress={() => onChoose(id)}>
          <Icon id={`spool-${id}`} times={3} />
          <span>{id}</span>
          <span className="text-sm leading-[1rem]">{goodFor(id)}</span>
        </Choice>
      ))}
    </Group>
  )
}

function Group({ name, className = '', children }: { name: string, className?: string, children: ReactNode }) {
  return (
    <div role="group" aria-label={name} className={`lf-ways ${className}`}>
      {children}
    </div>
  )
}

function Choice({ id, isPicked, onPress, className = '', children }: { id: string | undefined, isPicked: boolean, onPress: () => void, className?: string, children: ReactNode }) {
  return (
    <button type="button" id={id && `lf-way-${id}`} data-main={isPicked || undefined} data-picked={isPicked || undefined} className={`lf-way ${className}`} onClick={onPress}>
      {children}
    </button>
  )
}
