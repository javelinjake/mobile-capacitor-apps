import { useEffect, useState } from 'react'

/** How the rest of an app is getting on. */
export interface LatePiece<Piece> {
  /**
   * `coming`: asked for a moment ago, so say nothing yet. `slow`: worth a few quiet words. `here`: `piece` is it.
   * `missing`: it will not load. `trying`: missing, and somebody has just asked for it again.
   */
  state: 'coming' | 'slow' | 'here' | 'missing' | 'trying'
  piece: Piece | null
  /** How often it has been asked for again and still not come, so the words can change and be read out again. */
  misses: number
  /** For a button beside what went wrong. Opens the page again, once it can be reached. */
  tryAgain: () => void
}

const SLOW_AFTER_MS = 2500
/** With one bar of signal a question can go unanswered for minutes, and the button beside it would look stuck. */
const GIVE_UP_LOOKING_MS = 10_000

/**
 * Loads the bulk of an app (`() => import('./the-rest')`) once its first screen is drawn, and says how it is getting on, so
 * the first download can stay small however big the app grows. Give it the same function each time.
 *
 * A piece that does not come is a normal thing on the web: no signal on a first visit, or a page left open while a new
 * release took its files away. Never leave an empty screen for it: show words, and a button that calls `tryAgain`.
 */
export function useLatePiece<Piece>(load: () => Promise<Piece>, { slowAfterMs = SLOW_AFTER_MS }: { slowAfterMs?: number } = {}): LatePiece<Piece> {
  // The piece may be a component, which React would call if it were kept on its own.
  const [now, setNow] = useState<{ state: LatePiece<Piece>['state'], piece: Piece | null, misses: number }>({ state: 'coming', piece: null, misses: 0 })

  useEffect(() => {
    let isGone = false
    const slow = setTimeout(() => setNow(before => ({ ...before, state: 'slow' })), slowAfterMs)
    void load()
      .then(
        piece => ({ state: 'here' as const, piece, misses: 0 }),
        () => ({ state: 'missing' as const, piece: null, misses: 0 }),
      )
      .then((next) => {
        clearTimeout(slow)
        if (!isGone)
          setNow(next)
      })
    return () => {
      isGone = true
      clearTimeout(slow)
    }
  }, [load, slowAfterMs])

  const tryAgain = () => {
    if (now.state !== 'missing')
      return
    setNow({ ...now, state: 'trying' })
    void reopen().then((isOpening) => {
      if (!isOpening)
        setNow({ ...now, state: 'missing', misses: now.misses + 1 })
    })
  }

  return { ...now, tryAgain }
}

/**
 * Opens the page again, if it can be reached. Asking for the file a second time is not enough: one that a release took away
 * never comes, while a fresh page names the new one. But with no signal a reload swaps the player's words for the browser's
 * own error page, so look first.
 */
async function reopen(): Promise<boolean> {
  const looking = new AbortController()
  const giveUp = setTimeout(() => looking.abort(), GIVE_UP_LOOKING_MS)
  try {
    const { ok } = await fetch(window.location.href, { cache: 'no-store', signal: looking.signal })
    if (ok)
      window.location.reload()
    return ok
  }
  catch {
    return false
  }
  finally {
    clearTimeout(giveUp)
  }
}
