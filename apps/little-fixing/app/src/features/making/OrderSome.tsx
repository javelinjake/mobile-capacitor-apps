import type { PlasticId, Save } from '@ld/little-fixing-core'
import type { Wanted } from './wanted'
import { canOrder, comesOn, dayName, findItem, onItsWay, onTheStep, plasticsByVan, salePlastic, uses, village } from '@ld/little-fixing-core'

/** What this would use that has run out, and that the van could bring. */
function runOut(save: Save, { item, for: whoFor }: Wanted): PlasticId[] {
  const needed = uses(findItem(village, item))
  const byVan = plasticsByVan(village, save).map(({ id }) => id)
  const wanted = whoFor === 'job' ? byVan : byVan.filter(id => id === salePlastic(village, save, item))
  return wanted.filter(id => save.spools[id] < needed)
}

/**
 * When a plastic has run out: a way to order some without walking anywhere. `isTile` is the size of one of the plastics,
 * to go beside them where nobody has to scroll to it. On its own, it says first whether more is coming.
 */
export function OrderSome({ save, wanted, isTile = false, onOrder }: { save: Save, wanted: Wanted, isTile?: boolean, onOrder: () => void }) {
  const missing = runOut(save, wanted)
  if (!canOrder(save) || missing.length === 0)
    return null
  const day = comesOn(village, save)
  const when = `for ${day === save.day + 1 ? 'the morning' : dayName(day)}`
  if (isTile) {
    return (
      <button type="button" className="btn btn-outline lf-go lf-order-some" onClick={onOrder}>
        <span>Order some</span>
        {' '}
        <span className="text-sm">{when}</span>
      </button>
    )
  }
  const isHere = onTheStep(save).some(({ spools }) => missing.some(id => spools[id]))
  const coming = missing.map(id => onItsWay(save, id)).find(next => next !== null)
  return (
    <div className="flex flex-col items-start gap-1.5">
      {isHere ? <p>There’s some in the parcel on your step.</p> : coming ? <p>{`${coming.words}.`}</p> : null}
      <button type="button" className="btn btn-outline min-h-11! px-3 text-base" onClick={onOrder}>{`Order some ${when}`}</button>
    </div>
  )
}
