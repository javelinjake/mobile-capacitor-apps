/** What a player's time goes on, for seeing that no one thing takes over. */

export type Activity
  = | 'walking'
    | 'talking'
    | 'measuring'
    | 'printers'
    | 'the bench'
    | 'plates'
    | 'fitting'
    | 'posting and shopping'
    | 'the stall'
    | 'favours'
    | 'big days'
    | 'the beach and the pier'
    | 'taking things apart'
    | 'presents and cards'
    | 'after the light'
    | 'waiting'
    | 'bed'

export type TimeSpent = Partial<Record<Activity, number>>

export const spend = (spent: TimeSpent, on: Activity, seconds: number): TimeSpent => ({ ...spent, [on]: (spent[on] ?? 0) + seconds })

/** The one that took the most, and its share of all of it. Getting about has a target of its own, so it is not counted here. */
export function mostSpentOn(spent: TimeSpent): { on: Activity, share: number } {
  const all = Object.entries(spent) as [Activity, number][]
  const total = all.reduce((sum, [, seconds]) => sum + seconds, 0)
  const [on, seconds] = all.filter(([activity]) => activity !== 'walking').reduce((most, one) => one[1] > most[1] ? one : most)
  return { on, share: seconds / total }
}
