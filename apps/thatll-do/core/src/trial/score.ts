/** Added to the time for every sheep left out. */
export const SECONDS_PER_STRAY = 10

export const TRIAL_GOES = 3
export const TRIAL_SHEEP = 60

/** One finished go at a weekly trial. */
export interface TrialGo {
  /** 1, 2 or 3. */
  go: number
  seconds: number
  lost: number
}

/** What a go is judged on. Lower is better. */
export function trialScore({ seconds, lost }: Pick<TrialGo, 'seconds' | 'lost'>): number {
  return seconds + lost * SECONDS_PER_STRAY
}

export function bestGo<Go extends Pick<TrialGo, 'seconds' | 'lost'>>(goes: readonly Go[]): Go | undefined {
  return goes.reduce<Go | undefined>((best, go) => !best || trialScore(go) < trialScore(best) ? go : best, undefined)
}

export interface TrialRow {
  id: string
  name: string
  /** Their best go. Not there yet for somebody who has not had one. */
  best?: Pick<TrialGo, 'seconds' | 'lost'>
}

export interface PlacedRow extends TrialRow {
  /** The same score shares a place. Nobody has one until they have had a go. */
  place?: number
}

/** The table, best first, and those still to have a go at the bottom by name. */
export function placeRows(rows: readonly TrialRow[]): PlacedRow[] {
  const been = rows.filter(row => row.best).sort((a, b) => trialScore(a.best!) - trialScore(b.best!) || compareText(a.name, b.name) || compareText(a.id, b.id))
  const toGo = rows.filter(row => !row.best).sort((a, b) => compareText(a.name, b.name) || compareText(a.id, b.id))
  return [
    ...been.map(row => ({ ...row, place: 1 + been.filter(other => trialScore(other.best!) < trialScore(row.best!)).length })),
    ...toGo,
  ]
}

/** Winning takes somebody to beat: at least two people have to have had a go. */
export function winnersOf(rows: readonly TrialRow[]): string[] {
  const placed = placeRows(rows)
  if (placed.filter(row => row.best).length < 2)
    return []
  return placed.filter(row => row.place === 1).map(row => row.id)
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}
