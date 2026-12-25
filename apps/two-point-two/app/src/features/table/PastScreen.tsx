import type { DailyRecord } from '@ld/two-point-two-core'
import { pastDailies, totalOf } from '@ld/two-point-two-core'
import { useNavigate } from 'react-router'
import { Figure } from '@/components/Figure'
import { LockIcon } from '@/components/icons'
import { Actions, Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { dateName, weekdayName } from '@/lib/clock'
import { morePlace, tablePlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { useToday } from '@/lib/use-today'
import { timeWords } from '@/lib/words'

function How({ record, isOpen }: { record?: DailyRecord, isOpen: boolean }) {
  if (record?.parts)
    return <Figure className="text-xl">{timeWords(totalOf(record.parts))}</Figure>
  if (record)
    return <span>{record.lost ? 'Wheel fell off' : 'Walked off'}</span>
  return isOpen
    ? <span>Have a go</span>
    : (
        <>
          <span className="sr-only">Locked</span>
          <LockIcon />
        </>
      )
}

/** Every daily stop there has been, newest first. Ones that were missed come with the purchase. */
export function PastScreen({ onBack }: { onBack: () => void }) {
  const save = useSave()
  const navigate = useNavigate()
  const dates = pastDailies(useToday())
  const canBuy = !save.unlocked && shopMode() !== 'none'

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Stops you’ve missed" onBack={onBack} />
      <ScreenBody className="gap-3">
        {dates.length === 0 ? <p className="text-lg leading-snug">Today’s is the first there’s been, so you haven’t missed one.</p> : null}
        <ul className="flex flex-col gap-0.5 overflow-hidden rounded-box">
          {dates.map(date => (
            <li key={date}>
              <button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 bg-white px-4 py-1.5 text-left" onClick={() => void navigate(save.unlocked || save.dailies[date] ? tablePlace(date) : morePlace('past'))}>
                <span className="min-w-0">
                  <span className="block text-lg font-semibold leading-tight">{weekdayName(date)}</span>
                  <span className="block text-base leading-tight">{dateName(date)}</span>
                </span>
                <span className="flex items-center gap-2 text-base font-semibold"><How record={save.dailies[date]} isOpen={save.unlocked} /></span>
              </button>
            </li>
          ))}
        </ul>
      </ScreenBody>
      {canBuy && dates.length > 0 ? <Actions><button type="button" className="btn btn-primary w-full" onClick={() => void navigate(morePlace('past'))}>Open them all</button></Actions> : null}
    </Screen>
  )
}
