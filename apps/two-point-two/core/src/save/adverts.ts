import type { Save } from './save'

/** No more than one in this long, in milliseconds. */
export const AD_GAP = 3 * 60_000

export const sessionStarted = (save: Save): Save => ({ ...save, sessions: save.sessions + 1 })

/**
 * Whether one may be shown between two practice goes. Never to anybody who has paid, never the first time the game is
 * open, and never within three minutes of the last one or of opening the game.
 */
export function isAdDue({ unlocked, sessions, lastAdAt }: Save, now: number, openedAt: number): boolean {
  if (unlocked || sessions < 2)
    return false
  // A clock that has been put back would otherwise hide them for good, or show one straight after another.
  const since = Math.min(now - openedAt, lastAdAt === undefined || lastAdAt > now ? Infinity : now - lastAdAt)
  return since >= AD_GAP
}

export const adShown = (save: Save, now: number): Save => ({ ...save, lastAdAt: now })
