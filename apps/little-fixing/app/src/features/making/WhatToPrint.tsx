import type { Save } from '@ld/little-fixing-core'
import type { At, Wanted } from './wanted'
import { bigDays, find, findItem, forADay, inASentence, isUnsigned, pounds, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { nameOf, whyNotPrint } from './wanted'
import { shortReason } from './words'

const GROUPS = [
  { for: 'job', title: 'Somebody asked' },
  { for: 'day', title: 'For a big day' },
  { for: 'order', title: 'Ordered' },
  { for: 'stall', title: 'For the stall' },
] as const

/** Everything there is to print, by who it is for. Choosing one goes back to the page with that on it. */
export function WhatToPrint({ save, at, things, chosen, onChoose }: {
  save: Save
  at: At
  things: Wanted[]
  chosen: Wanted
  onChoose: (thing: Wanted) => void
}) {
  return GROUPS.map(({ for: whoFor, title }) => {
    const group = things.filter(thing => thing.for === whoFor)
    return group.length === 0
      ? null
      : (
          <section key={whoFor} className="flex flex-col gap-1.5">
            <h2 className="text-xl text-primary">{title}</h2>
            <ul className="flex flex-col gap-1.5">
              {group.map(thing => (
                <li key={thing.id}>
                  <Thing save={save} at={at} thing={thing} isChosen={thing.id === chosen.id} onChoose={() => onChoose(thing)} />
                </li>
              ))}
            </ul>
          </section>
        )
  })
}

function Thing({ save, at, thing, isChosen, onChoose }: { save: Save, at: At, thing: Wanted, isChosen: boolean, onChoose: () => void }) {
  const reason = whyNotPrint(village, save, at, thing)
  const why = reason && shortReason(village, at, thing, reason)
  return (
    <button type="button" className="lf-wanted" aria-current={isChosen} onClick={onChoose}>
      <Icon id={thing.item} />
      <span className="min-w-0 flex-1">
        <span className="block text-lg">{nameOf(village, thing.item)}</span>
        <span className="block text-sm">{forWhom(save, thing)}</span>
        {/* The clue’s red is too faint on the yellow of the one you have chosen, so there it is plum like the rest. */}
        {why ? <span className={`block text-sm ${isChosen ? '' : 'text-clue'}`}>{why}</span> : null}
      </span>
      {isChosen ? <span className="text-sm">This one</span> : null}
    </button>
  )
}

function forWhom(save: Save, { item, for: whoFor, order, count }: Wanted): string {
  if (whoFor === 'job') {
    const { who, pieces } = find(village, item)
    if (isUnsigned(save, item))
      return 'For whoever wrote the note'
    return pieces ? `For ${who}, ${count} to go` : `For ${who}`
  }
  if (whoFor === 'day')
    return `For ${inASentence(bigDays.find(({ id }) => id === forADay(item)!.day)!.name)}`
  const price = pounds(order?.price ?? findItem(village, item).sells)
  return whoFor === 'order' ? `${count} wanted, ${price}${count > 1 ? ' each' : ''}` : `${count === 0 ? 'None' : count} in the box, ${price}`
}
