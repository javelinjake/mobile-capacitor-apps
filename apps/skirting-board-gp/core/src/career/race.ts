import type { Balance, RoomId, TrackStep } from '../balance'
import type { EconomyState, Medal, Plan, RaceId } from '../state'
import type { CareerConfig, Race } from './config'
import type { Cause, Run } from './run'
import { ROOM_IDS, roomOf, UPGRADE_IDS } from '../balance'
import { roomWon, rulesFor } from '../perks'
import { earn } from '../settle'
import { nextTrack } from '../upgrades'
import { raceById, racesIn } from './config'
import { plansFor, runRace } from './run'

/** What the team brings to a race: every part it has fitted. Any part helps. */
export function teamLevel(state: Pick<EconomyState, 'level'>): number {
  return UPGRADE_IDS.reduce((sum, id) => sum + state.level[id], 0)
}

/** The player's speed in a race, percent of what the race is pitched at. */
export function teamPace(career: CareerConfig, race: Race, level: number): number {
  const { perLevel, least, most } = career.team
  return Math.max(least, Math.min(most, 100 + (level - race.level) * perLevel))
}

const finish = (career: CareerConfig, race: Race, plan: Plan, pace: number) => runRace(career, race, plan, pace).ms

/** Every plan for a race, quickest first, at `pace`. */
export function rankPlans(career: CareerConfig, race: Race, pace = 100): { plan: Plan, ms: number }[] {
  return plansFor(career, race).map(plan => ({ plan, ms: finish(career, race, plan, pace) })).sort((a, b) => a.ms - b.ms)
}

export interface Rival {
  /** Which of the other cars it is, 0 to 2, quickest first. */
  index: number
  plan: Plan
  run: Run
}

/**
 * The other three cars. Each is set up its own way, so they swap places round the lap, and is as quick over the whole
 * race as the config says against the best there is at the race's level.
 */
export function rivalsFor(career: CareerConfig, race: Race): Rival[] {
  const ranked = rankPlans(career, race)
  const best = ranked[0]!.ms
  const styles = [ranked[0]!, ranked.find(each => each.plan.setup !== ranked[0]!.plan.setup)!, ranked.at(-1)!]
  return career.rivals.map((percent, index) => {
    const { plan } = styles[index]!
    return { index, plan, run: stretched(runRace(career, race, plan), best * percent / 100) }
  })
}

/** The same race at another pace, finishing at exactly `ms`. */
function stretched(run: Run, ms: number): Run {
  const by = ms / run.ms
  return {
    ...run,
    ms,
    clock: run.clock.map(each => each * by),
    sectors: run.sectors.map(each => each * by) as Run['sectors'],
    by: Object.fromEntries(Object.entries(run.by).map(([cause, each]) => [cause, each * by])),
  }
}

/** How much earlier the player finishes for `taps` taps, milliseconds. */
export function pushMs(career: CareerConfig, run: Run, taps: number): number {
  const { taps: most, percent } = career.push
  return run.ms * percent / 100 * Math.min(taps, most) / most
}

export interface Outcome {
  race: RaceId
  plan: Plan
  /** 1 to 4. */
  place: number
  medal: Medal | null
  ms: number
  /** To the winner, or for the winner to the second car, milliseconds. */
  gapMs: number
  /** Which third of the lap that gap was mostly made in, 0 to 2. */
  sector: number
  /** What cost the most against the best plan at the same team level, or null when this was the best plan. */
  cost: { cause: Cause, ms: number } | null
  /** Team levels short of what the race is pitched at, 0 when it is enough. */
  levelsShort: number
}

/** Runs the player's plan against the others. The same choices always give the same result. */
export function raceOutcome(career: CareerConfig, id: RaceId, plan: Plan, level: number, taps: number): Outcome {
  const race = raceById(career, id)
  const pace = teamPace(career, race, level)
  const run = runRace(career, race, plan, pace)
  const ms = Math.round(run.ms - pushMs(career, run, taps))
  const rivals = rivalsFor(career, race)
  const place = 1 + rivals.filter(rival => rival.run.ms < ms).length
  // Rivals are quickest first, so the first is the winner, or the car the player held off.
  const against = rivals[0]!
  const gains = run.sectors.map((each, index) => (against.run.sectors[index]! - each * ms / run.ms) * (place === 1 ? 1 : -1))
  const best = rankPlans(career, race, pace)[0]!
  return {
    race: id,
    plan,
    place,
    medal: place <= 3 ? 4 - place as Medal : null,
    ms,
    gapMs: Math.abs(Math.round(ms - against.run.ms)),
    sector: gains.indexOf(Math.max(...gains)),
    cost: best.ms >= run.ms - 1 ? null : costliest(run, runRace(career, race, best.plan, pace)),
    levelsShort: Math.max(0, race.level - level),
  }
}

