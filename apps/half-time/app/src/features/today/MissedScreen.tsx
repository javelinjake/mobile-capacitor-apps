import type { Save } from '@ld/half-time-core'
import { dailyFor, missedDailies } from '@ld/half-time-core'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { ForwardIcon } from '@/components/icons'
import { DayPicture } from '@/components/pictures/DayPicture'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { dateName, weekdayName } from '@/lib/clock'
import { dayPlace } from '@/lib/places'

/** Each grid is worked out as it is listed, so a year of them is not done all at once. */
const AT_A_TIME = 12

/** Every daily grid that was never finished, newest first. Part of the purchase. */
export function MissedScreen({ save, today, onBack }: { save: Save, today: string, onBack: () => void }) {
  const navigate = useNavigate()
  const [count, setCount] = useState(AT_A_TIME)
  const missed = missedDailies(save, today)
  const newest = missed.slice(0, count).join(' ')
  const days = useMemo(() => newest === '' ? [] : newest.split(' ').map(dailyFor), [newest])
  return (
    <Screen onBack={onBack}>
      <TitleBar title="Missed grids" onBack={onBack} />
      <ScreenBody className="gap-2.5">
        {days.length === 0 ? <p className="my-auto text-center text-lg">You’ve not missed one.</p> : null}
        <ul className="flex flex-col gap-2.5">
          {days.map(day => (
            <li key={day.id}>
              <button type="button" data-press className="flex min-h-[4.75rem] w-full items-center gap-3.5 rounded-[1.25rem] bg-white px-3.5 py-2.5 text-left" onClick={() => void navigate(dayPlace(day.id))}>
                <DayPicture picture={day.picture} className="h-11 w-11" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-extrabold leading-tight">{`${weekdayName(day.id)} ${dateName(day.id)}`}</span>
                  <span className="mt-0.5 block text-base font-medium leading-tight">{day.headline}</span>
                </span>
                <ForwardIcon size={22} />
              </button>
            </li>
          ))}
        </ul>
        {missed.length > count
          ? <button type="button" className="btn btn-neutral shrink-0" onClick={() => setCount(count + AT_A_TIME)}>Show older ones</button>
          : null}
      </ScreenBody>
    </Screen>
  )
}
