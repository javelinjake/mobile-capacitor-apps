import type { Balance, PerkKind, SeasonRoomId } from './balance'
import type { EconomyState } from './state'
import { PERK_KINDS } from './balance'

type WithMedals = Pick<EconomyState, 'medals'>

/** Whether a room's first race has a medal: what opens the next room and gives the room's perk. */
export function roomWon(state: WithMedals, room: SeasonRoomId): boolean {
  return state.medals[`${room}-1`] !== undefined
}

export function hasPerk(state: WithMedals, balance: Balance, kind: PerkKind): boolean {
  return roomWon(state, balance.perks[kind].room)
}

/** What a perk sets, or `without` until it is won. */
function perk(state: WithMedals, balance: Balance, kind: PerkKind, without: number): number {
  return hasPerk(state, balance, kind) ? balance.perks[kind].value : without
}

/** The perk a room's first race gives. */
export function perkOf(balance: Balance, room: SeasonRoomId): PerkKind {
  const kind = PERK_KINDS.find(each => balance.perks[each].room === room)
  if (!kind)
    throw new Error(`No perk for ${room}`)
  return kind
}

/** The numbers a perk can change, as they are for this player now. */
export function rulesFor(state: WithMedals, balance: Balance) {
  return {
    turbo: {
      taps: perk(state, balance, 'turbo-taps', balance.turbo.taps),
      ms: perk(state, balance, 'turbo-ms', balance.turbo.ms),
      speed: perk(state, balance, 'turbo-speed', balance.turbo.speed),
    },
    luckyOneIn: perk(state, balance, 'lucky', balance.lucky.oneIn),
    batteryTimes: perk(state, balance, 'battery', 1),
    extraCrewTaps: perk(state, balance, 'crew-taps', 0),
    prizeTimes: perk(state, balance, 'prizes', 1),
    lapPercent: perk(state, balance, 'laps', 100),
    allPercent: perk(state, balance, 'champions', 100),
    awayCapMs: perk(state, balance, 'away', balance.awayCapMs),
  }
}

/** What everything that pays is multiplied by, percent: blueprints, then the champions' share. */
export function payPercent(state: Pick<EconomyState, 'medals' | 'blueprints'>, balance: Balance): number {
  return (100 + state.blueprints * balance.moving.percent) * perk(state, balance, 'champions', 100) / 100
}
