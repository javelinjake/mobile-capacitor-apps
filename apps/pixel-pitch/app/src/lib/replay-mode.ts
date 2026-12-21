import type { MatchMoment } from '@ld/pixel-pitch-core'
import { useSyncExternalStore } from 'react'

// What highlights a match plays while it is told, kept on this device. Manual by default: the Watch replay button
// and nothing opening by itself. Off hides the button too. The others open a moment's highlight as it is revealed:
// our and their goals; the key moments; or every chance. A phone asking for reduced motion never opens one by itself,
// whatever this says, and the button stays.

export type ReplayMode = 'off' | 'manual' | 'goals' | 'key' | 'all'

export const REPLAY_MODES: ReadonlyArray<{ mode: ReplayMode, label: string, hint: string }> = [
  { mode: 'off', label: 'Off', hint: 'No highlights while a match is told' },
  { mode: 'manual', label: 'Manual', hint: 'A Watch replay button for the latest chance' },
  { mode: 'goals', label: 'Goals only', hint: 'Every goal plays as it goes in' },
  { mode: 'key', label: 'Key moments', hint: 'Goals, and chances while the game is close' },
  { mode: 'all', label: 'All highlights', hint: 'Every chance plays as it happens' },
]

export const DEFAULT_REPLAY_MODE: ReplayMode = 'manual'
const KEY = 'pixel-pitch:replay-mode'
const listeners = new Set<() => void>()
const isMode = (value: unknown): value is ReplayMode => REPLAY_MODES.some(entry => entry.mode === value)

export function replayMode(): ReplayMode {
  try {
    const stored = localStorage.getItem(KEY)
    return isMode(stored) ? stored : DEFAULT_REPLAY_MODE
  }
  catch {
    return DEFAULT_REPLAY_MODE
  }
}

export function setReplayMode(mode: ReplayMode) {
  try {
    localStorage.setItem(KEY, mode)
  }
  catch {}
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The manager's replay setting, and a way to change it. */
export function useReplayMode(): [ReplayMode, (mode: ReplayMode) => void] {
  return [useSyncExternalStore(subscribe, replayMode, () => DEFAULT_REPLAY_MODE), setReplayMode]
}

/**
 * Whether a moment just revealed opens its highlight by itself under `mode`. A key moment is a goal, or a chance
 * taken while the game is close: level, or one goal in it. A chance that is not a goal leaves the score as it was, so
 * its own score is the score it was taken at: only what has been told so far decides it, and it gives nothing away.
 */
export function autoPlays(mode: ReplayMode, moment: { kind: MatchMoment['kind'], score: readonly [number, number] }): boolean {
  switch (mode) {
    case 'off':
    case 'manual':
      return false
    case 'all':
      return true
    case 'goals':
      return moment.kind === 'goal'
    case 'key':
      return moment.kind === 'goal' || Math.abs(moment.score[0] - moment.score[1]) <= 1
  }
}
