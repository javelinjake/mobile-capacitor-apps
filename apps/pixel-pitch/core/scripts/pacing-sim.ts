import type { AllComersRun, ClubState, FlowContext, FlowResult, GameConfig, OwnedCard, Player } from '../src'
import type { GauntletSim } from './pacing-gauntlet'
import { NEW_CARD_PREFIX } from '../src'

/** One simulated club: its state and cards, the next card id, and what it has spent and earned so far. */
export interface Sim {
  state: ClubState
  cards: OwnedCard[]
  nextId: number
  /** Coins spent and earned since the club was founded: every fall and rise of the wallet through `apply`. */
  spent: number
  /** This or last week's All-Comers run: the api keeps it in `cup-entries`, the simulation here. */
  allComers?: AllComersRun
  /** Wins in each All-Comers run claimed so far. */
  allComersWins?: number[]
  /** The Gauntlet's ladders, and what they have paid. */
  gauntlet?: GauntletSim
  /** Player Requests made, and coins put into club projects, so far. */
  requests?: number
  projectCoins?: number
}

export function makeContext(sim: Sim, config: GameConfig, catalogue: Player[], players: (id: string) => Player | undefined, clubId: number, now: number): FlowContext {
  return { state: sim.state, cards: sim.cards, catalogue, players, config, clubId, now }
}

/** Takes a rule's result into the club, as the api does: new cards get ids, and coins spent are counted. */
export function apply(sim: Sim, result: Pick<FlowResult<unknown>, 'state' | 'cards'>): Sim {
  const spent = sim.spent + Math.max(0, sim.state.coins - result.state.coins)
  if (!result.cards)
    return { ...sim, state: result.state, spent }
  let nextId = sim.nextId
  const ids = new Map<string, string>()
  const cards = result.cards.map((card) => {
    if (!card.id.startsWith(NEW_CARD_PREFIX))
      return card
    const id = String(nextId++)
    ids.set(card.id, id)
    return { ...card, id }
  })
  const state = { ...result.state, lineup: result.state.lineup.map(id => (id ? ids.get(id) ?? id : null)) }
  return { ...sim, state, cards, nextId, spent }
}

/** Runs a rule, or gives null when the rules refuse it (no coins, nothing to collect): the simulation moves on. */
export function attempt<T>(run: () => T): T | null {
  try {
    return run()
  }
  catch {
    return null
  }
}
