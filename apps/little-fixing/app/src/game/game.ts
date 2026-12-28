import type { Kept } from './kept'
import type { Session } from './session'
import { village } from '@ld/little-fixing-core'
import { createKeyValueStorage } from '@ld/native'
import { useSyncExternalStore } from 'react'
import { count } from '@/lib/counts'
import { haptics } from '@/lib/feedback'
import { getPrefs, onPrefs } from '@/lib/prefs'
import { sound } from '@/lib/sounds'
import { isCalmNow } from '@/lib/use-calm'
import { changedSettings, countGame } from './counting'
import { feel } from './feeling'
import { hear } from './hearing'
import { createSession } from './session'
import { createGameStore, newGame } from './store'

const storage = createKeyValueStorage('lf')
const store = createGameStore(village, storage)

/** What was found when the app opened. */
export type Found = 'new' | 'carry-on' | 'future' | 'corrupt'

const seed = () => Math.floor(Math.random() * 2 ** 31)

function start(kept: Kept, isOnTitle = true): Session {
  return createSession(kept, {
    village,
    roll: Math.random,
    isOnTitle,
    onFit: (part) => {
      sound.play('click')
      haptics.buzz('success')
      // Two of them play for themselves once they are mended.
      if (part === 'music-box-key')
        sound.play('music-box')
      else if (part === 'fair-organ-keys')
        sound.play('organ')
    },
    pace: () => getPrefs().hasLongerDays ? 0.5 : 1,
    isLed: () => getPrefs().isLed,
    isCalm: isCalmNow,
    hasSteadyHands: () => getPrefs().hasSteadyHands,
    onKeep: now => void store.save(now),
  })
}

/** The one game that is running. It lives outside React and Phaser, so neither can lose it by starting again. */
let current: { session: Session, found: Found } | null = null
let stopListening: (() => void)[] = []
const listeners = new Set<() => void>()

function set(session: Session, found: Found) {
  current?.session.letGo()
  for (const stop of stopListening)
    stop()
  stopListening = [hear(session, sound, isCalmNow), feel(session, haptics), countGame(session, count)]
  current = { session, found }
  for (const listener of listeners)
    listener()
}

let prefs = getPrefs()
onPrefs(() => {
  const now = getPrefs()
  for (const setting of changedSettings(prefs, now))
    count('setting_changed', { setting })
  prefs = now
})

let opening: Promise<void> | null = null
/** Reads your village back, as the app opens. Only ever once, however often it is asked. */
export function openGame(): Promise<void> {
  opening ??= read()
  return opening
}

async function read() {
  const found = await store.load().catch(() => ({ kind: 'empty' as const }))
  if (found.kind === 'loaded')
    return set(start(found.value), 'carry-on')
  if (found.kind === 'corrupt')
    await setAside().catch(() => {})
  set(start(newGame(seed())), found.kind === 'empty' ? 'new' : found.kind)
}

/** A village that cannot be read is kept as it is, out of the way, in case a later version can. */
async function setAside() {
  const slots = await Promise.all(['village.a', 'village.b'].map(key => storage.get(key)))
  await storage.set('village.unread', JSON.stringify(slots))
  await store.reset()
}

/** The first morning again. The village you had is gone, so ask first. */
export async function startAgain() {
  await store.reset().catch(() => {})
  const fresh = newGame(seed())
  // You have just said so on the title page, so it does not come up again.
  set(start(fresh, false), 'new')
  void store.save(fresh)
}

/** Another village in place of this one, and kept from now on. This one is gone, so the Playtest page puts it to one side first. False when it could not be written down. */
export async function openVillage(kept: Kept): Promise<boolean> {
  set(start(kept, false), 'carry-on')
  return (await store.save(kept)).ok
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The game, once it has been read back. */
export const useGame = () => useSyncExternalStore(subscribe, () => current)
export const getGame = () => current

export const useShown = (session: Session) => useSyncExternalStore(session.subscribe, session.getShown)
