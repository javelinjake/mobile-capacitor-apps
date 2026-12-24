import type { RunRecord } from '../run/play-back'
import type { NightResult } from './tonight'
import { z } from 'zod'
import { isMatId } from '../mats/mats'

/** What the app and the server say to each other about tonight’s tables. */

export const TABLE = {
  /** Enough for a quiz team and everybody they know. */
  mostSeats: 20,
  mostTables: 5,
  longestName: 16,
  longestTableName: 24,
} as const

export interface TableRow extends NightResult { name: string, isMe: boolean }

export interface TableView {
  id: string
  name: string
  /** What a mate types to join. */
  code: string
  /** Everybody who has finished, best first. */
  rows: TableRow[]
  /** Everybody who hasn’t, by name. */
  stillToPlay: { name: string, isMe: boolean }[]
}

export interface TablesResponse {
  date: string
  tables: TableView[]
}

/** Why the server would not do something. The app has words for each. */
export type TableRefusal = 'bad-name' | 'no-such-table' | 'table-full' | 'too-many-tables' | 'other-rules' | 'not-tonight' | 'bad-run'

/** Tidies up a name typed by a person. Null if nothing is left, or it is too long. */
export function tidyName(typed: unknown, longest: number): string | null {
  const name = typeof typed === 'string' ? typed.replace(/\s+/g, ' ').trim() : ''
  return name.length > 0 && name.length <= longest ? name : null
}

/** More darts than anybody could throw in nine matches, and further out than any could land. */
const MOST_DARTS = 600
const FURTHEST = 2000

const place = z.number().min(-FURTHEST).max(FURTHEST)
const recordSchema = z.object({
  darts: z.array(z.object({ x: place, y: place })).max(MOST_DARTS),
  mats: z.array(z.string().refine(isMatId)).max(MOST_DARTS),
})

/** Reads a run sent by a phone. Null if it is not one. */
export function decodeRecord(raw: unknown): RunRecord | null {
  const parsed = recordSchema.safeParse(raw)
  return parsed.success ? parsed.data as RunRecord : null
}
