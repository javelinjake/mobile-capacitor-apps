import type { MatchCompetition, ReportSummary } from '@ld/pixel-pitch-core'

/** What each competition is called on a history row. */
export const COMPETITION_NAME: Record<MatchCompetition, string> = {
  'league': 'League',
  'cup': 'Cup',
  'all-comers': 'All-Comers Cup',
  'gauntlet': 'Gauntlet',
  'friendly': 'Friendly',
  'debut': 'First match',
}

export const RESULT_STYLE = {
  win: 'bg-success text-success-content',
  draw: 'bg-warning text-warning-content',
  loss: 'bg-error text-error-content',
} as const

export const RESULT_WORD = { win: 'won', draw: 'drawn', loss: 'lost' } as const

/** "2–1", with a shoot-out's score after a draw: "1–1 (4–3 pens)". */
export function scoreLine(row: Pick<ReportSummary, 'score' | 'shootout'>): string {
  const [ours, theirs] = row.score
  return row.shootout ? `${ours}–${theirs} (${row.shootout[0]}–${row.shootout[1]} pens)` : `${ours}–${theirs}`
}

/** The day a match kicked off, from its saved server time: "12 Dec". */
export function playedDay(at: number): string {
  return new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
