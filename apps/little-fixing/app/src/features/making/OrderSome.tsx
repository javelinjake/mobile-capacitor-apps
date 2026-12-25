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

/** When a plastic has run out: whether more is coming, and a way to order some without walking anywhere. */
export function OrderSome({ save, wanted, onOrder }: { save: Save, wanted: Wanted, onOrder: () => void }) {
  const missing = runOut(save, wanted)
  if (!canOrder(save) || missing.length === 0)
    return null
  const isHere = onTheStep(save).some(({ spools }) => missing.some(id => spools[id]))
  const coming = missing.map(id => onItsWay(save, id)).find(next => next !== null)
  const day = comesOn(village, save)
  return (
    <div className="flex flex-col items-start gap-1.5">
      {isHere ? <p>There’s some in the parcel on your step.</p> : coming ? <p>{`${coming.words}.`}</p> : null}
      <button type="button" className="btn btn-outline min-h-11! px-3 text-base" onClick={onOrder}>
        {`Order some for ${day === save.day + 1 ? 'the morning' : dayName(day)}`}
      </button>
    </div>
  )
}
