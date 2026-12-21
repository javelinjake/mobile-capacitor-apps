import type { OwnedCard } from './cards'
import type { Player } from './catalogue'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { FlowContext, FlowResult } from './flow'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { albumSets, recordCollected } from './album'
import { applySignings, benchLimit, planSignings } from './cards'
import { packPool } from './catalogue'
import { GameRuleError } from './errors'
import { NEW_CARD_PREFIX } from './flow-packs'
import { groundEffect } from './grounds'
import { RARITIES } from './positions'
import { recordProgress } from './progress'

const HOUR = 60 * 60_000
const OFFER_SIZE = 3

/** Whether the academy is built and its next intake has arrived. */
export function academyReady(state: ClubState, config: GameConfig, now: number): boolean {
  return groundEffect(state, 'academy', config) !== null && now >= state.grounds.academy.nextAt
}

/**
 * The academy's intake: three young players, drawn from the level's rarities and seeded by the club and how many
 * intakes it has picked from, so it can be shown before picking and asking again gives the same three. At the top
 * levels one of them may be a copy of a player the club already has (up to `copyMaxRarity`), towards a star. The pool
 * is sorted first, so the phone and the api agree whatever order the catalogue came in.
 */
export function academyOffer(state: ClubState, cards: readonly OwnedCard[], clubId: string | number, catalogue: readonly Player[], config: GameConfig): Player[] {
  const level = groundEffect(state, 'academy', config)
  if (!level || level.youth.length === 0)
    return []
  const rng = createRng(hashSeed(clubId, 'academy', state.grounds.academy.picks))
  const pool = [...packPool(catalogue, config)].sort((a, b) => a.id.localeCompare(b.id))
  const byRarity = new Map(level.youth.map(rarity => [rarity, pool.filter(player => player.rarity === rarity)]))

  // Sometimes one of the three is a copy of a player the club has, at or below the copy rarity. It goes last.
  const copyRoll = rng.fork('copy')
  let copy: Player | null = null
  if (copyRoll.next() < level.copyChance) {
    const top = RARITIES.indexOf(level.copyMaxRarity)
    const owned = new Set(cards.map(card => card.playerId))
    const copies = pool.filter(player => owned.has(player.id) && RARITIES.indexOf(player.rarity) <= top)
    copy = copies.length > 0 ? copyRoll.pick(copies) : null
  }

  const youth: Player[] = []
  const draws = rng.fork('youth')
  const wanted = copy ? OFFER_SIZE - 1 : OFFER_SIZE
  for (let tries = 0; youth.length < wanted && tries < 50; tries++) {
    const players = byRarity.get(draws.pick(level.youth)) ?? []
    if (players.length === 0)
      continue
    const player = draws.pick(players)
    if (player.id !== copy?.id && !youth.some(entry => entry.id === player.id))
      youth.push(player)
  }
  return copy ? [...youth, copy] : youth
}

/**
 * Takes one player from the academy's intake, free: they join the bench (or stack as a copy), and the next intake
 * comes `intakeHours` later on the server's clock.
 */
export function pickAcademy(ctx: FlowContext, playerId: string): FlowResult<{ player: Player, nextAt: number }> {
  const { state, config, clubId, catalogue, cards, now } = ctx
  const level = groundEffect(state, 'academy', config)
  if (!level)
    throw new GameRuleError('no-academy', 'Build the Youth Academy first.')
  if (now < state.grounds.academy.nextAt)
    throw new GameRuleError('academy-not-ready', 'The next intake is not in yet.')
  const player = academyOffer(state, cards, clubId, catalogue, config).find(entry => entry.id === playerId)
  if (!player)
    throw new GameRuleError('not-offered', 'That player is not in this intake.')
  const plan = planSignings(cards, state.lineup, [player.id], ['sign'], benchLimit(state, config))
  if (!plan.fits)
    throw new GameRuleError('bench-full', `Your bench holds ${benchLimit(state, config)} players. Sell one to make room.`)
  const nextAt = now + level.intakeHours * HOUR
  let next: ClubState = { ...state, grounds: { ...state.grounds, academy: { picks: state.grounds.academy.picks + 1, nextAt } } }
  next = recordProgress(recordCollected(next, [player.id], albumSets(catalogue, config)), 'signPlayers')
  return { state: next, cards: applySignings(cards, [player.id], plan.outcomes, () => `${NEW_CARD_PREFIX}academy`), source: 'pack', extra: { player, nextAt } }
}
