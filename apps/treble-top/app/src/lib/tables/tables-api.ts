import type { RunRecord, TablesResponse } from '@ld/treble-top-core'
import { getApi } from '@/lib/api/client'
import { isMockBuild } from '@/lib/build'
import { mockStorage } from '@/lib/platform/mock-storage'
import { createLiveTables } from './tables.live'
import { createMockTables } from './tables.mock'

/** Tonight’s score, as the server wants it: every dart, so that it can play the run again and add it up itself. */
export interface Score {
  date: string
  rules: number
  run: RunRecord
}

/**
 * The tables for tonight’s run. Every answer is how all of this player’s tables stand. `key` is what makes it safe to
 * send the same thing twice.
 */
export interface TablesApi {
  read: (date: string) => Promise<TablesResponse>
  start: (table: { date: string, name: string, table: string }, key: string) => Promise<TablesResponse>
  join: (seat: { date: string, name: string, code: string }, key: string) => Promise<TablesResponse>
  leave: (seat: { date: string, table: string }, key: string) => Promise<TablesResponse>
  putUp: (score: Score, key: string) => Promise<TablesResponse>
}

/** A compile-time constant, so a build only carries one of them. */
export const tablesApi: TablesApi = isMockBuild ? createMockTables(mockStorage) : createLiveTables(getApi)
