import type { Save } from '@ld/half-time-core'
import { weekOf } from '@ld/half-time-core'
import { dateName, weekdayName } from '@/lib/clock'

/** Lights won each day this week, Monday first. */
export function ThisWeek({ save, today }: { save: Save, today: string }) {
  return (
    <section className="rounded-[1.375rem] bg-white px-4 py-3.5">
      <h2 className="mb-2.5 text-lg font-bold leading-tight">This week</h2>
      <ul className="flex justify-between">
        {weekOf(today).map((date) => {
          const won = save.dailies[date]?.won
          return (
            <li key={date} className="flex flex-col items-center gap-[0.3125rem] text-[0.9375rem] font-semibold leading-tight">
              <span role="img" aria-label={`${dateName(date)}: ${won === undefined ? 'not played' : `${won} of 3 lights`}`} className={`flex h-10 w-10 items-center justify-center rounded-[0.8125rem] text-lg font-extrabold ${won === undefined ? 'border-3 border-dashed border-unplayed' : 'bg-filament'}`}>{won}</span>
              {weekdayName(date)}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
