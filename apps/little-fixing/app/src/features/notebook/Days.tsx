import type { RoomId, Save } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import { DAYS_IN_A_MONTH, daysOnThePage, monthOf, weekday, yearSoFar } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { iconUrl } from '@/world/art/icons'
import { dayLabel, dayWords, monthLabel, picturesOn } from './day-words'

/** An icon is 14 pixels across, so every pixel comes out the same size. */
const PICTURE = 28

/** How many days each arrow goes: along the row, or to the same day of the other month. */
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -DAYS_IN_A_MONTH, ArrowDown: DAYS_IN_A_MONTH }

/**
 * The calendar: the year along the top, this month and the next in a row of seven each, and in words what is on the day you
 * are looking at. It opens on today. A tap gets to any day, and so do the arrows, on the handheld and on a keyboard.
 */
export function Days({ save, here }: { save: Save, here: RoomId }) {
  const [day, choose] = useState(save.day)
  const rows = useRef<HTMLFieldSetElement>(null)
  const words = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const hasChosen = useRef(false)
  const days = daysOnThePage(save)
  const { title, lines } = dayWords(save, day, here)

  // It opens with the calendar under the tabs, because the little screen has no room for the title of the page as well.
  // After that, all that is said about a day comes into sight, and never at the cost of the day itself.
  useEffect(() => {
    if (!hasChosen.current) {
      page.current?.scrollIntoView?.({ block: 'start' })
      return
    }
    words.current?.scrollIntoView?.({ block: 'nearest' })
    rows.current?.querySelector(`[value="${day}"]`)?.parentElement?.scrollIntoView?.({ block: 'nearest' })
  }, [day])

  function show(next: number) {
    hasChosen.current = true
    choose(next)
  }

  function onKeyDown(event: KeyboardEvent) {
    const next = day + (STEPS[event.key] ?? Number.NaN)
    if (Number.isNaN(next))
      return
    event.preventDefault()
    if (!days.includes(next))
      return
    show(next)
    rows.current?.querySelector<HTMLInputElement>(`[value="${next}"]`)?.focus({ preventScroll: true })
  }

  return (
    <div ref={page} className="lf-calendar">
      <Year save={save} />
      <fieldset ref={rows} data-arrows onKeyDown={onKeyDown}>
        <legend className="sr-only">Days</legend>
        {[days.slice(0, DAYS_IN_A_MONTH), days.slice(DAYS_IN_A_MONTH)].map(month => (
          <div key={month[0]} className="lf-month">
            <p aria-hidden="true">{monthOf(month[0]!)}</p>
            <div className="lf-week">
              {month.map(one => <Day key={one} save={save} day={one} isChosen={one === day} onChoose={show} />)}
            </div>
          </div>
        ))}
      </fieldset>
      <div ref={words} className="lf-day-words" aria-live="polite">
        <h2 className="text-lg text-primary">{title}</h2>
        {lines.map(line => <p key={line}>{line}</p>)}
      </div>
    </div>
  )
}

/** One day: its name, and a picture of the first thing on it. A plus when there is more. */
function Day({ save, day, isChosen, onChoose }: { save: Save, day: number, isChosen: boolean, onChoose: (day: number) => void }) {
  const [first, ...more] = picturesOn(save, day)
  return (
    <label className="lf-day" data-today={day === save.day || undefined} data-over={day < save.day || undefined}>
      <input
        type="radio"
        name="day"
        value={day}
        className="sr-only"
        aria-label={dayLabel(save, day)}
        checked={isChosen}
        onChange={() => {
          haptics.tick()
          onChoose(day)
        }}
      />
      <span className="lf-day-tile" aria-hidden="true">
        {weekday(day)}
        <span className="lf-day-picture">
          {first ? <img src={iconUrl(first)} alt="" width={PICTURE} height={PICTURE} draggable={false} /> : null}
          {more.length > 0 ? <span className="lf-day-more">+</span> : null}
        </span>
      </span>
    </label>
  )
}

/** The twelve months. One you went to the big day of keeps a picture of it, until the year comes round again. */
function Year({ save }: { save: Save }) {
  return (
    <ol className="lf-year" aria-label="The year">
      {yearSoFar(save).map((so) => {
        const [big] = so.youWentTo
        return (
          <li key={so.month} aria-current={so.isNow ? 'date' : undefined} data-over={so.isOver || undefined}>
            <span className="sr-only">{monthLabel(so)}</span>
            <span aria-hidden="true">
              {so.month[0]}
              <span className="lf-year-rest">{so.month.slice(1, 3)}</span>
            </span>
            {big ? <img src={iconUrl(big.id)} alt="" draggable={false} /> : null}
          </li>
        )
      })}
    </ol>
  )
}
