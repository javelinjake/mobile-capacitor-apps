import type { GameConfig } from './config'
import type { Building, GroundId, GroundLevel } from './config-grounds'

/** A build under way: a building's or a stand's next level, finished at `readyAt` on the server's clock. */
export interface Build {
  kind: 'ground' | 'stand'
  /** The building (`GroundId`) or the stand (`stadium.stands` id). */
  id: string
  level: number
  readyAt: number
}

/** A player in a training-ground session, +1 trained when it ends at `readyAt` and is collected. */
export interface TrainingSession {
  cardId: string
  readyAt: number
}

/** The youth academy: how many intakes the club has picked from (the seed of the next) and when the next is ready. */
export interface AcademyState {
  picks: number
  nextAt: number
}

/** The club's grounds: each building's level (0 or absent for not built), the build slot, training and the academy. */
export interface GroundsState {
  levels: Partial<Record<GroundId, number>>
  build: Build | null
  training: TrainingSession[]
  academy: AcademyState
}

export const newGroundsState = (): GroundsState => ({ levels: {}, build: null, training: [], academy: { picks: 0, nextAt: 0 } })

interface GroundsClub { grounds?: GroundsState }
type GroundsConfig = Partial<Pick<GameConfig, 'grounds'>>

/**
 * The buildings a club can see and build. The Tactics Room only does anything in the Gauntlet, so it stays off the
 * grounds while the Gauntlet is switched off.
 */
export function openBuildings(config: Pick<GameConfig, 'grounds'> & Partial<Pick<GameConfig, 'gauntlet'>>): Building[] {
  return config.grounds.buildings.filter(building => building.id !== 'tactics' || config.gauntlet?.enabled === true)
}

/** The Tactics Room's Gauntlet strength now: 0.04 is +4%. */
export function tacticsBoost(state: GroundsClub, config: GroundsConfig): number {
  return groundEffect(state, 'tactics', config)?.gauntletBoost ?? 0
}

export function buildingOf(id: string, config: GroundsConfig): Building | null {
  return config.grounds?.buildings.find(building => building.id === id) ?? null
}

/** A building's level now: settled builds only (see `settleBuild`). */
export function groundLevel(state: GroundsClub, id: GroundId): number {
  return state.grounds?.levels[id] ?? 0
}

/**
 * A building's level at a moment: the settled level, or the level under way if its build was done by then. For rules
 * that look back (a match played late in a catch-up uses the office as it was at kick-off).
 */
export function groundLevelAt(state: GroundsClub, id: GroundId, at: number): number {
  const build = state.grounds?.build
  if (build?.kind === 'ground' && build.id === id && build.readyAt <= at)
    return build.level
  return groundLevel(state, id)
}

/** What a building does at its level now, or null when it is not built (or not in this config). */
export function groundEffect(state: GroundsClub, id: GroundId, config: GroundsConfig): GroundLevel | null {
  const level = groundLevel(state, id)
  return level > 0 ? buildingOf(id, config)?.levels[level - 1] ?? null : null
}

/** A building's next level, its price and how long it takes, or null when it is built in full. */
export function nextGroundLevel(state: GroundsClub, id: GroundId, config: GroundsConfig): ({ level: number } & GroundLevel) | null {
  const building = buildingOf(id, config)
  const built = groundLevel(state, id)
  if (!building || built >= building.levels.length)
    return null
  return { level: built + 1, ...building.levels[built] }
}

/** The manager's office assistant's warm-up for a league match kicking off at `at`. */
export function assistantWarmup(state: GroundsClub, config: GroundsConfig, at: number): number {
  const level = groundLevelAt(state, 'office', at)
  return level > 0 ? buildingOf('office', config)?.levels[level - 1]?.warmup ?? 0 : 0
}

/** The warm-up a league match kicking off at `at` plays with: the player's own or the assistant's, the bigger. */
export function matchWarmup(state: GroundsClub & { league: { warmupBonus: number } }, config: GroundsConfig, at: number): number {
  return Math.max(state.league.warmupBonus, assistantWarmup(state, config, at))
}
