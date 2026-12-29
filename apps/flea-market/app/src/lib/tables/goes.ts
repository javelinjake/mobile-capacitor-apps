import type { Move } from '@ld/flea-market-core'
import type { Outbox } from '@ld/offline'
import type { Go } from './tables-api'
import { RULES, writeMoves } from '@ld/flea-market-core'
import { createOutbox, scopeStorageKey } from '@ld/offline'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { useSyncExternalStore } from 'react'
import { offlineStorage } from '@/lib/platform/storage'
import { getMe, onMe } from './me'
import { PROJECT, queryClient, tablesKey } from './query'
import { sayRefusal } from './refusals'
import { tablesApi } from './tables-api'

/**
 * Sundays on their way to the table. One is written down on the phone before it is sent, so a day packed up with no
 * signal goes up when there is some, even if the game has been closed since.
 */
const GO = 'go'
let outbox: Outbox | null = null
let ownerId: string | null = null
/** Why a go never got there, in words. */
let refused: { date: string, why: string } | null = null
const listeners = new Set<() => void>()

function tell() {
  listeners.forEach(listener => listener())
}

function openOutbox(): Outbox | null {
  const id = getMe()?.id ?? null
  if (id === ownerId)
    return outbox
  outbox?.dispose()
  ownerId = id
  outbox = id
    ? createOutbox({
        storage: offlineStorage,
        storageKey: scopeStorageKey('outbox', PROJECT, id),
        userId: id,
        projectId: PROJECT,
        ownsSession: () => getMe()?.id === id,
        onDrop(item, error) {
          refused = { date: (item.payload as Go).date, why: sayRefusal(error) }
          tell()
        },
      })
    : null
  outbox?.register(GO, async (payload, item) => {
    const go = payload as Go
    await tablesApi.send(go, item.id)
    if (refused?.date === go.date) {
      refused = null
      tell()
    }
    // Asked for again, not taken from the answer: a go sent twice gets the first answer back, which may be old.
    await queryClient.invalidateQueries({ queryKey: tablesKey(go.date) })
  })
  tell()
  return outbox
}
onMe(openOutbox)

/** Puts a Sunday that has been packed up on the table. Nothing happens for somebody at no table. */
export async function sendGo(date: string, moves: readonly Move[]) {
  const out = openOutbox()
  if (!out)
    return
  const go: Go = { date, rules: RULES, moves: writeMoves(moves) }
  await out.ready
  await out.enqueue(GO, go, `${GO}:${date}`)
  void out.flush()
}

/** On opening, coming back, and finding signal again. */
export function flushGoes() {
  void openOutbox()?.flush()
}

export async function forgetGoes() {
  await outbox?.clear()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Anything the player should know about where their takings have got to. Null when there is nothing to say. */
export function useGoNews(date: string): string | null {
  const current = useSyncExternalStore(subscribe, () => outbox)
  const why = useSyncExternalStore(subscribe, () => refused?.date === date ? refused.why : null)
  const { items, isFlushing } = useOutboxSnapshot(current)
  if (why)
    return why
  const isWaiting = items.some(item => (item.payload as Go).date === date && item.attempts > 0)
  return isWaiting && !isFlushing ? 'Your takings go up when you’ve got signal.' : null
}
