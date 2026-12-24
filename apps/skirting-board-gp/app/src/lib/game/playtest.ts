import type { EconomyState, RoomId } from '@ld/skirting-board-gp-core'
import { DEFAULT_TOUR, isTourRace, placeOf, racesHere, roomOf, rulesFor, UPGRADE_IDS } from '@ld/skirting-board-gp-core'

/**
 * Playtest builds and tests only: the game as it would be on arriving in `room` of the house the team is in, with a
 * bronze in every race it had to win on the way and a team at the level its first race is pitched at.
 */
export function atRoom(economy: EconomyState, room: RoomId): EconomyState {
  const place = placeOf(economy)
  const { balance } = place
  const track = balance.tracks.findLastIndex(step => roomOf(step.id) === room)
  const step = balance.tracks[track]!
  const races = racesHere(place)
  const first = races.findIndex(race => race.room === room)
  const before = races.slice(0, first)
  const cars = Math.max(economy.phase.length, step.cars)
  const level = { ...economy.level, car: cars - 1 }
  // Parts one at a time in turn, until the team is where the race asks.
  const wanted = races[first]!.level
  const total = () => UPGRADE_IDS.reduce((sum, id) => sum + level[id], 0)
  for (let turn = 0; total() < wanted && turn < 1000; turn++) {
    const id = (['motor', 'tap', 'sponsor'] as const)[turn % 3]!
    if (level[id] < balance.upgrades[id].cap)
      level[id]++
  }
  // At home only a room's first race has to be won; on tour, all of them.
  const won = before.filter(race => isTourRace(race.id) || race.number === 1).map(race => [race.id, 1 as const])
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

/**
 * Playtest builds and tests only: every race left in this house won in silver, and the laps a team has run by then, so
 * the next house is as quick as it should be. Moving on is still up to the player.
 */
export function atLastRace(economy: EconomyState): EconomyState {
  const place = placeOf(economy)
  const { firstLaps, laps } = DEFAULT_TOUR.economy.pitch
  const arrived = atRoom(economy, roomOf(place.balance.tracks.at(-1)!.id))
  return {
    ...arrived,
    laps: Math.max(economy.laps, firstLaps + place.house * laps),
    medals: { ...Object.fromEntries(racesHere(place).map(race => [race.id, 2 as const])), ...arrived.medals },
  }
}
