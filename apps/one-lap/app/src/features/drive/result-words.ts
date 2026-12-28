import type { Standings } from '@/lib/race/standings'
import { gapWords, placeWords } from '@ld/one-lap-core'
import { listNames } from '@/lib/words'

export interface Result {
  steps: number
  /** Your best before this lap, or null for your first. */
  before: number | null
  /** The table before it and after it. */
  was: Standings
  is: Standings
}

/** What changed, which is the only thing anyone wants to know. */
export function resultWords({ steps, before, was, is }: Result): { title: string, body: string, isBest: boolean } {
  const isBest = before === null || steps < before
  const mine = is.rows.findIndex(row => row.isMe)
  const others = is.rows.length - 1
  const ahead = mine > 0 ? is.rows[mine - 1]! : null
  if (!isBest)
    return { title: 'Not this time', body: steps === before ? 'The same as your best, to the thousandth.' : `${gapWords(steps - before)} off your best.`, isBest }

  const place = others < 1
    ? ''
    : ahead ? `You’re ${placeWords(mine + 1)} of ${is.rows.length}. ${ahead.name} is ${gapWords(steps - ahead.lap.steps)} ahead.` : 'Top of the table.'
  if (before === null)
    return { title: 'First lap in', body: place || 'That’s the one to beat. Go again.', isBest }

  const wasAhead = new Set(was.rows.slice(0, Math.max(0, was.rows.findIndex(row => row.isMe))).map(row => row.id))
  const passed = is.rows.slice(mine + 1).filter(row => wasAhead.has(row.id)).map(row => row.name)
  const quicker = `${gapWords(before - steps)} quicker.`
  return { title: 'New best', body: [quicker, passed.length > 0 ? `You’ve gone past ${listNames(passed, 3)}.` : place].filter(Boolean).join(' '), isBest }
}
