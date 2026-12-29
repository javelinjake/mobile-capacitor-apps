import type { FairGo, TablesResponse } from '@ld/flea-market-core'
import { createOperations, operationAnswered } from '@ld/api-client'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { preferenceStorage } from '@/lib/platform/storage'
import { sendGo } from './goes'
import { signInForTables, useMe } from './me'
import { showTables, tablesKey } from './query'
import { tablesApi } from './tables-api'

const EVERY_MINUTE = 60_000

export type Tables
  = { kind: 'here', tables: TablesResponse['tables'] }
  /** At a table or two, but they have not come yet, or cannot. */
    | { kind: 'coming' }
    | { kind: 'no signal' }

/**
 * The tables this player is at, as they stood on a Sunday. Somebody at none never asks the server anything. A Sunday that
 * has been packed up and is not on them yet goes up: they may have only just joined, or the game may have been closed
 * before it was sent. Sent twice, it counts once.
 */
export function useTables(date: string, go: FairGo | null): Tables {
  const me = useMe()
  const { data, failureCount, fetchStatus } = useQuery({
    queryKey: tablesKey(date),
    queryFn: () => tablesApi.read(date),
    enabled: me !== null,
    refetchInterval: EVERY_MINUTE,
  })
  const isMissing = data !== undefined && data.tables.length > 0 && !data.tables.some(({ rows }) => rows.some(({ isMe }) => isMe))
  const packedUp = go?.isPackedUp ? go.moves : null
  useEffect(() => {
    if (isMissing && packedUp)
      void sendGo(date, packedUp)
  }, [isMissing, packedUp, date])

  if (me === null || data)
    return { kind: 'here', tables: data?.tables ?? [] }
  return { kind: failureCount > 0 || fetchStatus === 'paused' ? 'no signal' : 'coming' }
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

/** Starts, joins or leaves a table. */
export const useTableMove = (date: string) => useMutation({ mutationFn: (move: TableMove) => make(date, move) })
