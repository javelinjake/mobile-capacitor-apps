import type { Me, Point, Season } from '@ld/one-lap-core'
import type { Bought } from '@/lib/shop/use-shop'
import { daysOf } from '@ld/one-lap-core'
import { useToast } from '@ld/ui'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { TickIcon } from '@/components/icons'
import { BackButton, Screen } from '@/components/Screen'
import { TrackMap } from '@/components/TrackMap'
import { usePast } from '@/lib/race/use-crews'
import { shop } from '@/lib/shop/shop'
import { usePrice, useShopping } from '@/lib/shop/use-shop'
import { count } from '@/lib/telemetry/counts'

const SAID: Record<Bought, [words: string, tone: 'info' | 'success'] | null> = {
  owned: ['It’s yours. Every track’s open.', 'success'],
  late: ['The shop has it, and we’re waiting to hear. Your tracks will open by themselves in a minute.', 'info'],
  pending: ['The shop’s waiting for somebody to say yes. Your tracks open as soon as they do.', 'info'],
  cancelled: null,
  nothing: ['There’s nothing to restore on this shop account.', 'info'],
}

const MONTHS: Record<Season['name'], string> = { Winter: 'February', Spring: 'May', Summer: 'August', Autumn: 'November' }

/** One price, once. Reached from a past track or a locked colour, and never pushed. */
export function SeasonScreen({ season, me, todaysMap, onBack }: { season: Season, me: Me, todaysMap: readonly Point[] | undefined, onBack: () => void }) {
  const toast = useToast()
  const { data: price, isPending: isAsking } = usePrice(season.id)
  const { data: past } = usePast()
  const { buy, restore } = useShopping()
  const isOwned = me.seasons.includes(season.id)
  const isBusy = buy.isPending || restore.isPending
  useEffect(() => count('season_seen'), [])

  const answers = {
    onSuccess: (bought: Bought) => {
      const said = SAID[bought]
      if (said)
        toast.push(...said)
    },
    onError: () => toast.push('The shop didn’t answer. You haven’t been charged. Try again in a minute.', 'error'),
  }
  const maps = [...(todaysMap ? [{ day: 'today', map: todaysMap }] : []), ...(past?.tracks ?? [])].slice(0, 5)

  return (
    <Screen insetBottom={false} onBack={onBack}>
      <header className="sand-stripes relative h-66 shrink-0 text-tarmac short:h-40" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="absolute left-1.5 z-10"><BackButton onBack={onBack} /></div>
        <div className="flex h-full flex-wrap content-center justify-center gap-x-1 px-2 pb-1 pt-3 short:flex-nowrap" aria-hidden="true">
          {maps.map(({ day, map }) => <TrackMap key={day} points={map} width={128} height={120} road={12} label="" className="h-[48%] w-[32%] short:h-full short:min-w-0 short:flex-1 short:nth-[n+4]:hidden" />)}
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col border-t-[6px] border-you bg-paper text-tarmac">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4.5 pt-5">
          <h1 className="font-race text-[2.75rem] font-extrabold leading-none">{`${season.name} season`}</h1>
          <p className="mt-2 text-lg leading-snug">Today’s track is free, every day, for good. The season adds:</p>
          <ul className="mt-4 flex flex-col gap-3 text-lg font-medium leading-snug">
            {[`All ${daysOf(season).length} tracks, to drive whenever you like`, 'Corner-by-corner times against any mate', 'Four more car colours'].map(line => (
              <li key={line} className="flex gap-3">
                <TickIcon className="size-7 text-up" />
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-5 font-bold leading-snug">{`Pay once, no renewal. Tracks you’ve bought stay yours after ${MONTHS[season.name]}.`}</p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1 px-4.5 pt-3" style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}>
          {isOwned
            ? <Link to="/past" className="btn btn-neutral btn-go">See the tracks</Link>
            : shop.isOpen
              ? (
                  <>
                    <button type="button" className="btn btn-neutral btn-go" disabled={isBusy || !price} onClick={() => buy.mutate(season.id, answers)}>
                      {buy.isPending ? 'One moment' : price ? `Buy the season, ${price}` : isAsking ? 'Asking the shop' : 'The shop’s shut'}
                    </button>
                    <button type="button" className="btn btn-words" disabled={isBusy} onClick={() => restore.mutate(undefined, answers)}>{restore.isPending ? 'Looking' : 'Restore a purchase'}</button>
                  </>
                )
              : <p className="rounded-box bg-you px-4 py-3 text-lg font-semibold leading-snug">Seasons are bought in the app, on a phone. Today’s track is free here too.</p>}
        </div>
      </main>
    </Screen>
  )
}
