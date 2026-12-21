import type { ReactNode } from 'react'

/** One line of a game's final scores. */
export interface ResultRow {
  playerId: string
  rank: number
  value: ReactNode
  detail: string
}
