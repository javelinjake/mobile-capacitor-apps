import { dailyFor, dailyRecordOf, pastDailies } from '@ld/high-tide-core'
import { useNavigate } from 'react-router'
import { LockIcon } from '@/components/icons'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { Stars } from '@/components/Stars'
import { dateName } from '@/lib/clock'
import { dailyPlace, morePlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'

/** Every daily beach there has been, newest first. They come with the purchase. */
export function PastScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const dates = pastDailies(useToday())
  const canBuy = !save.unlocked && shopMode() !== 'none'

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Past beaches" onBack={goBack} />
      <ScreenBody className="gap-3">
        {dates.length === 0 ? <p className="text-[1.1875rem] leading-snug">Today’s is the first there’s been. It’ll be here tomorrow.</p> : null}
        {canBuy ? <button type="button" className="btn btn-secondary shrink-0" onClick={() => void navigate(morePlace('past'))}>Open them all</button> : null}
        <ul className="flex flex-col gap-1.5">
          {dates.map((date) => {
            const { stars, tides } = dailyRecordOf(save, date)
            return (
              <li key={date}>
                <button type="button" className="btn h-auto min-h-[4rem] w-full justify-between bg-panel-raised px-4 py-1.5 text-left font-sans text-white shadow-none" onClick={() => void navigate(save.unlocked || tides > 0 ? dailyPlace(date) : morePlace('past'))}>
                  <span className="min-w-0">
                    <span className="block truncate text-[1.1875rem] font-bold leading-tight">{dailyFor(date)?.name}</span>
                    <span className="block text-base font-semibold leading-snug">{dateName(date)}</span>
                  </span>
                  {stars > 0 ? <Stars count={stars} size={22} /> : save.unlocked ? null : <LockIcon />}
                </button>
              </li>
            )
          })}
        </ul>
      </ScreenBody>
    </Screen>
  )
}
