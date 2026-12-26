import type { PlasticId, Save } from '@ld/little-fixing-core'
import type { At, Wanted } from './wanted'
import { canOrder, comesOn, dayName, onItsWay, onTheStep, plasticsByVan, village } from '@ld/little-fixing-core'
import { takesPlastic } from './wanted'

/** What this would use that has run out, and that the van could bring. */
function runOut(save: Save, at: At, wanted: Wanted): PlasticId[] {
  const { plastic, needed } = takesPlastic(village, save, at, wanted)
  const byVan = plasticsByVan(village, save).map(({ id }) => id)
  return byVan.filter(id => (plastic === null || id === plastic) && save.spools[id] < needed)
}

/**
 * When a plastic has run out: a way to order some without walking anywhere. `isTile` is the size of one of the plastics,
 * to go beside them where nobody has to scroll to it: they say themselves whether more is coming. On its own, this does.
 */
export function OrderSome({ save, at, wanted, isTile = false, onOrder }: { save: Save, at: At, wanted: Wanted, isTile?: boolean, onOrder: () => void }) {
  const missing = runOut(save, at, wanted)
  if (!canOrder(save) || missing.length === 0)
    return null
  const day = comesOn(village, save)
  const when = `for ${day === save.day + 1 ? 'the morning' : dayName(day)}`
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
