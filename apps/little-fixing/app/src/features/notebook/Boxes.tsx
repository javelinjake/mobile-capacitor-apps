import type { Box, Save } from '@ld/little-fixing-core'
import type { Ref } from 'react'
import { boxPays, boxStage, canOrder, noteFor, onTheStep, onTheWay, pounds, village, whenItIs } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { QueueList } from '@/components/plate/QueueList'
import { boxName, listOf } from '@/lib/several'
import { iconUrl } from '@/world/art/icons'
import { hasEnough, inOrder, stageWords, totalWords } from './box-words'

/** As many as are drawn before you ask for the rest. The book holds five now, and an old one can come with twenty. */
const FIRST_FEW = 12

/** The boxes people want: who each is for, how far it has got, and what it pays. Under them is whatever is laid out for them. What you want yourself is on one of Pat’s slips. */
export function Boxes({ save, onSlip, onTakeApart }: { save: Save, onSlip: () => void, onTakeApart: (plateId: string) => void }) {
  return (
    <>
      {canOrder(save) ? <Slips save={save} onSlip={onSlip} /> : null}
      <Waiting save={save} />
      <QueueList save={save} onTakeApart={onTakeApart} />
    </>
  )
}

/** The pad of slips for the van, and what it is bringing. */
function Slips({ save, onSlip }: { save: Save, onSlip: () => void }) {
  const [next] = onTheWay(save)
  return (
    <div className="mt-1 flex items-center justify-between gap-2">
      <p>{onTheStep(save).length > 0 ? 'There’s a parcel on your step.' : next ? `${next.minute ? 'Your parcel' : 'The van'} comes ${whenItIs(save.day, next)}.` : 'Need filament yourself?'}</p>
      <button type="button" className="btn btn-outline shrink-0 px-3" onClick={onSlip}>Order some</button>
    </div>
  )
}

function Waiting({ save }: { save: Save }) {
  const [isAll, setIsAll] = useState(false)
  // The button goes once it is pressed. Whoever is not using a finger carries on from the first one it added.
  const firstAdded = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (isAll)
      firstAdded.current?.focus({ preventScroll: true })
  }, [isAll])
  const boxes = inOrder(save)
  if (boxes.length === 0)
    return <p className="py-3 text-lg">{save.nextBox === 1 ? 'Nobody’s asked for a box of anything yet. The tape’s ready. It’s been ready for some time.' : 'No boxes waiting. You’ve got the tape on your wrist, like a bracelet.'}</p>
  const isCut = !isAll && boxes.length > FIRST_FEW
  return (
    <>
      <ul aria-label="Boxes">
        {(isCut ? boxes.slice(0, FIRST_FEW) : boxes).map((box, index) => <BoxRow key={box.id} ref={index === FIRST_FEW ? firstAdded : undefined} box={box} save={save} />)}
      </ul>
      {isCut ? <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => setIsAll(true)}>{`Show all ${boxes.length}`}</button> : null}
      <p className="py-3 text-lg text-base-content/80">{totalWords(save)}</p>
    </>
  )
}

function BoxRow({ ref, box, save }: { ref?: Ref<HTMLLIElement>, box: Box, save: Save }) {
  const { from, note } = noteFor(box)
  const items = box.pieces.map(({ item }) => item)
  const isToStart = boxStage(save, box) === 'to-lay'
  const has = hasEnough(village, save, box)
  return (
    <li ref={ref} tabIndex={ref ? -1 : undefined} className="lf-row outline-none">
      <span className="lf-thing"><img src={iconUrl(items[0]!)} alt="" width={56} height={56} /></span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2 text-lg">
          <h2>{`${boxName(box)}, in ${box.plastic}`}</h2>
          <p>{pounds(boxPays(box))}</p>
        </div>
        <p className={isToStart ? 'text-speaker' : 'text-primary'}>{stageWords(village, save, box)}</p>
        {has ? <p className={has.isEnough ? 'text-sm' : 'text-sm text-clue'}>{has.words}</p> : null}
        <p className="text-sm">{`${listOf(village, items)}.`}</p>
        <p className="text-sm text-base-content/80">{note ? `${from}: “${note}”` : from}</p>
      </div>
    </li>
  )
}
