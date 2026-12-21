import type { PlayerId } from '../../types'

/**
 * Voting for awards over a gallery of drawings: one award at a time, one vote each, never for your own, and a vote
 * can be changed until you tap Done.
 */

/** The drawings with the most votes. A tie shares the award; no votes at all means nobody wins it. */
export function winnersOf(votes: Record<PlayerId, string>, ids: readonly string[]): string[] {
  const tally = new Map<string, number>()
  for (const id of Object.values(votes))
    tally.set(id, (tally.get(id) ?? 0) + 1)
  const most = Math.max(0, ...tally.values())
  return most === 0 ? [] : ids.filter(id => tally.get(id) === most)
}

/** Votes received by each drawing, over every award. */
export function votesFor(votes: readonly Record<PlayerId, string>[]): Map<string, number> {
  const tally = new Map<string, number>()
  for (const award of votes) {
    for (const id of Object.values(award))
      tally.set(id, (tally.get(id) ?? 0) + 1)
  }
  return tally
}
