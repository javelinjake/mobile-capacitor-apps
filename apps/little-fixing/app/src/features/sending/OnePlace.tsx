import type { PlasticId, Save } from '@ld/little-fixing-core'
import { farWords, isOnItsWay, MOST_SPOOLS, sendingWords, sentTo, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { haptics } from '@/lib/feedback'
import { postcardUrl } from '@/world/art/postcards'
import { anotherWords, giftWords, madeWords } from './words'

/** One place on the map: what they have made, or would like to, how a crate gets there, and what you put in it. */
export function OnePlace({ save, place, spools, onSpools }: { save: Save, place: string, spools: readonly PlasticId[], onSpools: (spools: PlasticId[]) => void }) {
  const { goes, would } = farWords[place]!
  const isGone = isOnItsWay(save, place)
  const soFar = [madeWords(save, place), giftWords(save, place)].filter(words => words !== null)
  return (
    <>
      <div className="flex items-center gap-3">
        <img className="lf-far-card" src={postcardUrl(place)} alt="" width={96} height={64} />
        <div className="min-w-0 flex-1 text-lg">
          {soFar.map(words => <p key={words}>{words}</p>)}
          {isGone ? <p role="status" className="text-primary">{sendingWords.onItsWay}</p> : null}
          {soFar.length === 0 && !isGone ? <p>{would}</p> : null}
        </div>
      </div>
      <p>{goes}</p>
      {isGone
        ? null
        : (
            <>
              {sentTo(save, place).length > 0 ? <p>{anotherWords(save, place)}</p> : null}
              <fieldset className="lf-far-spools">
                <legend className="mb-1">{sendingWords.spools}</legend>
                {village.plastics.map(({ id, goodFor, costs }) => {
                  const isIn = spools.includes(id)
                  return (
                    <label key={id} className="lf-choice">
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isIn}
                        disabled={!isIn && spools.length >= MOST_SPOOLS}
                        onChange={() => {
                          haptics.tick()
                          onSpools(isIn ? spools.filter(one => one !== id) : [...spools, id])
                        }}
                      />
                      <Icon id={`spool-${id}`} times={2} />
                      <span className="min-w-0 flex-1 text-left">
                        {`${id}, £${costs}`}
                        <span className="block text-sm">{goodFor}</span>
                      </span>
                    </label>
                  )
                })}
              </fieldset>
            </>
          )}
    </>
  )
}
