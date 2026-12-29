import type { FairResult } from './fair'

/** What the app and the server say to each other about the Sunday tables. */

export const TABLE = {
  /** Enough for a street and everybody they know. */
  mostSeats: 20,
  mostTables: 5,
  longestName: 16,
  longestTableName: 24,
} as const

export interface TableRow extends FairResult {
  name: string
  isMe: boolean
  /** What they did, for “See how they did it”: see moves.ts. Null until you have had your own go. */
  moves: string | null
}

export interface TableView {
  id: string
  name: string
  /** What a mate types to join. */
  code: string
  /** Everybody who has packed up, best first. */
  rows: TableRow[]
  /** Everybody who hasn’t, by name. */
  stillToPlay: { name: string, isMe: boolean }[]
}

export interface TablesResponse {
  date: string
  tables: TableView[]
}

/** Why the server would not do something. The app has words for each. */
export type TableRefusal = 'bad-name' | 'no-such-table' | 'table-full' | 'too-many-tables' | 'other-rules' | 'not-sunday' | 'bad-fair'

/** Tidies up a name typed by a person. Null if nothing is left, or it is too long. */
export function tidyName(typed: unknown, longest: number): string | null {
  const name = typeof typed === 'string' ? typed.replace(/\s+/g, ' ').trim() : ''
  return name.length > 0 && name.length <= longest ? name : null
}
