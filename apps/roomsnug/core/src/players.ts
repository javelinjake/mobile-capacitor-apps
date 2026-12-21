import type { Player, PlayerId, Room } from './types'

/** Holds a seat: in the room now, or away with the seat kept. */
export const isSeated = (player: Player) => player.status === 'active' || player.status === 'away'

export const findPlayer = (room: Room, id: PlayerId) => room.players.find(player => player.id === id)

export const seatedPlayers = (room: Room) => room.players.filter(isSeated)

export const activePlayers = (room: Room) => room.players.filter(player => player.status === 'active')

/** Of these ids, the players who are in the room right now, in the order given. */
export function activeOf(room: Room, ids: readonly PlayerId[]): PlayerId[] {
  const active = new Set(activePlayers(room).map(player => player.id))
  return ids.filter(id => active.has(id))
}

export function updatePlayer(room: Room, id: PlayerId, change: Partial<Player>): Room {
  return { ...room, players: room.players.map(player => (player.id === id ? { ...player, ...change } : player)) }
}
