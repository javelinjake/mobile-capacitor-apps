import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { tick } from '@/lib/haptics/haptics'
import { play } from '@/lib/sound/sound'
import { PlayHoldContext } from './play-hold'

const BEATS = ['3', '2', '1', 'GO!'] as const
const BEAT_MS = 650

/**
 * 3, 2, 1, GO! before a game that starts moving the moment it appears, so the player is ready for the first touch.
 * The game is drawn at once, at its own size, held still (`PlayHoldContext`), with the countdown over it: nothing on
 * the page moves when it starts. Each beat ticks and buzzes; GO! blows the whistle and lets the game go, so its clock
 * starts then. Taps and keys do nothing until GO.
 */
export function StartCountdown({ children, hint }: { children: ReactNode, hint?: string }) {
  const [beat, setBeat] = useState(0)
  const done = beat >= BEATS.length

  useEffect(() => {
    if (done)
      return
    const last = beat === BEATS.length - 1
    play(last ? 'whistle_kickoff' : 'tap', last ? 1 : 0.7)
    tick(last ? 'heavy' : 'light')
    const timer = window.setTimeout(() => setBeat(beat + 1), last ? BEAT_MS / 2 : BEAT_MS)
    return () => window.clearTimeout(timer)
  }, [beat, done])

  // A key pressed during the countdown never reaches the game: this listener runs first and stops it.
  useEffect(() => {
    if (done)
      return
    const swallow = (event: KeyboardEvent) => event.stopImmediatePropagation()
    window.addEventListener('keydown', swallow, { capture: true })
    return () => window.removeEventListener('keydown', swallow, { capture: true })
  }, [done])

  return (
    <PlayHoldContext value={!done}>
      <div className="relative">
        {children}
        {done
          ? null
          : (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-base-300/80 px-4 text-center" role="timer" aria-live="assertive" aria-label="Get ready">
                <span className="text-sm text-muted">Get ready</span>
                <span key={beat} className={`font-display tabular-nums ${beat === BEATS.length - 1 ? 'text-4xl text-success' : 'text-6xl text-primary'}`}>{BEATS[beat]}</span>
                {hint ? <span className="max-w-xs text-sm">{hint}</span> : null}
              </div>
            )}
      </div>
    </PlayHoldContext>
  )
}
