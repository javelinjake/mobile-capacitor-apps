import type { Save } from '@ld/not-next-to-keith-core'
import type { ReactNode } from 'react'
import { isOpen, isSolvedAlready } from '@ld/not-next-to-keith-core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BackIcon, NextIcon } from '@/components/icons'
import { dateName, monthName } from '@/lib/clock'
import { noAdsPlace, solvedPlace, weddingPlace } from '@/lib/places'
import { shopMode } from '@/lib/services/shop'
import { FIRST_DAILY } from '@/lib/weddings'
import { monthOf, monthPage, nextMonth } from './months'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

type DayState = 'done' | 'today' | 'missed' | 'none'

function stateOf(save: Save, day: string, today: string): DayState {
  if (isSolvedAlready(save, day))
    return 'done'
  if (day === today)
    return 'today'
  return day < today && day >= FIRST_DAILY ? 'missed' : 'none'
}

const LOOKS: Record<DayState, { look: string, said: string }> = {
  done: { look: 'bg-neutral text-neutral-content', said: 'done' },
  today: { look: 'bg-primary text-primary-content', said: 'today' },
  missed: { look: 'bg-base-300 text-ink', said: 'missed' },
  none: { look: 'text-ink/80', said: 'no wedding' },
}

/** One day. A square is only a button when pressing it does something. */
function Day({ save, day, today }: { save: Save, day: string, today: string }) {
  const navigate = useNavigate()
  const state = stateOf(save, day, today)
  const { look, said } = LOOKS[state]
  const box = `flex h-10 w-full items-center justify-center rounded-xl text-[1.0625rem] font-bold ${look}`
  const canPlay = isOpen(save, day, today)
  const canBuy = state === 'missed' && !canPlay && shopMode() !== 'none'
  const date = Number(day.slice(8))

  if (state === 'none' || (!canPlay && !canBuy))
    return <span className={box}>{date}</span>

  function open() {
    if (state === 'done')
      return navigate(solvedPlace(day))
    return navigate(canPlay ? weddingPlace(day) : noAdsPlace('missed-day'))
  }

  return <button type="button" className={box} aria-label={`${dateName(day)}, ${said}`} onClick={() => void open()}>{date}</button>
}

function MonthButton({ label, onClick, disabled, children }: { label: string, onClick: () => void, disabled: boolean, children: ReactNode }) {
  return (
    <button type="button" className={`btn btn-ghost btn-square h-11 min-h-11 w-11 p-0 ${disabled ? 'invisible' : ''}`} aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}

/** Every daily so far, a month at a time. */
export function Calendar({ save, today }: { save: Save, today: string }) {
  const [month, setMonth] = useState(() => monthOf(today))
  const { blanks, days } = monthPage(month)

  return (
    <section className="rounded-box bg-base-100 px-3.5 pb-4 pt-1.5 text-base-content" aria-label="Daily weddings">
      <div className="flex items-center justify-between">
        <MonthButton label="The month before" disabled={month <= monthOf(FIRST_DAILY)} onClick={() => setMonth(nextMonth(month, -1))}><BackIcon /></MonthButton>
        <h2 className="text-[1.1875rem] font-extrabold" aria-live="polite">{monthName(month)}</h2>
        <MonthButton label="The month after" disabled={month >= monthOf(today)} onClick={() => setMonth(nextMonth(month, 1))}><NextIcon /></MonthButton>
      </div>
      <ul className="grid grid-cols-7 gap-1.5" aria-hidden="true">
        {WEEKDAYS.map(name => <li key={name} className="text-center text-[0.9375rem] font-semibold text-ink">{name}</li>)}
      </ul>
      <ol className="mt-1.5 grid grid-cols-7 gap-1.5">
        {days.map((day, index) => (
          <li key={day} style={index === 0 ? { gridColumnStart: blanks + 1 } : undefined}>
            <Day save={save} day={day} today={today} />
          </li>
        ))}
      </ol>
    </section>
  )
}
