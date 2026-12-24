import type { Day } from '@ld/half-time-core'
import { DAYS, isOpen, recordOf } from '@ld/half-time-core'
import { useToast } from '@ld/ui'
import { useNavigate } from 'react-router'
import { SettingsIcon } from '@/components/icons'
import { Logo } from '@/components/Logo'
import { RoundButton, Screen, ScreenActions, ScreenBody } from '@/components/Screen'
import { dayPlace, SETTINGS, unlockPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { shopMode, useOffer } from '@/lib/services/shop'
import { useToday } from '@/lib/use-today'
import { DailyCard } from './DailyCard'
import { DayCard } from './DayCard'

function OpenEveryDay() {
  const navigate = useNavigate()
  const offer = useOffer()
  return (
    <ScreenActions>
      <button type="button" className="btn btn-secondary btn-main h-14 min-h-0 w-full text-[1.1875rem]" onClick={() => void navigate(unlockPlace('home'))}>
        {offer ? `Open every day, ${offer.price}` : 'Open every day'}
      </button>
    </ScreenActions>
  )
}

/** Today's grid first, then the twelve days. */
export function HomeScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const save = useSave()
  const today = useToday()
  const isForSale = shopMode() !== 'none' && !save.unlocked

  function open(day: Day) {
    if (isOpen(save, day))
      void navigate(dayPlace(day.id))
    else if (isForSale)
      void navigate(unlockPlace('locked-day'))
    else
      toast.push('This one’s in the app, along with the other eight.')
  }

  return (
    <Screen>
      <header className="flex shrink-0 items-center justify-between pl-5 pr-4" style={{ paddingTop: 'calc(var(--safe-top) + 1.125rem)' }}>
        <h1 className="flex text-night"><Logo className="text-[2.8625rem]" /></h1>
        <RoundButton label="Settings" onPress={() => void navigate(SETTINGS)}><SettingsIcon /></RoundButton>
      </header>
      <ScreenBody className="gap-[1.125rem] short:gap-3">
        <DailyCard save={save} today={today} />
        <section>
          <h2 className="mb-2.5 text-[1.1875rem] font-extrabold leading-tight">Twelve days</h2>
          <ul className="grid grid-cols-3 gap-2.5">
            {DAYS.map(day => (
              <li key={day.id}>
                <DayCard day={day} won={recordOf(save, day.id).best?.won ?? 0} isLocked={!isOpen(save, day)} onOpen={open} />
              </li>
            ))}
          </ul>
        </section>
      </ScreenBody>
      {isForSale ? <OpenEveryDay /> : null}
    </Screen>
  )
}
