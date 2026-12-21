import type { PlayerId } from '../../types'

/** Something on the bus route. Bends push the tea one way for a while; potholes and braking are a sudden jolt. */
export interface TeaEvent {
  kind: 'bend' | 'pothole' | 'brake'
  /** From the start of the ride. */
  atMs: number
  /** How long a bend lasts. Jolts are instant. */
  ms: number
  /** Which way, and how hard: minus is left. A bend's push, a jolt's kick. */
  force: number
}

/** A Request Stop: who rang it, and when (server time) the jolt lands. */
export interface TeaBell {
  by: PlayerId
  at: number
}

export interface TeaState {
  kind: 'tea'
  players: PlayerId[]
  phase: 'intro' | 'board' | 'ride' | 'results'
  /** The same route for everyone, rolled at the start. */
  route: TeaEvent[]
  /** Who is holding their tray and ready to go. */
  ready: PlayerId[]
  /** Server time the bus pulls away. */
  rideStartAt: number
  deadlineAt: number
  /** Tea left, as each phone last said. Only ever goes down. At the end, a phone that dropped out has none. */
  levels: Record<PlayerId, number>
  /**
   * Server time of each phone's last report that counted: one that changed its level, or its first in the ride's last
   * stretch (`finishWindowMs`). A report that changes nothing earlier on is not written down, so it is not saved.
   */
  reportedAt: Record<PlayerId, number>
  bells: TeaBell[]
}

export interface TeaRank {
  playerId: PlayerId
  rank: number
  /** Tea left. */
  score: number
}

export interface TeaView {
  kind: 'tea'
  phase: TeaState['phase']
  players: PlayerId[]
  route: TeaEvent[]
  ready: PlayerId[]
  rideStartAt: number
  deadlineAt: number
  levels: Record<PlayerId, number>
  bells: TeaBell[]
  ranking: TeaRank[]
}
