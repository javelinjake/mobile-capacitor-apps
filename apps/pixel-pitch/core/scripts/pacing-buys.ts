import type { AllComersRun, AnyTaps, Cabinet, FlowContext, GameConfig, OwnedCard, Player, Position } from '../src'
import type { Profile } from './pacing'
import type { Sim } from './pacing-sim'
import { allComersOpen, allComersSnapshot, allComersWeek, arcadePack, buyPack, buyProPack, buyTransfer, CABINETS, cardRating, claimAllComers, cupStrength, dayIndex, energyAt, enterAllComers, finishPlay, madeUpSide, newRun, packOffer, perfectTaps, playAllComersTie, playConfig, runDone, startPlay, tiesToday, transferOffer, transferPrice } from '../src'
import { apply, attempt } from './pacing-sim'

/** The players the phone would show for the next bought pack of this kind; a buy sends them back. */
export function shownOffer(ctx: FlowContext, kind: 'buy' | 'pro' | 'arcade', position?: Position): string[] {
  return packOffer(ctx.clubId, ctx.state, kind, dayIndex(ctx.now, ctx.config), ctx.catalogue, ctx.config, position).map(player => player.id)
}

/** Buys the extra pack on offer, as a player who has looked at it would. */
export const buyShownPack = (ctx: FlowContext) => buyPack(ctx, shownOffer(ctx, 'buy'))

/**
 * Plays the arcade with the energy there is. A play is played well `skill` of the time (perfect taps), and otherwise
 * not started: an average of what a player of that skill earns, without simulating every miss. Tokens are what the
 * arcade pays; they buy Position packs.
 */
export function playArcade(sim: Sim, ctx: () => FlowContext, profile: Profile, rng: { next: () => number }, config: GameConfig): Sim {
  if (profile.skill <= 0)
    return sim
  let current = sim
  for (let guard = 0; guard < 10 && energyAt(current.state, config, ctx().now) > 0; guard++) {
    if (rng.next() >= profile.skill)
      break
    const cabinet: Cabinet = CABINETS[Math.floor(rng.next() * CABINETS.length)]
    const at = { ...ctx(), state: current.state, cards: current.cards }
    const started = attempt(() => startPlay(at, cabinet, false))
    if (!started)
      break
    const ticket = started.state.ticket!
    const taps = perfectTaps(cabinet, ticket.seed, playConfig(config, ticket)) as AnyTaps
    // Finished a minute later, so the play took as long as its taps.
    const finished = attempt(() => finishPlay({ ...at, state: started.state, now: at.now + 60_000 }, cabinet, taps as never))
    current = apply(current, finished ?? started)
  }
  return current
}

/** The position of the weakest player in the line-up: where a Position pack helps most. */
function weakestPosition(sim: Sim, players: (id: string) => Player | undefined, config: GameConfig): Position {
  const starters = sim.state.lineup
    .map(id => sim.cards.find(card => card.id === id))
    .filter(card => card !== undefined)
    .map(card => ({ rating: cardRating(card, players(card.playerId)!, config), position: players(card.playerId)!.position }))
    .sort((a, b) => a.rating - b.rating)
  return starters[0]?.position ?? 'FWD'
}

/** Buys a Position pack whenever the tokens are there, for the line-up's weakest position, and signs or sells it. */
export function buyPositionPacks(sim: Sim, ctx: () => FlowContext, decide: (sim: Sim) => Sim, players: (id: string) => Player | undefined, config: GameConfig): Sim {
  let current = sim
  for (let guard = 0; guard < 5 && current.state.tokens >= config.cabinets.arcadePackTokens; guard++) {
    const at = { ...ctx(), state: current.state, cards: current.cards }
    const wanted = weakestPosition(current, players, config)
    const opened = attempt(() => arcadePack(at, wanted, shownOffer(at, 'arcade', wanted)))
    if (!opened)
      break
    current = decide(apply(current, opened))
  }
  return current
}

/**
 * The coin buys: a Pro pack whenever there are coins to spare, and from the transfer list the Stars and Legends (as
 * the weekly limit allows), and any Pro who is a copy of a card in the squad. Coins are kept for the stadium first:
 * a buy only happens with twice its price in the bank.
 */
export function buyWithCoins(sim: Sim, ctx: () => FlowContext, decide: (sim: Sim) => Sim, config: GameConfig, choosy?: (id: string) => Player | undefined): Sim {
  let current = sim
  const at = () => ({ ...ctx(), state: current.state, cards: current.cards })
  if (current.state.coins >= config.market.proPack.coins * 2) {
    const opened = attempt(() => buyProPack(at(), shownOffer(at(), 'pro')))
    if (opened)
      current = decide(apply(current, opened))
  }
  const offer = transferOffer(at().clubId, dayIndex(at().now, config), at().catalogue, config)
  const owned = new Set(current.cards.map(card => card.playerId))
  for (const player of offer) {
    // A choosy manager takes only copies and footballers who would make the line-up.
    const worst = choosy ? Math.min(...current.state.lineup.map(id => current.cards.find(card => card.id === id)).filter((card): card is OwnedCard => card !== undefined).map(card => cardRating(card, choosy(card.playerId)!, config))) : 0
    const wanted = choosy ? owned.has(player.id) || player.rating > worst : player.rarity !== 'pro' || owned.has(player.id)
    if (!wanted || current.state.coins < transferPrice(player, config) * 2)
      continue
    const bought = attempt(() => buyTransfer(at(), player.id))
    if (bought)
      current = apply(current, bought)
  }
  return current
}

/**
 * The All-Comers Cup, for a player who plays: last week's reward claimed, this week's cup entered when twice the fee
 * is in the bank, and its two ties a day played against made-up sides near the club's strength (the api's thin week).
 */
export function playAllComersCup(sim: Sim, ctx: () => FlowContext, profile: Profile, config: GameConfig): Sim {
  if (profile.skill <= 0)
    return sim
  let current = sim
  const at = () => ({ ...ctx(), state: current.state, cards: current.cards })
  const week = allComersWeek(at().now, config)
  const run = current.allComers
  if (run && !run.claimed && (runDone(run, config) || run.week < week)) {
    const claimed = attempt(() => claimAllComers(at(), run))
    current = { ...(claimed ? apply(current, claimed) : current), allComers: { ...run, claimed: true }, allComersWins: [...(current.allComersWins ?? []), run.wins] }
  }
  if (allComersOpen(current.state.league.tier, config) && current.allComers?.week !== week && current.state.coins >= config.cups.allComers.fee * 2) {
    const entered = attempt(() => enterAllComers(at()))
    if (entered)
      current = { ...apply(current, entered), allComers: newRun(week) }
  }
  for (let guard = 0; guard < 3; guard++) {
    const mine: AllComersRun | undefined = current.allComers
    const ours = allComersSnapshot(at())
    if (!mine || mine.week !== week || !ours || runDone(mine, config) || tiesToday(mine, at().now, config) >= config.cups.allComers.tiesPerDay)
      break
    const round = mine.ties.length + 1
    const played = attempt(() => playAllComersTie({ run: mine, cup: at(), opponent: madeUpSide(week, at().clubId, round, cupStrength(ours, config), config), seed: `sim:${week}:${round}:${String(at().clubId)}`, now: at().now }))
    if (!played)
      break
    current = { ...current, allComers: played.run }
  }
  return current
}
