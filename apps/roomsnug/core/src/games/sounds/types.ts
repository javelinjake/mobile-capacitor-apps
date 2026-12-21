import type { PlayerId } from '../../types'

export interface Sound {
  id: string
  name: string
}

/** Sounds that are easy to confuse: a round's sounds all come from one family. */
export interface SoundFamily {
  id: string
  title: string
  sounds: Sound[]
}

export interface SoundsContent {
  families: SoundFamily[]
}

/** Players who were given the same sound: a pair, or a trio when the numbers are odd. */
export interface SoundGroup {
  sound: Sound
  players: PlayerId[]
}

export interface SoundsReveal {
  round: number
  groups: SoundGroup[]
  picks: Record<PlayerId, PlayerId[]>
  gained: Record<PlayerId, number>
}

export interface SoundsState {
  kind: 'sounds'
  players: PlayerId[]
  /** Look: read your sound in secret. Perform: everyone makes their noise at once and taps who matches. */
  phase: 'intro' | 'look' | 'perform' | 'reveal' | 'results'
  round: number
  rounds: number
  family: { id: string, title: string } | null
  /** Secret until the reveal: each player sees only their own sound. */
  groups: SoundGroup[]
  /** Secret until the reveal. A pick can be changed until the time is up. */
  picks: Record<PlayerId, PlayerId[]>
  deadlineAt: number
  reveal: SoundsReveal | null
  scores: Record<PlayerId, number>
  /** Right names in all, for a tie-break. */
  found: Record<PlayerId, number>
}

export interface SoundsRank {
  playerId: PlayerId
  rank: number
  score: number
  found: number
}

export interface SoundsView {
  kind: 'sounds'
  phase: SoundsState['phase']
  players: PlayerId[]
  round: number
  rounds: number
  family: { id: string, title: string } | null
  deadlineAt: number
  /** Your sound, and how many others share it. */
  yourSound: Sound | null
  matches: number
  yourPicks: PlayerId[]
  /** Who has picked everyone they are looking for. Not who they picked. */
  decided: PlayerId[]
  reveal: SoundsReveal | null
  scores: Record<PlayerId, number>
  ranking: SoundsRank[]
}
