import type { Relative } from '../family/family'
import type { FounderId } from '../family/founders'
import type { LookId } from '../jars/jars'
import type { JarRecord } from '../save/record'

// What the app and the server say to each other. Both are checked against these, and nothing else is in an answer.

/** This player's own starter, whole. */
export interface KeptStarter {
  id: string
  name: string
  /** Enough people have reported his name that nobody else sees it. He needs another. */
  isNameHidden: boolean
  parent: string | null
  generation: number
  founder: FounderId
  born: number
  record: JarRecord
}

export interface MineResponse { mine: KeptStarter | null }

/** A piece of a starter, as whoever has the link sees it before they take him home. Also how an orphan is offered. */
export interface Piece {
  /** What to send back to say which one is wanted: a gift's code, or a founder's id when he is from the game itself. */
  ref: string
  isOpened: boolean
  /** The starter it was split from. His name is null when whoever kept him has gone, or when he is one the game made up. */
  from: { id: string, name: string | null, look: LookId }
  founder: FounderId
  /** What the new one will be: one more than the one it came from. */
  generation: number
  living: number
}

/** A piece this player has given away. */
export interface Gift {
  code: string
  sentAt: number
  /** When it goes on the orphans' shelf, or went. */
  shelfAt: number
}

export interface SplitResponse { gift: Gift }

export interface FamilyResponse {
  mine: string
  /** Enough people have reported his name that nobody else sees it. */
  isNameHidden: boolean
  /** Everybody living in it, even the ones that aren't in `relatives`. */
  living: number
  /** Up to 500, the nearest first. Every one of them has its parent in here too, all the way up. */
  relatives: Relative[]
  /** Pieces of this player's own that nobody has opened yet. */
  waiting: Gift[]
}

/** What the server says no with. The app turns each into a sentence. */
export type Refusal
  = | 'bad-name'
    | 'bad-jar'
    | 'no-such-piece'
    | 'already-opened'
    | 'one-each'
    | 'too-soon'
    | 'nobody-home'
    | 'not-family'
