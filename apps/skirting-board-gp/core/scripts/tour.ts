/**
 * Plays the whole tour with pretend players and prints how long each year lasts: `pnpm tour`. They play in sittings like
 * the ones in `season.ts`, but in steps of ten seconds with the taps added up, so three years take seconds to play.
 */
import type { EconomyState, Medal, RaceId } from '../src'
import type { Habit } from './season'
import process from 'node:process'
import { batteryNow, buildTrack, buy, catchBattery, claimJob, creditsPerMs, crewBuy, DEFAULT_BALANCE, earn, finishRace, fittedParts, improvePart, jobsNow, lapsForBlueprint, moveOn, newEconomy, nextStep, offers, partsOf, placeOf, raceById, rankPlans, ROOM_IDS, rulesFor, runRace, settle, slotsIn, tapValue, teamLevel, teamPace } from '../src'
import { HOUR } from './season'

const DAY = 24 * HOUR
const STEP = 10_000

export const TOUR_HABITS: readonly Habit[] = [
  { name: 'two hours a day', minutes: 30, everyHours: 6, tapsPerSecond: 4, moves: true },
  { name: 'three visits a day', minutes: 10, everyHours: 8, tapsPerSecond: 4, moves: true },
  { name: 'one short visit a day', minutes: 5, everyHours: 24, tapsPerSecond: 3, moves: true },
]

export interface Tour {
  /** When each house was won, milliseconds from the start of the tour. */
  won: number[]
  /** When each new race got its first medal. */
  races: number[]
  first: Set<RaceId>
  golds: number
  state: EconomyState
  /** The most coins ever in hand, to hold against the most a save can. */
  richest: number
}

/** A save as it is the day after the House cup: every room won, and the laps a season takes. */
export function seasonWon(seed: number, laps = 9_800_000): EconomyState {
  const blueprints = Math.floor((Math.sqrt(1 + 8 * laps / DEFAULT_BALANCE.moving.laps) - 1) / 2)
  if (lapsForBlueprint(DEFAULT_BALANCE, blueprints) > laps)
    throw new Error('Too many blueprints')
  const medals = Object.fromEntries(ROOM_IDS.map(room => [`${room}-1`, 3])) as Partial<Record<RaceId, Medal>>
  return { ...newEconomy(DEFAULT_BALANCE, seed), laps, blueprints, medals, track: DEFAULT_BALANCE.tracks.length - 1, crewShare: 50, battery: { serial: 1, at: 60_000 } }
}

/** A stretch of tapping, added up: what the lucky ones are worth on average, and a turbo when the bar fills. */
function tapAlong(state: EconomyState, taps: number): EconomyState {
  const { balance } = placeOf(state)
  const { luckyOneIn, turbo } = rulesFor(state, balance)
  const paid = earn(state, Math.round(tapValue(state, balance) * taps * (1 + (balance.lucky.times - 1) / luckyOneIn)))
  const charge = state.turbo.leftMs > 0 ? state.turbo.charge : state.turbo.charge + taps
  const full = charge >= turbo.taps
  return {
    ...paid,
    taps: state.taps + taps,
    turbo: full ? { charge: 0, leftMs: turbo.ms } : { ...state.turbo, charge },
    tour: full ? { ...state.tour, counts: { ...state.tour.counts, turbos: state.tour.counts.turbos + 1 } } : state.tour,
  }
}

/** Takes what the board pays, and spends cogs on the parts in the order they were won. */
function lookAtBoard(start: EconomyState): EconomyState {
  let state = start
  for (const { job, ready } of jobsNow(state)) {
    const claimed = ready ? claimJob(state, job.serial) : null
    if (claimed?.ok)
      state = claimed.state
  }
  for (const { id, level } of partsOf(state)) {
    const better = improvePart(state, id, level)
    if (better.ok)
      state = better.state
  }
  return state
}

/** The parts that are each worth the most in a race, with the plan that is best without any. */
function fitFor(state: EconomyState, id: RaceId): EconomyState {
  const { career } = placeOf(state)
  const race = raceById(career, id)
  const { plan } = rankPlans(career, race)[0]!
  const fitted = partsOf(state)
    .map(part => ({ id: part.id, ms: runRace(career, race, { ...plan, parts: [part] }).ms }))
    .sort((a, b) => a.ms - b.ms)
    .slice(0, slotsIn(state.tour.house))
    .map(part => part.id)
  return { ...state, tour: { ...state.tour, fitted } }
}

