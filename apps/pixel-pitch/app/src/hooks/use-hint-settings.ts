import { useSyncExternalStore } from 'react'

// Hints, kept on this device: whether they are on, the ones done by a tap (a look, which the club does not record) or
// skipped, and the screens whose first-visit pop-up has been seen. A reinstall shows them again, which costs nothing.

const KEY = 'pp-hints'
const listeners = new Set<() => void>()

interface Saved {
  off: boolean
  tapped: string[]
  /** Screens whose pop-up has been seen. */
  intros: string[]
}

const NONE: Saved = { off: false, tapped: [], intros: [] }
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [])

let cached: { raw: string | null, value: Saved } | null = null

function read(): Saved {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  }
  catch {
    // No storage: hints on, nothing tapped.
  }
  if (cached && cached.raw === raw)
    return cached.value
  let value = NONE
  try {
    const parsed = raw ? JSON.parse(raw) as Partial<Record<keyof Saved, unknown>> : {}
    value = { off: parsed.off === true, tapped: strings(parsed.tapped), intros: strings(parsed.intros) }
  }
  catch {
    // A bad value is read as none.
  }
  cached = { raw, value }
  return value
}

function write(value: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  }
  catch {
    // Not saved; it still applies until the app closes.
    cached = { raw: null, value }
  }
  for (const listener of listeners)
    listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The hints' saved state, redrawn when it changes. */
export function useHintSettings(): Saved {
  return useSyncExternalStore(subscribe, read, () => NONE)
}

/** Hints on or off (Settings, or "Skip hints"). */
export function setHintsOn(on: boolean) {
  write({ ...read(), off: !on })
}

/** A hint done by a tap, or skipped: not shown again. */
export function markHintTapped(id: string) {
  const saved = read()
  if (!saved.tapped.includes(id))
    write({ ...saved, tapped: [...saved.tapped, id] })
}

/** A screen's first-visit pop-up, seen. */
export function markIntroSeen(id: string) {
  const saved = read()
  if (!saved.intros.includes(id))
    write({ ...saved, intros: [...saved.intros, id] })
}

/** Every hint and pop-up again, from the start, and on. */
export function resetHints() {
  write(NONE)
}
