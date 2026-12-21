import type { PlayerId } from '../../types'

/**
 * Places players by their keys, highest first: the first key decides, the next breaks a tie, and so on. Players level
 * on every key share a place, and the place after a tie is skipped (1, 1, 3).
 */
export function rankBy<T extends { playerId: PlayerId }>(rows: readonly T[], keys: (row: T) => readonly number[]): (T & { rank: number })[] {
  const compare = (a: T, b: T) => {
    const ka = keys(a)
    const kb = keys(b)
    for (let index = 0; index < ka.length; index++) {
      if (ka[index] !== kb[index])
        return kb[index] - ka[index]
    }
    return 0
  }
  const sorted = [...rows].sort(compare)
  return sorted.map(row => ({ ...row, rank: sorted.findIndex(other => compare(other, row) === 0) + 1 }))
}