export function playTour(habit: Habit, houses: number, days: number, seed = 7): Tour {
  const left = moveOn(seasonWon(seed), 0)
  if (!left.ok)
    throw new Error(left.reason)
  let state = left.state
  const tour: Tour = { won: [], races: [], first: new Set(), golds: 0, state, richest: 0 }
  let retryAt = 0
  let fittedFor: RaceId | null = null
  const taps = habit.tapsPerSecond * STEP / 1000
  for (let sitting = 0; sitting * habit.everyHours * HOUR < days * DAY && tour.won.length < houses; sitting++) {
    const start = sitting * habit.everyHours * HOUR
    let clock = 0
    while (clock < habit.minutes * 60_000) {
      const at = start + clock
      const { balance, career } = placeOf(state)
      state = tapAlong(crewBuy(settle(state, balance, STEP).state, balance), taps)
      clock += STEP
      const battery = batteryNow(state, balance)
      if (battery)
        state = catchBattery(state, balance, battery.serial).state
      const next = nextStep(state, balance, career)
      if (next?.kind === 'build') {
        const built = buildTrack(state, balance, next.track.id)
        state = built.ok ? built.state : state
      }
      else if (next?.kind === 'move-on') {
        const moved = moveOn(state, next.house)
        if (moved.ok) {
          tour.won.push(at)
          state = moved.state
          retryAt = 0
          continue
        }
      }
      else if (next?.kind === 'race' && teamLevel(state) >= retryAt) {
        const race = raceById(career, next.race)
        const level = teamLevel(state)
        // Nobody races long before they are ready: the sheet says how the team compares.
        if (level >= race.level - 8) {
          if (fittedFor !== race.id)
            state = fitFor(state, race.id)
          fittedFor = race.id
          const plan = rankPlans(career, race, teamPace(career, race, level), fittedParts(state))[0]!.plan
          const result = finishRace(state, balance, career, race.id, plan, level, career.push.taps)
          if (result.ok) {
            clock += Math.round(result.outcome.ms / STEP) * STEP
            state = settle(result.state, balance, result.outcome.ms).state
            if (result.better && !tour.first.has(race.id)) {
              tour.first.add(race.id)
              tour.races.push(at)
            }
            if (result.outcome.medal === 3)
              tour.golds++
            retryAt = result.better ? 0 : level + 1
          }
        }
      }
      const saving = next?.kind === 'build' && state.coins > next.track.price * 0.6 ? next.track.price : 0
      for (let bought = 0; bought < 6; bought++) {
        const cheapest = offers(state, balance).filter(offer => offer.affordable && offer.price! <= state.coins - saving).sort((a, b) => a.price! - b.price!)[0]
        const result = cheapest ? buy(state, balance, cheapest.id, cheapest.level) : null
        if (!result?.ok)
          break
        state = result.state
      }
      tour.richest = Math.max(tour.richest, state.coins)
    }
    state = lookAtBoard(state)
    const { balance } = placeOf(state)
    const away = habit.everyHours * HOUR - clock
    if (away > 0)
      state = settle(state, balance, Math.min(away, rulesFor(state, balance).awayCapMs)).state
    tour.richest = Math.max(tour.richest, state.coins)
  }
  tour.state = state
  return tour
}

/** Longest wait between one new medal and the next, milliseconds. */
export function longestWait({ races }: Tour): number {
  return races.reduce((most, at, index) => Math.max(most, at - (races[index - 1] ?? 0)), 0)
}

if (process.argv[1]?.endsWith('tour.ts')) {
  // One of them by number, or all three: `pnpm tour 1`.
  const only = process.argv[2]
  for (const habit of only ? [TOUR_HABITS[Number(only)]!] : TOUR_HABITS) {
    const began = performance.now()
    const tour = playTour(habit, 36, 365 * 6)
    const lengths = tour.won.map((at, index) => ((at - (tour.won[index - 1] ?? 0)) / DAY).toFixed(0))
    const { balance } = placeOf(tour.state)
    console.log(`\n${habit.name} (${Math.round(performance.now() - began)} ms)`)
    console.log(`  houses won: ${tour.won.length}; days in each: ${lengths.join(' ')}`)
    console.log(`  years end on day ${[12, 24, 36].map(house => tour.won[house - 1]).map(at => at === undefined ? '-' : Math.round(at / DAY)).join(', ')}`)
    console.log(`  races ${tour.races.length}, first-time golds ${tour.golds}, longest wait for one ${(longestWait(tour) / DAY).toFixed(1)} days`)
    console.log(`  end: team ${teamLevel(tour.state)}, blueprints ${tour.state.blueprints}, laps ${tour.state.laps.toExponential(2)}, cogs ${tour.state.tour.cogs}, parts ${partsOf(tour.state).map(part => part.level).join('')}, most coins ${tour.richest.toExponential(2)}, ${(creditsPerMs(tour.state, balance) * 1000).toExponential(2)}/s`)
  }
}
