import type { Balance, ProjectId } from './balance'
import type { EconomyState } from './state'
import { PROJECT_IDS } from './balance'
import { gateLaps } from './settle'
import { freshRun, withField } from './state'

/** Team laps a move needs to pay `n` blueprints: n² times the Moving Day gate. */
export function awardLaps(state: EconomyState, balance: Balance, n: number): number {
  return gateLaps(state, balance, balance.gates.length - 1) * n * n
}

/** Blueprints moving house now would pay: the largest n up to the cap with laps ≥ n² × the Moving Day gate. */
export function award(state: EconomyState, balance: Balance): number {
  let n = 0
  while (n < balance.moving.maxAward && state.run.laps >= awardLaps(state, balance, n + 1))
    n++
  return n
}

export type MoveResult = { ok: true, state: EconomyState, award: number } | { ok: false, reason: 'too-early' | 'stale' }

/**
 * Moves house: pays the award, starts a fresh run with the next house's starting field. `expectedMove` is the move
 * count the player was shown, so a repeated or late tap never moves twice.
 */
export function moveHouse(state: EconomyState, balance: Balance, expectedMove: number): MoveResult {
  if (expectedMove !== state.moves)
    return { ok: false, reason: 'stale' }
  const blueprints = award(state, balance)
  if (blueprints === 0)
    return { ok: false, reason: 'too-early' }
  const moved: EconomyState = {
    ...state,
    moves: state.moves + 1,
    earned: state.earned + blueprints,
    bank: state.bank + blueprints,
    run: freshRun(),
  }
  return { ok: true, state: withField(moved, balance), award: blueprints }
}

export function isProjectId(id: unknown): id is ProjectId {
  return typeof id === 'string' && (PROJECT_IDS as readonly string[]).includes(id)
}

/** Blueprints the next rank of a project costs. */
export function projectPrice(state: EconomyState, balance: Balance, id: ProjectId): number {
  return balance.research[id].base + state.research[id]
}

export type ResearchResult = { ok: true, state: EconomyState } | { ok: false, reason: 'unknown' | 'capped' | 'insufficient' }

/** Spends blueprints on one rank of a project. Launch bays add their car at once. */
export function research(state: EconomyState, balance: Balance, id: ProjectId): ResearchResult {
  if (!isProjectId(id))
    return { ok: false, reason: 'unknown' }
  if (state.research[id] >= balance.research[id].cap)
    return { ok: false, reason: 'capped' }
  const price = projectPrice(state, balance, id)
  if (state.bank < price)
    return { ok: false, reason: 'insufficient' }
  const next: EconomyState = { ...state, bank: state.bank - price, research: { ...state.research, [id]: state.research[id] + 1 } }
  return { ok: true, state: withField(next, balance) }
}
