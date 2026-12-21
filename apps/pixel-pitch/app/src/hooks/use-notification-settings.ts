import { useCallback, useSyncExternalStore } from 'react'

export const NOTIFICATION_TYPES = [
  { type: 'full-time', label: 'Match results' },
  { type: 'kickoff', label: 'Evening kick-off' },
  { type: 'streak', label: 'Login streak' },
  { type: 'big-chances', label: 'Big Chances waiting' },
  { type: 'trays-full', label: 'Arcade ready' },
  { type: 'shelf-full', label: 'Pack shelf full' },
  { type: 'challenge', label: 'Daily challenge ready' },
  { type: 'cup-tie', label: 'Cup tie ready' },
  { type: 'build', label: 'Build finished' },
  { type: 'training', label: 'Training finished' },
  { type: 'gauntlet', label: 'New Gauntlet week' },
  { type: 'comeback', label: 'While you are away' },
  { type: 'super', label: 'Super Computer' },
  { type: 'clash', label: 'Crew Clash' },
] as const

/** The alerts there were when the setting was a list of the ones on: anything newer was not in it, and starts on. */
const BEFORE_OFF_LIST = ['shelf-full', 'full-time', 'trays-full', 'big-chances', 'challenge']

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]['type']

const KEY = 'pp-notifications'
const ALL: readonly NotificationType[] = NOTIFICATION_TYPES.map(entry => entry.type)
const listeners = new Set<() => void>()
let cache: { raw: string | null, value: readonly NotificationType[] } | undefined

function read(): readonly NotificationType[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  }
  catch {
    // Storage is unavailable: every alert stays on.
  }
  if (cache?.raw === raw)
    return cache.value
  let value: readonly NotificationType[] = ALL
  if (raw) {
    try {
      // Saved as the alerts switched off, so a new kind of alert starts on. An older save listed the ones on.
      const saved = JSON.parse(raw) as unknown
      const off = Array.isArray(saved) ? BEFORE_OFF_LIST.filter(type => !saved.includes(type)) : ((saved as { off?: unknown })?.off as string[] | undefined) ?? []
      value = ALL.filter(type => !off.includes(type))
    }
    catch {
      // A broken saved value falls back to everything on.
    }
  }
  cache = { raw, value }
  return value
}

/** Which alerts the player wants (all on until they say otherwise). Kept on this device. */
export function useNotificationSettings(): [readonly NotificationType[], (type: NotificationType, on: boolean) => void] {
  const enabled = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    read,
    () => ALL,
  )
  const set = useCallback((type: NotificationType, on: boolean) => {
    const next = ALL.filter(entry => (entry === type ? on : read().includes(entry)))
    const raw = JSON.stringify({ off: ALL.filter(entry => !next.includes(entry)) })
    try {
      localStorage.setItem(KEY, raw)
    }
    catch {
      // Not saved; the switch still works until the page closes.
    }
    cache = { raw, value: next }
    for (const listener of listeners)
      listener()
  }, [])
  return [enabled, set]
}
