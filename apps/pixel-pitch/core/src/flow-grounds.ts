import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { GroundId } from './config-grounds'
import type { FlowContext, FlowResult } from './flow'
import type { Build } from './grounds'
import { stadiumRate } from './advance'
import { GROUND_IDS } from './config-grounds'
import { energyMissing, regenMs } from './energy'
import { GameRuleError } from './errors'
import { buildingOf, nextGroundLevel, openBuildings } from './grounds'
import { checkSeen } from './seen'
import { payWithPile } from './stadium-pile'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/**
 * Puts a finished build's level in place, as of `build.readyAt`. A stand's new rate takes over the stadium's pile at
 * that moment without losing a coin (the time it was collected is moved to make the same pile at the new rate), and a
 * new Physio level keeps the energy the bar was short of, so a full bar stays full and nothing is lost.
 */
export function finishBuild(state: ClubState, build: Build, config: GameConfig): ClubState {
  const at = build.readyAt
  if (build.kind === 'stand') {
    const index = config.stadium.stands.findIndex(stand => stand.id === build.id)
    if (index < 0)
      return state
    const before = stadiumRate(state.idle, config)
    const stands = config.stadium.stands.map((_, place) => (place === index ? build.level : state.idle.stands[place] ?? 0))
    const after = stadiumRate({ stands }, config)
    const cap = (state.idle.hasPass ? config.stadium.capHoursWithPass : config.stadium.capHours) * HOUR
    const filled = Math.min(Math.max(0, at - state.idle.stadiumCollectedAt), cap)
    const collectedAt = at - Math.floor((filled * before) / after)
    return { ...state, idle: { ...state.idle, stands, stadiumLevel: 1 + stands.reduce((sum, value) => sum + value, 0), stadiumCollectedAt: collectedAt } }
  }
  const missing = energyMissing(state, config, at)
  const next: ClubState = { ...state, grounds: { ...state.grounds, levels: { ...state.grounds.levels, [build.id]: build.level } } }
  if (build.id !== 'physio' || missing === 0)
    return next
  return { ...next, energy: { ...next.energy, fullAt: at + missing * regenMs(next, config) } }
}

/** Finishes the build under way if its time has come. Part of `syncClub`, so every request sees it done. */
export function settleBuild(state: ClubState, config: GameConfig, now: number): { state: ClubState, built: Build | null } {
  const build = state.grounds.build
  if (!build || build.readyAt > now)
    return { state, built: null }
  const done = finishBuild(state, build, config)
  return { state: { ...done, grounds: { ...done.grounds, build: null } }, built: build }
}

/** Refuses a new build while one is under way: there is one build slot, for buildings and stands alike. */
export function checkBuildSlot(state: ClubState, config: GameConfig) {
  const build = state.grounds.build
  if (!build)
    return
  const name = build.kind === 'stand' ? config.stadium.stands.find(stand => stand.id === build.id)?.name : buildingOf(build.id, config)?.name
  throw new GameRuleError('building', `The ${name ?? 'build'} is still going up. One build at a time.`)
}

/** Starts a build: done at once when it takes no time, or put in the slot until `readyAt`. */
export function startBuild(state: ClubState, build: Omit<Build, 'readyAt'>, minutes: number, config: GameConfig, now: number): ClubState {
  if (minutes <= 0)
    return finishBuild(state, { ...build, readyAt: now }, config)
  return { ...state, grounds: { ...state.grounds, build: { ...build, readyAt: now + minutes * MINUTE } } }
}

/** Builds a building of the grounds up one level, once its plot is open, for its price, in the one build slot. */
export function buildGround(ctx: FlowContext, id: string, seenLevel?: number): FlowResult<{ id: GroundId, level: number, cost: number, readyAt: number }> {
  const { state, config, now } = ctx
  const building = (GROUND_IDS as readonly string[]).includes(id) ? openBuildings(config).find(entry => entry.id === id) ?? null : null
  if (!building)
    throw new GameRuleError('ground', 'There is no such building.')
  if (state.league.tier < building.unlockTier)
    throw new GameRuleError('locked', `The ${building.name} opens later in the league.`)
  const next = nextGroundLevel(state, building.id, config)
  if (!next)
    throw new GameRuleError('max-level', `The ${building.name} is built in full.`)
  checkSeen(next.level, seenLevel, `The ${building.name} has been built up since. Here it is now.`)
  checkBuildSlot(state, config)
  // The stadium's pile counts, collected first, as it does for a stand.
  const paid = payWithPile(state, next.cost, config, now)
  if (!paid)
    throw new GameRuleError('coins', `The next level costs ${next.cost.toLocaleString('en-GB')} coins.`)
  const built = startBuild(paid.state, { kind: 'ground', id: building.id, level: next.level }, next.buildMinutes, config, now)
  return {
    state: built,
    ledger: [...paid.ledger, { currency: 'coins', amount: -next.cost, reason: 'ground', ref: `${building.id}:${next.level}` }],
    extra: { id: building.id, level: next.level, cost: next.cost, readyAt: now + next.buildMinutes * MINUTE },
  }
}
