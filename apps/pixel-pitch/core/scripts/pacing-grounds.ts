import type { FlowContext, GameConfig, OwnedCard, Player } from '../src'
import type { Sim } from './pacing-sim'
import { academyOffer, academyReady, buildGround, collectTraining, nextGroundLevel, openBuildings, pickAcademy, startTraining, trainingCost, trainingGround } from '../src'
import { apply, attempt } from './pacing-sim'

/**
 * The club's grounds, for a simulated player: the cheapest building level going (with twice its price in the bank, as
 * for the stands, and the build slot free), training sessions collected and refilled with the line-up's cheapest
 * player to train, and the academy's best player signed when an intake is in.
 */
export function tendGrounds(sim: Sim, ctx: () => FlowContext, players: (id: string) => Player | undefined, config: GameConfig, tactics = true): Sim {
  let current = sim
  const at = () => ({ ...ctx(), state: current.state, cards: current.cards })

  const options = openBuildings(config)
    .filter(building => (tactics || building.id !== 'tactics') && current.state.league.tier >= building.unlockTier)
    .map(building => ({ id: building.id, next: nextGroundLevel(current.state, building.id, config) }))
    .filter(option => option.next !== null)
    .sort((a, b) => a.next!.cost - b.next!.cost)
  if (options[0] && !current.state.grounds.build && current.state.coins >= options[0].next!.cost * 2) {
    const built = attempt(() => buildGround(at(), options[0].id))
    if (built)
      current = apply(current, built)
  }

  if (current.state.grounds.training.some(session => session.readyAt <= at().now)) {
    const collected = attempt(() => collectTraining(at()))
    if (collected)
      current = apply(current, collected)
  }
  const ground = trainingGround(current.state, config)
  for (let guard = 0; guard < ground.slots && current.state.grounds.training.length < ground.slots; guard++) {
    const training = new Set(current.state.grounds.training.map(session => session.cardId))
    const next = current.state.lineup
      .map(id => current.cards.find(card => card.id === id))
      .filter((card): card is OwnedCard => card !== undefined && !training.has(card.id))
      .map(card => ({ card, cost: trainingCost(card, players(card.playerId)!, config) }))
      .filter(option => 'cost' in option.cost)
      .sort((a, b) => ('cost' in a.cost ? a.cost.cost : 0) - ('cost' in b.cost ? b.cost.cost : 0))[0]
    const started = next ? attempt(() => startTraining(at(), next.card.id)) : null
    if (!started)
      break
    current = apply(current, started)
  }

  if (academyReady(current.state, config, at().now)) {
    const offer = academyOffer(current.state, current.cards, at().clubId, at().catalogue, config)
    const best = [...offer].sort((a, b) => b.rating - a.rating)[0]
    const picked = best ? attempt(() => pickAcademy(at(), best.id)) : null
    if (picked)
      current = apply(current, picked)
  }
  return current
}

/** Each building's level, for the daily track. */
export function groundLevels(sim: Sim, config: GameConfig): Record<string, number> {
  return Object.fromEntries(config.grounds.buildings.map(building => [building.id, sim.state.grounds.levels[building.id] ?? 0]))
}
