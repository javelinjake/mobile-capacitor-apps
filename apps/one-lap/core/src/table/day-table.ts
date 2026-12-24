/** A lap as a table sees it. */
export interface TimedLap {
  userId: string
  steps: number
  /** When it was set, in the server's time. It settles a tie. */
  setAt: string
}

/** Quickest first. Two the same: whoever set it first. */
export function rankLaps<T extends TimedLap>(laps: readonly T[]): T[] {
  return [...laps].sort((a, b) => a.steps - b.steps || Date.parse(a.setAt) - Date.parse(b.setAt) || (a.userId < b.userId ? -1 : 1))
}

/** As many ghosts as can be on the track with you, besides your own. */
export const MOST_GHOSTS = 3

/**
 * Whose ghosts to race. The one you tapped, then whoever is just ahead of you, then whoever is just behind. With no lap
 * of your own yet, the slowest first: there is no fun in watching the quickest disappear.
 */
export function pickGhosts<T extends TimedLap>(laps: readonly T[], me: string, rival?: string | null, most = MOST_GHOSTS): T[] {
  const ranked = rankLaps(laps)
  const mine = ranked.findIndex(lap => lap.userId === me)
  const ahead = (mine === -1 ? ranked : ranked.slice(0, mine)).reverse()
  const behind = mine === -1 ? [] : ranked.slice(mine + 1)
  const order = [...ahead, ...behind]
  const picked = order.filter(lap => lap.userId === rival)
  return [...picked, ...order.filter(lap => lap.userId !== rival)].slice(0, most)
}
