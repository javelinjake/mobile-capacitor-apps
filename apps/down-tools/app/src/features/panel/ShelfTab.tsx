import type { DigState } from '@ld/down-tools-core'
import { BALANCE, FINDS, fullShelves, SHELF_IDS, starsFor, starsOn } from '@ld/down-tools-core'
import { formatNumber, formatPercent } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Star } from '@/lib/icons'
import { Picture } from '@/lib/pictures'
import { FIND_WORDS, SHELF_NAMES } from '@/lib/words/finds'

const { stars, starPay, shelfDig } = BALANCE.finds

/** Everything that has ever been dug up, kept for good. */
export function ShelfTab({ dig }: { dig: DigState }) {
  const [picked, setPicked] = useState<string | null>(null)
  const { shelf } = dig
  const found = FINDS.filter(({ id }) => shelf[id]).length
  const full = fullShelves(shelf)
  const count = picked ? shelf[picked] ?? 0 : 0
  const need = stars.find(each => each > count)

  return (
    <div className="flex flex-col gap-2">
      <div className="sticky top-0 z-10 flex min-h-[4.25rem] items-center gap-3 rounded-2xl bg-base-300 px-3 py-1.5" data-testid="shelf-card" aria-live="polite">
        {picked && count > 0
          ? (
              <>
                <Picture name={`find_${picked}`} className="size-14" />
                <div className="min-w-0">
                  <p className="text-xl font-extrabold leading-tight">{FIND_WORDS[picked]!.name}</p>
                  <p className="text-base leading-tight text-base-content/85">{FIND_WORDS[picked]!.line}</p>
                  <p className="dt-num text-base font-bold leading-tight text-secondary">{`Found ${formatNumber(count)}. ${need ? `${formatNumber(need - count)} more for another star` : 'Every star'}`}</p>
                </div>
              </>
            )
          : (
              <p className="text-base leading-snug">
                <strong className="font-extrabold">{`${formatNumber(found)} of ${formatNumber(FINDS.length)} found. `}</strong>
                {`Your stars make muck sell for ${formatPercent(starsOn(BALANCE, shelf) * starPay)} more. A full shelf makes everybody dig ${formatPercent(shelfDig)} faster.`}
              </p>
            )}
      </div>
      {SHELF_IDS.map(id => (
        <section key={id} aria-label={SHELF_NAMES[id]} className="rounded-2xl bg-base-200 px-2 pb-1 pt-1.5">
          <h3 className="flex justify-between px-1 text-base font-bold leading-tight">
            {SHELF_NAMES[id]}
            {full.includes(id) ? <span className="text-success">Full</span> : null}
          </h3>
          <ul className="grid grid-cols-5 gap-1">
            {FINDS.filter(find => find.shelf === id).map(({ id: find }) => {
              const times = shelf[find] ?? 0
              const earned = starsFor(BALANCE, times)
              return (
                <li key={find}>
                  <button
                    type="button"
                    data-press
                    disabled={times === 0}
                    aria-label={times > 0 ? `${FIND_WORDS[find]!.name}, ${formatNumber(earned)} stars` : 'Not found yet'}
                    aria-pressed={picked === find}
                    className={`flex h-16 w-full flex-col items-center justify-center rounded-xl ${picked === find ? 'bg-base-300' : ''}`}
                    onClick={() => setPicked(picked === find ? null : find)}
                  >
                    <Picture name={`find_${find}`} hidden={times === 0} className="size-11" />
                    <span className="flex h-3.5">{times > 0 ? stars.map((each, n) => <Star key={each} earned={n < earned} />) : null}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
