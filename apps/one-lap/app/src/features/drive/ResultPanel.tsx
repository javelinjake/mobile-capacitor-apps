import type { ReactNode } from 'react'
import type { StarNews } from './star-news'
import type { Row } from '@/lib/race/standings'
import { lapWords } from '@ld/one-lap-core'
import { useEffect, useState } from 'react'
import { LapRows } from '@/components/LapRows'
import { Stars } from '@/components/Stars'
import { shortTable } from '@/lib/race/standings'

export interface ResultAction { label: string, onPress: () => void }

/** A thumb still steering as the lap ends must not press whatever turns up underneath it. */
const DEAF_FOR_MS = 300

/** What the lap was worth, and one tap for what comes next. */
export function ResultPanel({ title, body, steps, stars, rows, note, main, others, children }: {
  title: string
  body: string
  steps: number
  stars: StarNews
  rows: readonly Row[]
  /** What is happening to the lap, when that is not the usual. */
  note: string | null
  main: ResultAction
  others: readonly ResultAction[]
  /** Anything to go under the table. */
  children?: ReactNode
}) {
  const [isDeaf, setDeaf] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setDeaf(false), DEAF_FOR_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <section
      aria-labelledby="result-title"
      className={`flex min-h-0 shrink flex-col overflow-y-auto bg-you px-4.5 pt-6 text-tarmac short:pt-3 ${isDeaf ? 'pointer-events-none' : ''}`}
      style={{ paddingBottom: 'calc(1.625rem + var(--safe-bottom))' }}
    >
      <div id="result-words" role="status">
        <div className="flex items-center justify-between gap-3">
          <h1 id="result-title" className="font-race text-[2.75rem] font-extrabold leading-none short:text-4xl">{title}</h1>
          <Stars held={stars.held} fresh={stars.fresh} size="size-9 short:size-7" />
        </div>
        <p className="mt-2.5 font-race text-[7rem] font-extrabold leading-[0.82] short:mt-1 short:text-[5rem]" data-testid="result-time">{lapWords(steps)}</p>
        <p className="mt-3.5 min-h-7 text-xl font-bold leading-snug short:mt-2 short:text-lg">{body}</p>
        <p className="text-lg font-bold leading-snug empty:hidden short:text-base">{stars.words}</p>
      </div>
      {note ? <p className="mt-1 text-base font-semibold leading-snug">{note}</p> : null}
      {rows.length > 1 ? <div className="mt-4 rounded-box bg-paper p-2 short:mt-2 tiny:hidden"><LapRows rows={shortTable(rows)} isTight /></div> : null}
      {children}
      <button type="button" className="btn btn-neutral btn-go mt-5 min-h-17.5 short:mt-3 short:min-h-15" aria-describedby="result-words" onClick={main.onPress}>{main.label}</button>
      <div className="mt-3.5 flex gap-2.5 short:mt-2">
        {others.map(({ label, onPress }) => <button key={label} type="button" className="btn btn-side text-base tracking-tight" onClick={onPress}>{label}</button>)}
      </div>
    </section>
  )
}
