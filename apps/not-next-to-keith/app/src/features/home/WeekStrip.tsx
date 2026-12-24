import type { Save } from '@ld/not-next-to-keith-core'
import { currentStreak, isSolvedAlready, weddingsRunning, weekEnding } from '@ld/not-next-to-keith-core'
import { TickIcon } from '@/components/icons'
import { weekdayName } from '@/lib/clock'

function streakWords(save: Save, today: string): string {
  const streak = currentStreak(save, today)
  if (streak > 0)
    return weddingsRunning(streak)
  return save.bestStreak > 0 ? `Your best is ${weddingsRunning(save.bestStreak)}` : 'Finish today’s to start a run'
}

function dayState(save: Save, day: string, today: string): 'done' | 'today' | 'missed' {
  if (isSolvedAlready(save, day))
    return 'done'
  return day === today ? 'today' : 'missed'
}

const CIRCLES = {
  done: { look: 'bg-candle text-marquee', said: 'done' },
  today: { look: 'border-[3px] border-dashed border-candle', said: 'today, still to do' },
  missed: { look: 'bg-evening', said: 'no wedding done' },
} as const

/** The last seven days, today on the right, and how many weddings running. */
export function WeekStrip({ save, today }: { save: Save, today: string }) {
  return (
    <section aria-label="This week">
      <ol className="flex justify-between">
        {weekEnding(today).map((day) => {
          const state = dayState(save, day, today)
          return (
            <li key={day} className="flex flex-col items-center gap-1">
              <span className={`flex h-[2.375rem] w-[2.375rem] items-center justify-center rounded-full ${CIRCLES[state].look}`}>
                {state === 'done' ? <TickIcon /> : null}
              </span>
              <span className="text-[0.9375rem] font-semibold" aria-hidden="true">{weekdayName(day).slice(0, 3)}</span>
              <span className="sr-only">{`${weekdayName(day)}, ${CIRCLES[state].said}`}</span>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-center text-base font-semibold">{streakWords(save, today)}</p>
    </section>
  )
}
