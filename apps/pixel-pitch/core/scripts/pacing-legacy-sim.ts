import type { FlowContext, GameConfig, OwnedCard, Player, PlayerRequest } from '../src'
import type { Sim } from './pacing-sim'
import { albumSets, buyRequest, copiesToUpgrade, dayIndex, nextEdition, projectHonours, projectPrice, projectsOpen, requestBlock, requestMatches, startProject } from '../src'
import { apply, attempt } from './pacing-sim'

/**
 * What a simulated manager does with the late-game features (Player Requests and club projects), on top of a pacing
 * profile. Each runs after the stands, the grounds and the transfer list have had their turn on a visit, so it never
 * holds up a stand.
 */
export interface LegacyHabits {
  /** Asks for a copy of the line-up footballer closest to their next star, or for album players still missing. */
  requests?: 'duplicates' | 'collector'
  /** Builds the cheapest project going with spare coins, or saves for the dearest one it can commemorate with. */
  projects?: 'spare' | 'save'
  /** Turns down transfer-list players who would not make the line-up and are not copies. */
  choosy?: boolean
}

/** Keeps this many times a purchase's price in hand before making it: a manager does not spend their last coin. */
const SPARE = 2

function request(sim: Sim, at: () => FlowContext, habit: 'duplicates' | 'collector', config: GameConfig): Sim {
  if (requestBlock(at()))
    return sim
  const asks: PlayerRequest[] = []
  if (habit === 'duplicates') {
    const lineup = sim.state.lineup.map(id => sim.cards.find(card => card.id === id)).filter((card): card is OwnedCard => card !== undefined && card.stars < config.cards.maxStars)
    lineup.sort((a, b) => (copiesToUpgrade(a.stars, config) - a.copies) - (copiesToUpgrade(b.stars, config) - b.copies))
    asks.push(...lineup.map(card => ({ kind: 'duplicate' as const, target: card.playerId })))
  }
  else {
    const collected = new Set(sim.state.album.collected)
    const sets = albumSets(at().catalogue, config)
      .map(set => ({ set, missing: set.playerIds.filter(id => !collected.has(id)).length }))
      .filter(entry => entry.missing > 0)
      .sort((a, b) => a.missing - b.missing || a.set.id.localeCompare(b.set.id))
    asks.push(...sets.map(entry => ({ kind: 'collection' as const, target: entry.set.id })))
  }
  for (const ask of asks) {
    const matches = requestMatches(ask, at())
    const cheapest = [...matches].sort((a, b) => a.price - b.price)[0]
    if (!cheapest || sim.state.coins < cheapest.price * SPARE)
      continue
    const bought = attempt(() => buyRequest(at(), { request: ask, playerId: cheapest.player.id, day: dayIndex(at().now, config), price: cheapest.price }))
    if (bought)
      return { ...apply(sim, bought), requests: (sim.requests ?? 0) + 1 }
  }
  return sim
}

function project(sim: Sim, at: () => FlowContext, habit: 'spare' | 'save', players: (id: string) => Player | undefined, config: GameConfig): Sim {
  if (!projectsOpen(sim.state, config) || sim.state.projects.build)
    return sim
  const options = config.matchday.projects.list
    .map(entry => ({ entry, honour: projectHonours(sim.state, entry, players, config)[0], cost: projectPrice(entry, nextEdition(sim.state, entry.id), config) }))
    .filter(option => option.honour !== undefined)
    .sort((a, b) => a.cost - b.cost)
  // Spare coins: the cheapest going, with a cushion left. Saving: only the dearest, once it can be paid in full.
  const choice = habit === 'spare' ? options.find(option => sim.state.coins >= option.cost * SPARE) : options.at(-1)
  if (!choice || sim.state.coins < choice.cost)
    return sim
  const started = attempt(() => startProject(at(), { projectId: choice.entry.id, honour: choice.honour!.ref, cost: choice.cost }))
  return started ? { ...apply(sim, started), projectCoins: (sim.projectCoins ?? 0) + choice.cost } : sim
}

/** A visit's turn at the late-game features, for a profile with these habits. */
export function spendOnLegacy(sim: Sim, ctx: () => FlowContext, habits: LegacyHabits | undefined, players: (id: string) => Player | undefined, config: GameConfig): Sim {
  if (!habits)
    return sim
  let current = sim
  const at = () => ({ ...ctx(), state: current.state, cards: current.cards })
  if (habits.requests)
    current = request(current, at, habits.requests, config)
  if (habits.projects)
    current = project(current, at, habits.projects, players, config)
  return current
}
