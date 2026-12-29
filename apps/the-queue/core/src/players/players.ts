import type { UpgradeOnSale } from '../rules/buy'
import type { Queue } from '../rules/queue'
import { worth } from '../rules/rumour'

/** Somebody who plays the whole game the same way. */
export interface Player {
  name: string
  taps: boolean
  /** Whether to spread the rumour now. */
  spreads: (q: Queue) => boolean
  /** Which of the three on sale to save up for. */
  wants: (onSale: UpgradeOnSale[]) => UpgradeOnSale
  /**
   * How long each sitting is, and the hours of the day it starts at. Left out, they play straight through. The spec
   * says how many sittings there are and not when, so these times are ours.
   */
  sittings?: { minutes: number, startAt: number[] }
  /** What the table in the spec says. */
  target: { minutes: number, day: number }
}

const cheapest = (onSale: UpgradeOnSale[]) => onSale[0]!
const halfway = (q: Queue) => worth(q) >= 1.35
const straight = { taps: true, spreads: halfway, wants: cheapest }

const time = (hours: number, minutes: number) => hours * 60 + minutes

/** The 11 players in the table. */
export const PLAYERS: Player[] = [
  { ...straight, name: 'Straight through, spreads rumours halfway', target: { minutes: time(4, 57), day: 1 } },
  { ...straight, name: 'Straight through, waits for the full 1.5', spreads: q => worth(q) >= 1.5, target: { minutes: time(4, 37), day: 1 } },
  { ...straight, name: 'Straight through, spreads at once', spreads: () => true, target: { minutes: time(5, 50), day: 1 } },
  { ...straight, name: 'Straight through, never taps', taps: false, target: { minutes: time(5, 52), day: 1 } },
  { ...straight, name: 'Straight through, never spreads one', spreads: () => false, target: { minutes: time(9, 53), day: 1 } },
  { ...straight, name: 'Ten minutes, four times a day', sittings: { minutes: 10, startAt: [8, 13, 18, 23] }, target: { minutes: time(2, 10), day: 4 } },
  { ...straight, name: 'Five minutes, six times a day', sittings: { minutes: 5, startAt: [8, 10.5, 13, 16, 18.5, 21] }, target: { minutes: time(2, 0), day: 5 } },
  { ...straight, name: 'Half an hour each evening', sittings: { minutes: 30, startAt: [20] }, target: { minutes: time(3, 25), day: 7 } },
  { ...straight, name: 'Straight through, buys people first', wants: onSale => onSale.find(one => one.kind === 'people') ?? onSale[0]!, target: { minutes: time(5, 48), day: 1 } },
  // The spec doesn't say which order. This one always wants the middle of the three.
  { ...straight, name: 'Straight through, buys in any old order', wants: onSale => onSale[Math.min(1, onSale.length - 1)]!, target: { minutes: time(5, 46), day: 1 } },
  { ...straight, name: 'Straight through, always saves for the dearest', wants: onSale => onSale.at(-1)!, target: { minutes: time(9, 0), day: 1 } },
]
