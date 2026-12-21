import { create } from 'zustand'

/**
 * A quest step or daily goal the player has just set off to do (its Go button): the hints point the way until it is
 * done. In memory only (UI state): the next session starts without one.
 */
export interface Followed {
  from: 'quest' | 'goal'
  /** The quest step's id, or the daily goal's. */
  id: string
  /** What it asks for (a quest or goal kind), which says where it is done and what to press. */
  kind: string
  label: string
  /** A daily goal's day: tomorrow's goals are new ones. */
  day?: number
}

interface FollowedStore {
  followed: Followed | null
  follow: (followed: Followed) => void
  clear: () => void
}

export const useFollowedHint = create<FollowedStore>(set => ({
  followed: null,
  follow: followed => set({ followed }),
  clear: () => set({ followed: null }),
}))
