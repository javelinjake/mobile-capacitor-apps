import { BANDS } from '@ld/mudfest-core'
import { Pull } from '@/components/poster'
import { useFestival } from '@/lib/game/use-festival'
import { cash, twistWords } from '@/lib/words'

const BIGGEST_FIRST = [...BANDS.entries()].sort(([, a], [, b]) => b.pull - a.pull || b.cost - a.cost)

/** All twenty bands: how big they are, what comes with them, and which you have had. */
export function BandsSheet() {
  const { career } = useFestival()
  return (
    <div className="flex flex-col gap-3 pb-[var(--safe-bottom)]">
      <p className="text-base">{`You’ve had ${career.bands.length} of ${BANDS.length}.`}</p>
      <ul className="grid gap-1.5">
        {BIGGEST_FIRST.map(([id, band]) => {
          const had = career.bands.includes(id)
          return (
            <li key={band.id} className="mf-ticket flex flex-col gap-1 bg-base-200 px-3 py-2">
              <span className="flex items-baseline justify-between gap-3">
                <span className={`mf-title text-lg leading-tight ${had ? 'text-primary' : ''}`}>{band.name}</span>
                <span className="font-bold">{cash(band.cost)}</span>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className="text-sm text-base-content/80">{twistWords(band.twist)}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm">
                  {had ? <b>Had</b> : null}
                  <Pull of={band.pull} />
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
