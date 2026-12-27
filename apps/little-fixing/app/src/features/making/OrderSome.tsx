import type { Save } from '@ld/little-fixing-core'
import type { At, Wanted } from './wanted'
import { comesOn, dayName, hasCablePost, onItsWay, onTheStep, village } from '@ld/little-fixing-core'
import { needsSome, runOut } from './running-out'

/**
 * When a plastic has run out: a way to order some without walking anywhere. `isTile` is the size of one of the plastics,
 * to go beside them where nobody has to scroll to it: they say themselves whether more is coming. On its own, this does.
 */
export function OrderSome({ save, at, wanted, isTile = false, onOrder }: { save: Save, at: At, wanted: Wanted, isTile?: boolean, onOrder: () => void }) {
  if (!needsSome(save, at, wanted))
    return null
  const missing = runOut(save, at, wanted)
  const day = comesOn(village, save)
  const when = `for ${day === save.day ? 'this evening' : day === save.day + 1 ? hasCablePost(save) ? 'tomorrow evening' : 'the morning' : dayName(day)}`
  const button = (
    <button type="button" className={`btn btn-outline lf-go ${isTile ? 'lf-order-some' : 'px-4!'}`} onClick={onOrder}>
      <span>Order some</span>
      {' '}
      <span className="text-sm">{when}</span>
    </button>
  )
  if (isTile)
    return button
  const isHere = onTheStep(save).some(({ spools }) => missing.some(id => spools[id]))
  const coming = missing.map(id => onItsWay(save, id)).find(next => next !== null)
  return (
    <div className="flex flex-col items-start gap-1.5">
      {isHere ? <p>There’s some in the parcel on your step.</p> : coming ? <p>{`${coming.words}.`}</p> : null}
      {button}
    </div>
  )
}
