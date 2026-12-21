import type { PlayerId } from '../../types'

/** A dish on a menu, and what having it to yourself is worth. */
export interface RoastieDish {
  id: string
  name: string
  points: number
}

export interface RoastieMenu {
  id: string
  title: string
  /** Best first. Every menu in the content lists `roastie.menuSize` dishes; a round serves some of them. */
  dishes: RoastieDish[]
}

export interface RoastieContent {
  menus: RoastieMenu[]
}

/** How a round came out, once the forks have landed. */
export interface RoastieReveal {
  round: number
  /** The final round counts for more. */
  multiplier: number
  /** Who went for what. A player who did not pick is not here. */
  picks: Record<PlayerId, string>
  /** Points each player got this round. */
  gained: Record<PlayerId, number>
}

export interface RoastieState {
  kind: 'roastie'
  players: PlayerId[]
  phase: 'intro' | 'pick' | 'reveal' | 'results'
  round: number
  rounds: number
  /** One menu per round, dealt at the start. */
  menuIds: string[]
  /** The round's menu, cut to the size of the room. */
  menu: RoastieMenu | null
  /** Secret until the reveal. A pick can be changed until the round closes. */
  picks: Record<PlayerId, string>
  deadlineAt: number
  reveal: RoastieReveal | null
  scores: Record<PlayerId, number>
  /** Rounds each player had a dish to themselves, for a tie-break. */
  alone: Record<PlayerId, number>
}

export interface RoastieRank {
  playerId: PlayerId
  rank: number
  score: number
  alone: number
}

export interface RoastieView {
  kind: 'roastie'
  phase: RoastieState['phase']
  players: PlayerId[]
  round: number
  rounds: number
  /** This round's points are multiplied. */
  final: boolean
  multiplier: number
  menu: RoastieMenu | null
  deadlineAt: number
  /** Who has picked. Not what. */
  decided: PlayerId[]
  yourPick: string | null
  /** Shown from the reveal on. */
  reveal: RoastieReveal | null
  scores: Record<PlayerId, number>
  ranking: RoastieRank[]
}
