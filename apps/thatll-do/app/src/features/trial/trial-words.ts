import type { PlacedRow, TrialGo } from '@ld/thatll-do-core'
import { SECONDS_PER_STRAY, TRIAL_GOES, trialScore } from '@ld/thatll-do-core'
import { clockWords, startWithWords } from '@/lib/words'

const COUNTED = ['one', 'two', 'three']

/** "Go two of three". */
export const nextGoWords = (begun: number) => `Go ${COUNTED[begun]} of ${COUNTED[TRIAL_GOES - 1]}`

/** "none lost", and "2 lost, 10 seconds each". */
export function lostWords(lost: number): string {
  if (lost === 0)
    return 'none lost'
  return lost === 1 ? `1 lost, ${SECONDS_PER_STRAY} seconds` : `${lost} lost, ${SECONDS_PER_STRAY} seconds each`
}

type Score = Pick<TrialGo, 'seconds' | 'lost'>

/** Every row's time. Two that would read the same are given a tenth, so the order makes sense. */
export function timeWords(rows: readonly PlacedRow[], row: PlacedRow): string {
  if (!row.best)
    return ''
  const mine = clockWords(row.best.seconds)
  const looksTheSame = rows.some(other => other.id !== row.id && other.best && other.best.lost === row.best!.lost && clockWords(other.best.seconds) === mine)
  return clockWords(row.best.seconds, looksTheSame)
}

/** What a finished go came to. */
export function goWords(go: Score): string {
  if (go.lost === 0)
    return `Sixty sheep in ${clockWords(go.seconds)}, none lost.`
  const lost = go.lost === 1 ? `One lost, which adds ${SECONDS_PER_STRAY} seconds` : `${startWithWords(go.lost)} lost, ${SECONDS_PER_STRAY} seconds each`
  return `${clockWords(go.seconds)} on the clock. ${lost}, so that’s ${clockWords(trialScore(go))}.`
}

export function bestWords(go: TrialGo, best: TrialGo, goes: number): string {
  if (go.go !== best.go)
    return `Your best is still ${clockWords(trialScore(best))}.`
  return goes === 1 ? '' : 'That’s your best this week.'
}
