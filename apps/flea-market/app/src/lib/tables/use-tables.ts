import type { FairGo, TablesResponse } from '@ld/flea-market-core'
import { createOperations, operationAnswered } from '@ld/api-client'
import { useMutation, useQuery } from '@tanstack/react-query'
import { preferenceStorage } from '@/lib/platform/storage'
import { sendGo } from './goes'
import { signInForTables, useMe } from './me'
import { showTables, tablesKey } from './query'
import { tablesApi } from './tables-api'

const EVERY_MINUTE = 60_000

/** The tables this player is at, as they stood on a Sunday. Somebody at none never asks the server anything. */
export function useTables(date: string) {
  const me = useMe()
  return useQuery({
    queryKey: tablesKey(date),
    queryFn: () => tablesApi.read(date),
    enabled: me !== null,
    refetchInterval: EVERY_MINUTE,
  })
}

/**
 * So that an answer lost on the way back does not start the same table twice: the same words again are sent with the same
 * key, until the server has answered them.
 */
const operations = createOperations({ now: () => Date.now(), storage: preferenceStorage, name: 'table-operations' })

async function once<Body extends Record<string, unknown>>(action: string, body: Body, send: (body: Body, key: string) => Promise<TablesResponse>): Promise<TablesResponse> {
  const me = await signInForTables()
  const operation = await operations.begin({ account: me.id, action, body })
  try {
    const tables = await send(body, operation.key)
    await operations.settle(operation)
    showTables(tables)
    return tables
  }
  catch (error) {
    if (operationAnswered(error))
      await operations.settle(operation)
    throw error
  }
}

export type TableMove
  = { kind: 'start', name: string, table: string }
    | { kind: 'join', name: string, code: string }
    | { kind: 'leave', table: string }

function make(date: string, move: TableMove): Promise<TablesResponse> {
  if (move.kind === 'start')
    return once('start', { date, name: move.name, table: move.table }, tablesApi.start)
  if (move.kind === 'join')
    return once('join', { date, name: move.name, code: move.code }, tablesApi.join)
  return once('leave', { date, table: move.table }, tablesApi.leave)
}

/** Starts, joins or leaves a table. A Sunday that is already packed up goes up on the first table joined. */
export function useTableMove(date: string, go: FairGo | null) {
  return useMutation({
    mutationFn: (move: TableMove) => make(date, move),
    onSuccess: ({ tables }) => {
      const isUp = tables.some(table => table.rows.some(row => row.isMe))
      if (tables.length > 0 && !isUp && go?.isPackedUp)
        void sendGo(date, go.moves)
    },
  })
}
