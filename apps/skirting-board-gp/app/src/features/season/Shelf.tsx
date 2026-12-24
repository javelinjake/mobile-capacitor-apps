import type { EconomyState } from '@ld/skirting-board-gp-core'
import { DEFAULT_TOUR, goldsHere, houseWon, placeFor, racesHere } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { HOUSE_COUNT, houseWords } from '@/lib/career/houses'

const { housesInYear } = DEFAULT_TOUR
const YEARS = Array.from({ length: HOUSE_COUNT / housesInYear }, (_, year) => year)

/** Every house on tour as a cup on a shelf, a shelf to a year, and the ones won by name with their golds. */
export function Shelf({ economy }: { economy: EconomyState }) {
  const [open, setOpen] = useState(false)
  const { golds, house } = economy.tour
  const won = [...golds, ...(houseWon(economy) ? [goldsHere(economy)] : [])]
  const races = racesHere(placeFor(house)).length
  return (
    <section aria-label="Houses won" data-testid="shelf">
      <h3 className="text-lg font-bold">Houses won</h3>
      <p className="text-sm text-base-content/80">{`${won.length > HOUSE_COUNT ? `All ${formatNumber(HOUSE_COUNT)}, and ${formatNumber(won.length - HOUSE_COUNT)} more going round again` : `${formatNumber(won.length)} of ${formatNumber(HOUSE_COUNT)}`}. A cup turns gold when every race in the house is.`}</p>
      <div className="mt-1 flex flex-col gap-2" aria-hidden="true">
        {YEARS.map(year => (
          <div key={year} className="grid grid-cols-12 gap-1 border-b-4 border-construction px-1">
            {Array.from({ length: housesInYear }, (_, index) => {
              const at = year * housesInYear + index
              return <Cup key={at} golds={won[at]} races={races} here={at + 1 === house} />
            })}
          </div>
        ))}
      </div>
      {won.length > 0
        ? <button type="button" className="btn btn-outline mt-2 min-h-12 w-full text-lg" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close the list' : 'Houses by name'}</button>
        : null}
      {open && won.length > 0
        ? (
            <ol className="mt-2 flex flex-col gap-1">
              {won.map((count, index) => ({ count, number: index + 1 })).reverse().map(({ count, number }) => (
                <li key={number} className="flex min-h-10 items-center gap-3 border-2 border-construction px-3 py-1">
                  <span className="sb-num w-6 text-sm">{formatNumber(number)}</span>
                  <span className="min-w-0 flex-1 truncate text-lg font-bold leading-none -my-0.5 py-0.5">{houseWords(number).name}</span>
                  <span className="text-sm text-base-content/80">{`${formatNumber(count)} of ${formatNumber(races)} golds`}</span>
                </li>
              ))}
            </ol>
          )
        : null}
    </section>
  )
}

function Cup({ golds, races, here }: { golds: number | undefined, races: number, here: boolean }) {
  const won = golds !== undefined
  const colour = !won ? 'fill-none stroke-construction' : golds >= races ? 'fill-medal-gold stroke-medal-gold' : 'fill-medal-silver stroke-medal-silver'
  return (
    <svg viewBox="0 0 20 24" className={`w-full ${here && !won ? 'sb-ready' : ''}`} strokeWidth="1.4">
      <path d="M5 4h10v5a5 5 0 0 1-10 0z" className={here && !won ? 'fill-none stroke-primary' : colour} />
      <path d="M5 5.5H2.5V7A3 3 0 0 0 5.4 10M15 5.5h2.5V7a3 3 0 0 1-2.9 3" className={here && !won ? 'fill-none stroke-primary' : `${won ? golds >= races ? 'stroke-medal-gold' : 'stroke-medal-silver' : 'stroke-construction'} fill-none`} />
      <path d="M9 14h2v5H9zM6 19h8v4H6z" className={here && !won ? 'fill-none stroke-primary' : colour} />
    </svg>
  )
}
