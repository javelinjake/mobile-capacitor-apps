import type { PlayerId } from '../../types'

/** Something left behind. Items in a family look alike: a left wellie, a right wellie, a flipper. */
export interface LostItem {
  id: string
  name: string
  family: string
  /** How a customer asks for it when there is no picture: "The left one. Green, I think. Muddy." */
  says: string
}

/** An item on a counter, as its holder sees it: without the words a customer would use, which are the clue. */
export type LostCounterItem = Omit<LostItem, 'says'>

export interface LostFamily {
  id: string
  name: string
  items: Omit<LostItem, 'family'>[]
}

export interface LostContent {
  families: LostFamily[]
}

/** A customer at one player's counter, after an item that is on someone else's counter. */
export interface LostCustomer {
  /** Counts up through the game, so a phone can tell one customer from the next. */
  id: number
  itemId: string
  /** Who has the item. Never shown to anyone: finding out is the game. */
  holderId: PlayerId
  arrivedAt: number
}

/** The last wrong item a player sent: it came back, and they lost a moment. */
export interface LostMiss {
  at: number
  itemId: string
  to: PlayerId
}

/** The last customer a player had served, and who found the item. */
export interface LostThanks {
  at: number
  itemId: string
  from: PlayerId
}

/** Where every item sits at the start of a shift, kept so a pause can start the shift again from the same place. */
export interface LostDeal {
  counters: Record<PlayerId, string[]>
  pool: string[]
}

export interface LostState {
  kind: 'lost'
  players: PlayerId[]
  phase: 'intro' | 'shift' | 'break' | 'results'
  shift: number
  shifts: number
  /** Every item dealt this shift, with its words. */
  items: LostItem[]
  deal: LostDeal
  counters: Record<PlayerId, string[]>
  /** Items in the back room, not on any counter. Counters are topped up from here. */
  pool: string[]
  customers: Record<PlayerId, LostCustomer | null>
  customersSoFar: number
  lockedUntil: Record<PlayerId, number>
  misses: Record<PlayerId, LostMiss | null>
  thanks: Record<PlayerId, LostThanks | null>
  /** Customers served at each player's counter, all game. */
  served: Record<PlayerId, number>
  /** Right items each player sent, all game. */
  sent: Record<PlayerId, number>
  /** Both of the above as they stood when this shift began, for a restart. */
  before: { served: Record<PlayerId, number>, sent: Record<PlayerId, number> }
  /** Customers the whole room served, by shift. */
  shiftTotals: number[]
  /** Wrong items sent, by shift. */
  mixUps: number[]
  deadlineAt: number
}

export interface LostRank {
  playerId: PlayerId
  rank: number
  score: number
  sent: number
  served: number
}

/** The customer at this viewer's counter. On a words shift the picture and name are left out. */
export interface LostCustomerView {
  id: number
  item: LostItem | null
  says: string
  arrivedAt: number
}

export interface LostView {
  kind: 'lost'
  phase: LostState['phase']
  players: PlayerId[]
  shift: number
  shifts: number
  /** This shift's customers describe what they lost instead of showing it. */
  byWords: boolean
  deadlineAt: number
  /** This viewer's counter. Null for anyone not playing. */
  counter: LostCounterItem[] | null
  customer: LostCustomerView | null
  lockedUntil: number
  miss: LostMiss | null
  thanks: LostThanks | null
  served: Record<PlayerId, number>
  sent: Record<PlayerId, number>
  shiftTotals: number[]
  mixUps: number[]
  ranking: LostRank[]
}
