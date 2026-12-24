/**
 * Plays the whole season with pretend players and prints when each room opens: `pnpm season`. They play in sittings,
 * tap, buy the cheapest thing, race with a sensible plan as soon as a race is open, and move house when it is worth it.
 */
import type { EconomyState, RoomId } from '../src'
import process from 'node:process'
import { DEFAULT_BALANCE as BALANCE, batteryNow, buildTrack, buy, DEFAULT_CAREER as CAREER, catchBattery, creditsPerMs, crewBuy, finishRace, goldCount, moveHouse, movingOffer, newEconomy, nextStep, offers, raceById, rankPlans, roomOf, rulesFor, settle, tap, teamLevel, teamPace } from '../src'

const SECOND = 1000
export const HOUR = 3_600_000

export interface Habit {
  name: string
  /** Minutes in each sitting, and hours from the start of one to the start of the next. */
  minutes: number
  everyHours: number
  tapsPerSecond: number
  moves: boolean
}

export const HABITS: readonly Habit[] = [
  { name: 'one long sitting', minutes: 60 * 24, everyHours: 24, tapsPerSecond: 4, moves: false },
  { name: 'three visits a day', minutes: 10, everyHours: 8, tapsPerSecond: 4, moves: true },
  { name: 'three visits, never moves', minutes: 10, everyHours: 8, tapsPerSecond: 4, moves: false },
  { name: 'one short visit a day', minutes: 5, everyHours: 24, tapsPerSecond: 3, moves: true },
]

export interface Season {
  /** When each room's circuit went up, and when its first race was won, milliseconds from the start. */
  built: Partial<Record<RoomId, number>>
  won: Partial<Record<RoomId, number>>
  state: EconomyState
  moves: { at: number, blueprints: number }[]
  notes: string[]
}

function buyAll(state: EconomyState, saving: number): EconomyState {
  let current = state
  for (let bought = 0; bought < 4; bought++) {
    const cheapest = offers(current, BALANCE).filter(offer => offer.affordable && offer.price! <= current.coins - saving).sort((a, b) => a.price! - b.price!)[0]
    const result = cheapest ? buy(current, BALANCE, cheapest.id, cheapest.level) : null
    if (!result?.ok)
      return current
    current = result.state
  }
  return current
}

export function playSeason(habit: Habit, days: number, seed = 7): Season {
  let state = newEconomy(BALANCE, seed)
  const season: Season = { built: {}, won: {}, state, moves: [], notes: [] }
  let owed = 0
  let retryAt = 0
  for (let sitting = 0; sitting * habit.everyHours * HOUR < days * 24 * HOUR; sitting++) {
    const start = sitting * habit.everyHours * HOUR
    let clock = 0
    while (clock < habit.minutes * 60 * SECOND) {
      const at = start + clock
      state = crewBuy(settle(state, BALANCE, SECOND).state, BALANCE)
      clock += SECOND
      for (owed += habit.tapsPerSecond; owed >= 1; owed--)
        state = tap(state, BALANCE).state
      const battery = batteryNow(state, BALANCE)
      if (battery && battery.leftMs < BALANCE.battery.staysMs - 2000)
        state = catchBattery(state, BALANCE, battery.serial).state
      const next = nextStep(state, BALANCE, CAREER)
      if (next?.kind === 'build') {
        const built = buildTrack(state, BALANCE, next.track.id)
        if (built.ok) {
          state = built.state
          season.built[roomOf(next.track.id)] ??= at
        }
      }
      else if (next?.kind === 'race' && teamLevel(state) >= retryAt) {
        const race = raceById(CAREER, next.race)
        const level = teamLevel(state)
        const best = rankPlans(CAREER, race, teamPace(CAREER, race, level))[0]!
        const result = finishRace(state, BALANCE, CAREER, race.id, best.plan, level, CAREER.push.taps)
        if (result.ok) {
          const raced = settle(result.state, BALANCE, Math.round(result.outcome.ms)).state
          clock += Math.round(result.outcome.ms / SECOND) * SECOND
          const firstWin = result.outcome.medal !== null && state.medals[race.id] === undefined
          if (firstWin && race.id.endsWith('-1')) {
            season.won[race.room] = at
            season.notes.push(`${race.id} place ${result.outcome.place} at team level ${level} (pitched at ${race.level})`)
          }
          retryAt = result.better ? 0 : level + 2
          state = { ...raced, crewShare: 50 }
        }
      }
      const offer = habit.moves ? movingOffer(state, BALANCE) : null
      if (offer && offer.earned >= Math.max(5, state.blueprints)) {
        const moved = moveHouse(state, BALANCE, offer.earned)
        if (moved.ok) {
          state = moved.state
          retryAt = 0
          season.moves.push({ at, blueprints: state.blueprints })
        }
      }
      // Someone close to the next circuit stops buying parts.
      const saving = next?.kind === 'build' && state.coins > next.track.price * 0.6 ? next.track.price : 0
      state = buyAll(state, saving)
    }
    const away = habit.everyHours * HOUR - clock
    if (away > 0)
      state = settle(state, BALANCE, Math.min(away, rulesFor(state, BALANCE).awayCapMs)).state
    if (season.won.cup !== undefined && goldCount(state) === CAREER.races.length)
      break
  }
  season.state = state
  return season
}

const when = (ms: number | undefined) => ms === undefined ? '-' : ms < HOUR ? `${Math.round(ms / 60_000)} min` : ms < 48 * HOUR ? `${(ms / HOUR).toFixed(1)} h` : `${(ms / HOUR / 24).toFixed(1)} days`

if (process.argv[1]?.endsWith('season.ts')) {
  for (const habit of HABITS) {
    const days = habit.minutes >= 60 * 24 ? 3 : 40
    const { built, won, state, moves, notes } = playSeason(habit, days)
    console.log(`\n${habit.name}`)
    console.log(`  built: ${Object.entries(built).map(([room, at]) => `${room} ${when(at)}`).join(', ')}`)
    console.log(`  won:   ${Object.entries(won).map(([room, at]) => `${room} ${when(at)}`).join(', ')}`)
    console.log(`  moves: ${moves.map(move => `${when(move.at)} (${move.blueprints})`).join(', ') || 'none'}`)
    console.log(`  races: ${notes.join('; ')}`)
    console.log(`  end:   ${JSON.stringify(state.level)} team ${teamLevel(state)}, golds ${goldCount(state)}, laps ${state.laps}, ${Math.round(creditsPerMs(state, BALANCE) * 1000).toExponential(2)}/s, coins ${state.coins.toExponential(2)}`)
  }
}
