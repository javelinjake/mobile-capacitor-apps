import { createContext, use } from 'react'

/**
 * Whether the game below is being held still: drawn at its real size, but not started. The 3-2-1 holds it, so the
 * countdown shows over the game itself and the game starts on GO without anything on screen moving. A game's clock
 * (`useGameClock`) stands still while held; a game that runs its own loop checks `usePlayHeld` itself.
 */
export const PlayHoldContext = createContext(false)

export const usePlayHeld = () => use(PlayHoldContext)
