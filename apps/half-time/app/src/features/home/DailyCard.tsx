import type { Save } from '@ld/half-time-core'
import { dailyFor, timeAt, TOWNS } from '@ld/half-time-core'
import { useNavigate } from 'react-router'
import { ForwardIcon } from '@/components/icons'
import { DayPicture } from '@/components/pictures/DayPicture'
import { dateName } from '@/lib/clock'
import { dayPlace, playPlace, TODAY } from '@/lib/places'

/** Where the day's one go has got to, and where pressing the card goes. */
function dailyNow(save: Save, today: string): { line: string, to: string } {
  const day = dailyFor(today)
  const result = save.dailies[today]
  if (result)
    return { line: `${result.townsLit} of ${TOWNS.length} towns lit, ${result.won} of 3 lights`, to: TODAY }
  if (save.underWay?.date === today)
    return { line: `Left at ${timeAt(day.clock, save.underWay.evening.grid.second)}. Carry on.`, to: playPlace(today) }
  return { line: `${day.headline}. One go.`, to: dayPlace(today) }
}

export function DailyCard({ save, today }: { save: Save, today: string }) {
  const navigate = useNavigate()
  const { line, to } = dailyNow(save, today)
  const older = save.underWay && save.underWay.date !== today ? save.underWay.date : undefined
  return (
    <div className="flex flex-col gap-2.5">
      <button type="button" data-press className="flex min-h-[6.5rem] w-full items-center gap-3.5 rounded-[1.375rem] bg-night px-[1.125rem] py-3 text-left text-white short:min-h-20" onClick={() => void navigate(to)}>
        <DayPicture picture={dailyFor(today).picture} className="h-[3.625rem] w-[3.625rem]" />
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-extrabold leading-tight">Today’s grid</span>
          <span className="mt-[3px] block text-base font-medium leading-tight">{line}</span>
        </span>
        <ForwardIcon size={24} />
      </button>
      {older
        ? <button type="button" className="btn btn-neutral w-full justify-between px-[1.125rem]" onClick={() => void navigate(playPlace(older))}>{`Finish the grid from ${dateName(older)}`}</button>
        : null}
    </div>
  )
}
