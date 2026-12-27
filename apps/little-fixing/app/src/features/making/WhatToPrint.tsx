import type { Save } from '@ld/little-fixing-core'
import type { At, Wanted } from './wanted'
import { bigDays, find, findItem, forADay, inASentence, isDesign, isUnsigned, madeInWords, planItIsFor, pounds, village, whoseIs } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { boxFrom, listOf } from '@/lib/several'
import { titleOf, whyNotPrint } from './wanted'
import { shortReason } from './words'

const isForAPlan = ({ box }: Wanted) => box !== undefined && planItIsFor(box.id) !== null
const isFor = (...these: Wanted['for'][]) => (thing: Wanted) => these.includes(thing.for) && !isForAPlan(thing)
const isDrawing = ({ for: whoFor, item }: Wanted) => whoFor === 'stall' && isDesign(village, item)

const GROUPS: { title: string, has: (thing: Wanted) => boolean }[] = [
  { title: 'Somebody asked', has: isFor('job') },
  { title: 'For a big day', has: isFor('day') },
  { title: 'Laid out already', has: isFor('plate') },
  { title: 'Boxes', has: isFor('box', 'big') },
  { title: 'For the village', has: isForAPlan },
  { title: 'Your drawings', has: isDrawing },
  { title: 'To sell', has: thing => thing.for === 'stall' && !isDrawing(thing) },
]

/** Everything there is to print, by who it is for. Choosing one goes back to the page with that on it. */
export function WhatToPrint({ save, at, things, chosen, onChoose }: {
  save: Save
  at: At
  things: Wanted[]
  chosen: Wanted
  onChoose: (thing: Wanted) => void
}) {
  return GROUPS.map(({ title, has }) => {
    const group = things.filter(has)
    return group.length === 0
      ? null
      : (
          <section key={title} className="flex flex-col gap-1.5">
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
  const madeOf = thing.for === 'plate' ? madeInWords(village, thing.plate!) : thing.for === 'box' ? thing.box!.plastic : null
  const why = reason && shortReason(village, at, thing, reason)
  return (
    <button type="button" className="lf-wanted" aria-current={isChosen} onClick={onChoose}>
      <Icon id={thing.item} />
      <span className="min-w-0 flex-1">
        <span className="block text-lg">{`${titleOf(village, thing)}${madeOf ? `, in ${madeOf}` : ''}`}</span>
        <span className="block text-sm">{forWhom(save, thing)}</span>
        {/* The clue’s red is too faint on the yellow of the one you have chosen, so there it is plum like the rest. */}
        {why ? <span className={`block text-sm ${isChosen ? '' : 'text-clue'}`}>{why}</span> : null}
      </span>
      {isChosen ? <span className="text-sm">This one</span> : null}
    </button>
  )
}

function forWhom(save: Save, { item, items, for: whoFor, box, count }: Wanted): string {
  if (whoFor === 'job') {
    const { pieces, comesFrom } = find(village, item)
    const who = whoseIs(village, save, item)
    if (comesFrom === 'you')
      return 'For your own house'
    if (isUnsigned(save, item))
      return 'For whoever wrote the note'
    return pieces ? `For ${who}, ${count} to go` : `For ${who}`
  }
  if (whoFor === 'day')
    return `For ${inASentence(bigDays.find(({ id }) => id === forADay(item)!.day)!.name)}`
  if (whoFor === 'plate')
    return listOf(village, items)
  return box ? boxFrom(box) : `${count === 0 ? 'None' : count} in the box, ${pounds(findItem(village, item).sells)}`
}
