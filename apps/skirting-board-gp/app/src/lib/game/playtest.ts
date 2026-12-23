import type { Balance, CareerConfig, EconomyState, RaceId, RoomId } from '@ld/skirting-board-gp-core'
import { raceById, ROOM_IDS, roomOf, rulesFor, UPGRADE_IDS } from '@ld/skirting-board-gp-core'

/**
 * Playtest builds and tests only: the game as it would be on arriving in `room`, with a bronze in every first race so
 * far and a team at the level its first race is pitched at.
 */
export function atRoom(economy: EconomyState, balance: Balance, career: CareerConfig, room: RoomId): EconomyState {
  const track = balance.tracks.findLastIndex(step => roomOf(step.id) === room)
  const step = balance.tracks[track]!
  const cars = Math.max(economy.phase.length, step.cars)
  const level = { ...economy.level, car: cars - 1 }
  // Parts one at a time in turn, until the team is where the race asks.
  const wanted = raceById(career, `${room}-1`).level
  const total = () => UPGRADE_IDS.reduce((sum, id) => sum + level[id], 0)
  for (let turn = 0; total() < wanted && turn < 1000; turn++) {
    const id = (['motor', 'tap', 'sponsor'] as const)[turn % 3]!
    if (level[id] < balance.upgrades[id].cap)
      level[id]++
  }
  const won = ROOM_IDS.slice(0, ROOM_IDS.indexOf(room)).map(each => [`${each}-1` as RaceId, 1 as const])
  const arrived: EconomyState = {
    ...economy,
    track,
    level,
    gross: Math.max(economy.gross, step.price),
    taps: Math.max(economy.taps, 100),
    phase: Array.from({ length: cars }, (_, slot) => economy.phase[slot] ?? Math.floor(slot / cars * balance.lapWork)),
    medals: { ...Object.fromEntries(won), ...economy.medals },
  }
  // A perk can make the turbo bar shorter than what is already in it.
  const { taps } = rulesFor(arrived, balance).turbo
  return { ...arrived, turbo: { ...arrived.turbo, charge: Math.min(arrived.turbo.charge, taps - 1) } }
}
