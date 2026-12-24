import type { Outbox } from '@ld/offline'
import type { Game } from '@ld/treble-top-core'
import type { Score } from './tables-api'
import { createOutbox, scopeStorageKey } from '@ld/offline'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { recordOf, RULES } from '@ld/treble-top-core'
import { useSyncExternalStore } from 'react'
import { offlineStorage } from '@/lib/platform/storage'
import { getMe, onMe } from './me'
import { PROJECT, queryClient, tablesKey } from './query'
import { sayRefusal } from './refusals'
import { tablesApi } from './tables-api'

/**
 * Tonight’s scores on their way to the table. One is written down on the phone before it is sent, so a run finished with
 * no signal goes up when there is some, even if the game has been closed since.
 */
const SCORE = 'score'
let outbox: Outbox | null = null
let ownerId: string | null = null
/** Why a score never got there, by date, in words. */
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
          refused = { date: (item.payload as Score).date, why: sayRefusal(error) }
          tell()
        },
      })
    : null
  outbox?.register(SCORE, async (payload, item) => {
    const score = payload as Score
    await tablesApi.putUp(score, item.id)
    // Asked for again, not taken from the answer: a score sent twice gets the first answer back, which may be old.
    await queryClient.invalidateQueries({ queryKey: tablesKey(score.date) })
  })
  tell()
  return outbox
}
onMe(openOutbox)

/** Puts a finished night on the table. Nothing happens for somebody at no table. */
export async function sendScore(date: string, game: Game) {
  const out = openOutbox()
  if (!out)
    return
  const score: Score = { date, rules: RULES, run: recordOf(game) }
  await out.ready
  await out.enqueue(SCORE, score, `${SCORE}:${date}`)
  void out.flush()
}

/** On opening, coming back, and finding signal again. */
export function flushScores() {
  void openOutbox()?.flush()
}

export async function forgetScores() {
  await outbox?.clear()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Anything the player should know about where their score has got to. Null when there is nothing to say. */
export function useScoreNews(date: string): string | null {
  const current = useSyncExternalStore(subscribe, () => outbox)
  const why = useSyncExternalStore(subscribe, () => refused?.date === date ? refused.why : null)
  const { items, isFlushing } = useOutboxSnapshot(current)
  if (why)
    return why
  const isWaiting = items.some(item => (item.payload as Score).date === date && item.attempts > 0)
  return isWaiting && !isFlushing ? 'Your score goes up when you’ve got signal.' : null
}
