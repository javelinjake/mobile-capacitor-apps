import type { BodyId, EconomyState, PaintId, PerkKind, Race, RoomId } from '@ld/skirting-board-gp-core'
import { garageOf, houseOfRace, houseWon, perkOf, placeOf, racesHere, ROOM_IDS, roomsHere, roomWon } from '@ld/skirting-board-gp-core'

/** What a race won beyond its medal and its prize. */
export interface Spoils {
  /** The perk won with the room's first medal. */
  perk: PerkKind | null
  /** The room that medal opened. */
  opened: RoomId | null
  /** The house on tour that medal won. */
  house: number | null
  /** What it won for the player's own car. */
  looks: { paints: PaintId[], bodies: BodyId[] }
}

/** The spoils of a race, from the state before it and after. */
export function spoilsOf(before: EconomyState, after: EconomyState, race: Race): Spoils {
  const place = placeOf(after)
  const first = before.medals[race.id] === undefined && after.medals[race.id] !== undefined
  const here = houseOfRace(race.id) === place.house
  const rooms = roomsHere(place.balance)
  const beyond = rooms[rooms.indexOf(race.room) + 1] ?? null
  // At home a room's first race opens the next one, on tour the last of them to be won.
  const decided = place.house === 0
    ? race.number === 1
    : racesHere(place).every(each => each.room !== race.room || after.medals[each.id] !== undefined)
  const won = ROOM_IDS.find(room => !roomWon(before, room) && roomWon(after, room))
  const [had, has] = [garageOf(before), garageOf(after)]
  return {
    perk: won ? perkOf(place.balance, won) : null,
    opened: first && here && decided ? beyond : null,
    house: place.house > 0 && !houseWon(before) && houseWon(after) ? place.house : null,
    looks: { paints: has.paints.filter(paint => !had.paints.includes(paint)), bodies: has.bodies.filter(body => !had.bodies.includes(body)) },
  }
}