/** The cause a run lost the most time to against a better one. */
function costliest(run: Run, better: Run): Outcome['cost'] {
  const causes = [...new Set([...Object.keys(run.by), ...Object.keys(better.by)])] as Cause[]
  return causes
    .map(cause => ({ cause, ms: Math.round((run.by[cause] ?? 0) - (better.by[cause] ?? 0)) }))
    .sort((a, b) => b.ms - a.ms)[0]!
}

/** The circuit that has to be up before a room can hold its races: the last one in the room. */
function roomTrack(balance: Balance, room: RoomId): number {
  return balance.tracks.findLastIndex(track => roomOf(track.id) === room)
}

/** Whether the player can run `id` now: its circuit is up, and the first race of the room has a medal. */
export function isRaceOpen(state: EconomyState, balance: Balance, career: CareerConfig, id: RaceId): boolean {
  const race = raceById(career, id)
  return state.track >= roomTrack(balance, race.room) && (id === `${race.room}-1` || roomWon(state, race.room))
}

/** The rooms the player has got to, in order. */
export function roomsReached(state: EconomyState, balance: Balance): RoomId[] {
  return ROOM_IDS.filter(room => state.track >= roomTrack(balance, room))
}

/** The most `id` can pay for a medal, before what an earlier medal already paid. */
export function prizeFor(state: EconomyState, balance: Balance, id: RaceId, medal: Medal): number {
  const [room, number] = id.split('-') as [RoomId, string]
  const { prizes } = balance
  const price = room === 'bedroom' ? prizes.firstRoom : balance.tracks[roomTrack(balance, room)]!.price
  const share = [prizes.bronze, prizes.silver, prizes.gold][medal - 1]!
  return Math.round(price * share / 100 * prizes.races[Number(number) - 1]! / 100) * rulesFor(state, balance).prizeTimes
}

/** What winning `medal` in `id` would pay now: nothing for one already won, the difference for a better one. */
export function prizeNow(state: EconomyState, balance: Balance, id: RaceId, medal: Medal): number {
  const had = state.medals[id]
  return had && had >= medal ? 0 : prizeFor(state, balance, id, medal) - (had ? prizeFor(state, balance, id, had) : 0)
}

export type RaceResult = { ok: true, state: EconomyState, outcome: Outcome, prize: number, better: boolean } | { ok: false, reason: 'hidden' | 'plan' }

/** Settles a finished race: the medal if it is a better one, and its prize, paid once each. Losing costs nothing. */
export function finishRace(state: EconomyState, balance: Balance, career: CareerConfig, id: RaceId, plan: Plan, level: number, taps: number): RaceResult {
  if (!isRaceOpen(state, balance, career, id))
    return { ok: false, reason: 'hidden' }
  if (!plansFor(career, raceById(career, id)).some(each => each.setup === plan.setup && each.option === plan.option))
    return { ok: false, reason: 'plan' }
  const outcome = raceOutcome(career, id, plan, level, taps)
  const { medal } = outcome
  const better = medal !== null && medal > (state.medals[id] ?? 0)
  const prize = medal && better ? prizeNow(state, balance, id, medal) : 0
  const next: EconomyState = {
    ...earn(state, prize),
    races: state.races + 1,
    plans: { ...state.plans, [id]: plan },
    medals: better ? { ...state.medals, [id]: medal } : state.medals,
  }
  // A perk can shorten the turbo bar: it never leaves it fuller than it can be.
  const most = rulesFor(next, balance).turbo.taps - 1
  return { ok: true, outcome, prize, better, state: next.turbo.charge > most ? { ...next, turbo: { ...next.turbo, charge: most } } : next }
}

export type NextStep = { kind: 'build', track: TrackStep } | { kind: 'race', race: RaceId } | null

/** The one thing to go for next: the next circuit, or the race that has to be won before there is one. */
export function nextStep(state: EconomyState, balance: Balance, career: CareerConfig): NextStep {
  const track = nextTrack(state, balance)
  if (track)
    return { kind: 'build', track }
  if (!balance.tracks[state.track] || state.track < roomTrack(balance, 'bedroom'))
    return null
  const reached = roomsReached(state, balance)
  // With every room open, what is left is the best medal still to win, in the order the rooms come.
  const open = [`${reached.at(-1)!}-1` as RaceId, ...reached.flatMap(room => racesIn(career, room).map(race => race.id))]
  const race = open.find(id => state.medals[id] === undefined) ?? open.find(id => state.medals[id] !== 3)
  return race ? { kind: 'race', race } : null
}

export function goldCount(state: Pick<EconomyState, 'medals'>): number {
  return Object.values(state.medals).filter(medal => medal === 3).length
}
