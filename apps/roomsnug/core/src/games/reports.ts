import type { GameConfig } from '../config'
import type { PlayerId, Room } from '../types'

/** Reported by enough players to hide it for everyone, or by this viewer (hidden for them at once). */
export function reportedBy(room: Room, key: string, viewerId: PlayerId | null, config: GameConfig): boolean {
  const reporters = room.reports[key] ?? []
  return reporters.length >= config.room.reportsToHideForAll || (viewerId !== null && reporters.includes(viewerId))
}
