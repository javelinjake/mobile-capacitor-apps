import { create } from 'zustand'

export type RevealPhase = 'rip' | 'reveal' | 'decide'

/** How far the player got with one opened pack, so leaving the screen and coming back returns them to the same place. */
export interface RevealProgress {
  /** The club and the pack's number: progress for any other pack is ignored. */
  key: string
  phase: RevealPhase
  index: number
  flipped: boolean
  /** The player's own sign and sell choices, or null for the defaults. */
  choices: Array<'sign' | 'sell'> | null
  /** Whether the opening was on screen when the player left. */
  open: boolean
}

interface PackRevealStore {
  progress: RevealProgress | null
  save: (progress: RevealProgress) => void
  close: (key: string) => void
  clear: () => void
}

/**
 * The pack opening's place, in memory only (UI state, not game state: the pack itself is on the server). Reloading
 * the app starts the opening again from the shut pack, which is harmless.
 */
export const usePackReveal = create<PackRevealStore>(set => ({
  progress: null,
  save: progress => set({ progress }),
  close: key => set(current => (current.progress?.key === key ? { progress: { ...current.progress, open: false } } : current)),
  clear: () => set({ progress: null }),
}))

export const revealKey = (clubId: string | number, packNo: number) => `${clubId}:${packNo}`
