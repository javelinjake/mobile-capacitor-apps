import type { TablesResponse } from '@ld/flea-market-core'
import { getApi } from '@/lib/api/client'
import { isMockBuild } from '@/lib/build'
import { mockStorage } from '@/lib/platform/mock-storage'
import { createLiveTables } from './tables.live'
import { createMockTables } from './tables.mock'

/** One go at a Sunday, as the server wants it: everything that was done, so that it can play the day again and count the money itself. */
export interface Go {
  date: string
  rules: number
  /** See `writeMoves` in the core. */
  moves: string
}

/**
 * The tables for the Sunday fair. Every answer is how all of this player's tables stand. `key` is what makes it safe to
 * send the same thing twice.
 */
export interface TablesApi {
  read: (date: string) => Promise<TablesResponse>
  start: (table: { date: string, name: string, table: string }, key: string) => Promise<TablesResponse>
  join: (seat: { date: string, name: string, code: string }, key: string) => Promise<TablesResponse>
  leave: (seat: { date: string, table: string }, key: string) => Promise<TablesResponse>
  send: (go: Go, key: string) => Promise<TablesResponse>
}

/** A compile-time constant, so a build only carries one of them. */
export const tablesApi: TablesApi = isMockBuild ? createMockTables(mockStorage) : createLiveTables(getApi)
