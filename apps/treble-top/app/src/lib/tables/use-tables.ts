import type { Game, TablesResponse } from '@ld/treble-top-core'
import { createOperations, operationAnswered } from '@ld/api-client'
import { isOver } from '@ld/treble-top-core'
import { useMutation, useQuery } from '@tanstack/react-query'
import { preferenceStorage } from '@/lib/platform/storage'
import { signInForTables, useMe } from './me'
import { showTables, tablesKey } from './query'
import { sendScore } from './scores'
import { tablesApi } from './tables-api'

const EVERY_MINUTE = 60_000

/** The tables this player is at, as they stand on a date. Somebody at none never asks the server anything. */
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

export type Move
  = { kind: 'start', name: string, table: string }
    | { kind: 'join', name: string, code: string }
    | { kind: 'leave', table: string }

function make(date: string, move: Move): Promise<TablesResponse> {
  if (move.kind === 'start')
    return once('start', { date, name: move.name, table: move.table }, tablesApi.start)
  if (move.kind === 'join')
    return once('join', { date, name: move.name, code: move.code }, tablesApi.join)
  return once('leave', { date, table: move.table }, tablesApi.leave)
}

/** Starts, joins or leaves a table. A run already finished tonight goes up on the first table joined. */
export function useMove(date: string, tonight: Game | null) {
  return useMutation({
    mutationFn: (move: Move) => make(date, move),
    onSuccess: ({ tables }) => {
      const isUp = tables.some(table => table.rows.some(row => row.isMe))
      if (tables.length > 0 && !isUp && tonight && isOver(tonight))
        void sendScore(date, tonight)
    },
  })
}
