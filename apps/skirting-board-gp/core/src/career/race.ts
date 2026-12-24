import type { Balance, RaceId, RoomId, TrackStep } from '../balance'
import type { EconomyState, Medal, Plan } from '../state'
import type { CareerConfig, Race } from './config'
import type { Cause, Run } from './run'
import { isTourRace, roomOf, UPGRADE_IDS } from '../balance'
import { rulesFor } from '../perks'
import { earn } from '../settle'
import { DEFAULT_TOUR } from '../tour/config'
import { counted } from '../tour/state'
import { canFit } from '../tour/toolbox'
import { nextTrack } from '../upgrades'
import { findRace, raceById } from './config'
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

/** Every plan for a race, quickest first, at `pace`, with `parts` on the car. */
export function rankPlans(career: CareerConfig, race: Race, pace = 100, parts?: Plan['parts']): { plan: Plan, ms: number }[] {
  return plansFor(career, race, parts).map(plan => ({ plan, ms: finish(career, race, plan, pace) })).sort((a, b) => a.ms - b.ms)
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
  return (race.rivals ?? career.rivals).map((percent, index) => {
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
  const best = rankPlans(career, race, pace, plan.parts)[0]!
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

/** A race of the season run again from a house on tour: there for the medal, and always open. */
const isOldRace = (state: EconomyState, id: RaceId) => state.tour.house > 0 && !isTourRace(id)

/** Whether the player can run `id` now: its circuit is up, and the race before it has a medal. */
export function isRaceOpen(state: EconomyState, balance: Balance, career: CareerConfig, id: RaceId): boolean {
  const race = findRace(career, id)
  if (!race)
    return false
  if (isOldRace(state, id))
    return true
  return state.track >= roomTrack(balance, race.room) && (race.needs === null || state.medals[race.needs] !== undefined)
}

/** The rooms of this house, in the order they are built. */
export function roomsHere(balance: Balance): RoomId[] {
  return [...new Set(balance.tracks.map(track => roomOf(track.id)))]
}

/** The rooms the player has got to, in order. */
export function roomsReached(state: EconomyState, balance: Balance): RoomId[] {
  return roomsHere(balance).filter(room => state.track >= roomTrack(balance, room))
}

/** The most `race` can pay for a medal, before what an earlier medal already paid. An old race pays nothing. */
export function prizeFor(state: EconomyState, balance: Balance, race: Pick<Race, 'id' | 'room' | 'number'>, medal: Medal): number {
  if (isOldRace(state, race.id))
    return 0
  const { prizes } = balance
  const price = race.room === roomOf(balance.tracks[0]!.id) ? prizes.firstRoom : balance.tracks[roomTrack(balance, race.room)]!.price
  const share = [prizes.bronze, prizes.silver, prizes.gold][medal - 1]!
  return Math.round(price * share / 100 * prizes.races[race.number - 1]! / 100) * rulesFor(state, balance).prizeTimes
}

/** What winning `medal` in `id` would pay now: nothing for one already won, the difference for a better one. */
export function prizeNow(state: EconomyState, balance: Balance, race: Pick<Race, 'id' | 'room' | 'number'>, medal: Medal): number {
  const had = state.medals[race.id]
  return had && had >= medal ? 0 : prizeFor(state, balance, race, medal) - (had ? prizeFor(state, balance, race, had) : 0)
}

/** Cogs for `medal` in a race on tour, less what an earlier medal already gave. */
export function cogsNow(state: EconomyState, id: RaceId, medal: Medal): number {
  if (!isTourRace(id))
    return 0
  const worth = [0, 0, DEFAULT_TOUR.cogs.silver, DEFAULT_TOUR.cogs.gold]
  return Math.max(0, worth[medal]! - worth[state.medals[id] ?? 0]!)
}

export type RaceResult = { ok: true, state: EconomyState, outcome: Outcome, prize: number, cogs: number, better: boolean } | { ok: false, reason: 'hidden' | 'plan' }

/** Settles a finished race: the medal if it is a better one, and its prize, paid once each. Losing costs nothing. */
export function finishRace(state: EconomyState, balance: Balance, career: CareerConfig, id: RaceId, plan: Plan, level: number, taps: number): RaceResult {
  if (!isRaceOpen(state, balance, career, id))
    return { ok: false, reason: 'hidden' }
  const race = raceById(career, id)
  if (!plansFor(career, race).some(each => each.setup === plan.setup && each.option === plan.option) || !canFit(state, plan.parts ?? []))
    return { ok: false, reason: 'plan' }
  const outcome = raceOutcome(career, id, plan, level, taps)
  const { medal } = outcome
  const better = medal !== null && medal > (state.medals[id] ?? 0)
  const prize = medal && better ? prizeNow(state, balance, race, medal) : 0
  const cogs = medal && better ? cogsNow(state, id, medal) : 0
  // Any medal counts towards a job, new or not: that is a reason to run a race again.
  const tallied = counted(state, ...(medal ? ['medals' as const, plan.setup] : []), ...(medal === 3 ? ['golds' as const] : []))
  const next: EconomyState = {
    ...earn(tallied, prize),
    races: state.races + 1,
    plans: { ...state.plans, [id]: { setup: plan.setup, option: plan.option } },
    medals: better ? { ...state.medals, [id]: medal } : state.medals,
    tour: cogs > 0 ? { ...tallied.tour, cogs: tallied.tour.cogs + cogs } : tallied.tour,
  }
  // A perk can shorten the turbo bar: it never leaves it fuller than it can be.
  const most = rulesFor(next, balance).turbo.taps - 1
  return { ok: true, outcome, prize, cogs, better, state: next.turbo.charge > most ? { ...next, turbo: { ...next.turbo, charge: most } } : next }
}

export type NextStep = { kind: 'build', track: TrackStep } | { kind: 'race', race: RaceId } | { kind: 'move-on', house: number } | null

/**
 * The one thing to go for next: the next circuit, the race that has to be won before there is one, or the next house
 * once this one is won. `house` is the one that would be left.
 */
export function nextStep(state: EconomyState, balance: Balance, career: CareerConfig): NextStep {
  const track = nextTrack(state, balance)
  if (track)
    return { kind: 'build', track }
  const here = roomOf(balance.tracks[state.track]!.id)
  // The first room grows circuit by circuit before it has any races.
  if (state.track < roomTrack(balance, here))
    return null
  const last = state.track === balance.tracks.length - 1
  // At home a room's first race opens the next room, so its other two can wait. On tour every race opens the next one.
  const touring = state.tour.house > 0
  const races = career.races.filter(race => race.room === here && isTourRace(race.id) === touring)
  const race = (touring ? races : races.slice(0, 1)).find(each => state.medals[each.id] === undefined)
  if (race)
    return { kind: 'race', race: race.id }
  return last ? { kind: 'move-on', house: state.tour.house } : null
}

/** Gold medals ever won, here and in every house left behind. */
export function goldsIn({ medals }: Pick<EconomyState, 'medals'>, races: readonly Race[]): number {
  return races.filter(race => medals[race.id] === 3).length
}

export function goldCount(state: Pick<EconomyState, 'medals' | 'tour'>): number {
  return Object.values(state.medals).filter(medal => medal === 3).length + state.tour.golds.reduce((sum, golds) => sum + golds, 0)
}
