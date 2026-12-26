import type { Order, Save } from '@ld/little-fixing-core'
import type { Ref } from 'react'
import { canOrder, findItem, noteFor, onTheStep, onTheWay, orderStage, pounds, village, whichMorning } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { iconUrl } from '@/world/art/icons'
import { inOrder, stageWords, totalWords } from './order-words'

/** As many as are drawn before you ask for the rest. The box can hold 96. */
const FIRST_FEW = 12

/** What has been ordered from you, how far each has got, and what they come to. What you order is on one of Pat’s slips. */
export function Orders({ save, onSlip }: { save: Save, onSlip: () => void }) {
  return (
    <>
      {canOrder(save) ? <Slips save={save} onSlip={onSlip} /> : null}
      <Waiting save={save} />
    </>
  )
}

/** The pad of slips for the van, and what it is bringing. */
function Slips({ save, onSlip }: { save: Save, onSlip: () => void }) {
  const [next] = onTheWay(save)
  return (
    <div className="mt-1 flex items-center justify-between gap-2">
      <p>{onTheStep(save).length > 0 ? 'There’s a parcel on your step.' : next ? `The van comes ${whichMorning(save.day, next.day)}.` : 'Need filament yourself?'}</p>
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
  const orders = inOrder(save)
  if (orders.length === 0)
    return <p className="py-3 text-lg">{save.nextOrder === 1 ? 'No orders yet. The box for them is ready. It’s been ready for some time.' : 'No orders waiting. The box has gone back to being a box.'}</p>
  const isCut = !isAll && orders.length > FIRST_FEW
  return (
    <>
      <ul aria-label="Orders">
        {(isCut ? orders.slice(0, FIRST_FEW) : orders).map((order, index) => <OrderRow key={order.id} ref={index === FIRST_FEW ? firstAdded : undefined} order={order} save={save} />)}
      </ul>
      {isCut ? <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => setIsAll(true)}>{`Show all ${orders.length}`}</button> : null}
      <p className="py-3 text-lg text-base-content/80">{totalWords(save)}</p>
    </>
  )
}

function OrderRow({ ref, order, save }: { ref?: Ref<HTMLLIElement>, order: Order, save: Save }) {
  const { from, note } = noteFor(order)
  const isToStart = orderStage(save, order.id) === 'not-started'
  return (
    <li ref={ref} tabIndex={ref ? -1 : undefined} className="lf-row outline-none">
      <span className="lf-thing"><img src={iconUrl(order.item)} alt="" width={56} height={56} /></span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2 text-lg">
          <h2>{findItem(village, order.item).name}</h2>
          <p>{pounds(order.price)}</p>
        </div>
        <p className="text-sm text-base-content/80">{note ? `${from}: “${note}”` : from}</p>
        <p className={isToStart ? 'text-speaker' : 'text-primary'}>{stageWords(village, save, order)}</p>
      </div>
    </li>
  )
}
