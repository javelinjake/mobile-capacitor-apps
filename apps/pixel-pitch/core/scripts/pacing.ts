/**
 * Pacing simulation: plays clubs through the real rules for weeks of game time and reports how many days each one
 * takes to reach every league. Run it after changing league, pack or economy numbers:
 *
 *   pnpm --filter @ld/pixel-pitch-core pacing [days] [clubs]
 *
 * Each profile is a way of playing. They all open every pack, sign the useful players and sell the rest, merge
 * copies, field the best lineup, upgrade the stadium and train the lineup with spare coins. What differs is how often
 * they look in and what skill they bring (warm-ups, Big Chances, live moments).
 */
import type { FixtureResult, FlowContext, GameConfig, OwnedCard, Player, PoolPlayer } from '../src'
import type { LegacyHabits } from './pacing-legacy-sim'
import type { Sim } from './pacing-sim'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { applyAdReward, autoPick, benchLimit, canUpgrade, cardRating, claimAll, decidePack, DEFAULT_CONFIG, FOOTBALLERS, foundClub, lineupForMatch, openPack, planSignings, scoreLineup, sellCard, setLineup, syncClub, toFielded, trainInClub, trainingCost, upgradeInClub, upgradeStadium, withTeams } from '../src'
import { buyPositionPacks, buyShownPack, buyWithCoins, playAllComersCup, playArcade } from './pacing-buys'
import { gauntletTrack, playGauntlet } from './pacing-gauntlet'
import { groundLevels, tendGrounds } from './pacing-grounds'
import { pacingHooks } from './pacing-hooks'
import { spendOnLegacy } from './pacing-legacy-sim'
import { apply, attempt, makeContext } from './pacing-sim'

export type { Sim } from './pacing-sim'

const HOUR = 60 * 60_000
const DAY = 24 * HOUR

export interface Profile {
  name: string
  /** Hours of the day the player looks in. */
  visits: number[]
  /** Share of warm-ups that come out gold (the rest green). 0 never warms up. */
  warmupGold: number
  /** Share of Big Chances and live moments the player scores. 0 never plays them. */
  skill: number
  /** Takes every rewarded ad it is offered: the stadium doubled and a pack now, as often as the caps allow. */
  ads?: boolean
  /** The Gauntlet ladders it auto-plays on each visit until stuck: none, Mixed only, or all three. */
  gauntlet?: 'mixed' | 'all'
  /** Takes the Gauntlet's moments (`skill` of them scored); otherwise lets every one go. */
  gauntletMoments?: boolean
  /** What it does with Player Requests and club projects (`pacing-legacy`). */
  legacy?: LegacyHabits
}

export const PROFILES: Profile[] = [
  { name: 'idle only (2 visits a day, never plays)', visits: [9, 21], warmupGold: 0, skill: 0 },
  { name: 'casual (3 visits, average skill)', visits: [8, 13, 21], warmupGold: 0.3, skill: 0.5, gauntlet: 'mixed' },
  { name: 'casual who watches every ad', visits: [8, 13, 21], warmupGold: 0.3, skill: 0.5, ads: true, gauntlet: 'mixed' },
  { name: 'engaged and skilled (6 visits)', visits: [7, 10, 13, 16, 19, 22], warmupGold: 0.8, skill: 0.8, gauntlet: 'all', gauntletMoments: true },
]

/** What a run can record at the end of each day, for other simulations (the crews') to build on. */
export interface DayTrack {
  day: number
  /** The line-up score matches are played at: chemistry and album included. */
  lineupScore: number
  tier: number
  coins: number
  /** The line-up's card ratings at the end of the day. */
  ratings: number[]
  /** Coins earned that day, from everything, before spending. */
  coinsEarned: number
  tokens: number
  packsOpened: number
  /** Stand levels built so far. */
  standLevels: number
  /** Each building of the grounds, its level. */
  groundLevels: Record<string, number>
  /** Every line-up card at the top star. */
  lineupMaxStars: boolean
  /** Player Requests made, club projects built, and coins put into projects, so far. */
  requests: number
  projectsBuilt: number
  projectCoins: number
  /** A club project is being built at the end of the day. */
  projectUnderWay: boolean
  /** Each Gauntlet ladder's best rung this week, at the end of the day. */
  gauntletRungs: Record<'mixed' | 'nations' | 'clubs', number>
  /** Coins the Gauntlet has paid, and its matches, since the club was founded. */
  gauntletCoins: number
  gauntletMatches: number
  nationsOpen: boolean
  clubsOpen: boolean
}

/** What a run can show of the club itself as it goes, for simulations that weigh the save (`save-growth`). */
export interface SimWatch {
  /** Each visit's league matches, as the server would store them. */
  fixtures?: (fixtures: FixtureResult[]) => void
  /** The club at the end of each day. */
  day?: (day: number, sim: Sim) => void
}

export function simulate(profile: Profile, clubId: number, days: number, config: GameConfig = DEFAULT_CONFIG, track?: (entry: DayTrack) => void, watch?: SimWatch) {
  const catalogue = withTeams(FOOTBALLERS, config)
  const byId = new Map(catalogue.map(player => [player.id, player]))
  const players = (id: string) => byId.get(id)
  const start = Date.UTC(2026, 0, 5, 8)
  const rng = createRng(hashSeed('pacing', profile.name, clubId))
  const founded = foundClub({ clubId, now: start, config, catalogue, players })
  let sim: Sim = { state: founded.state, cards: founded.cards, nextId: 1, spent: 0 }
  sim = apply(sim, { state: founded.state, cards: founded.cards })
  const reachedAt: Record<number, number> = { 1: 0 }
  const hooks = pacingHooks(config)
  const daily: DayTrack[] = []
  let yesterday = { coins: sim.state.coins, spent: 0 }

  for (let day = 0; day < days; day++) {
    for (const hour of profile.visits) {
      const now = start - 8 * HOUR + day * DAY + hour * HOUR
      if (now < start)
        continue
      const ctx = () => makeContext(sim, config, catalogue, players, clubId, now)
      const synced = syncClub({ state: sim.state, cards: sim.cards, players, clubId, config, now })
      sim = { ...sim, state: synced.state }
      watch?.fixtures?.(synced.fixtures)
      for (const fixture of synced.fixtures) {
        if (fixture.promotedTo && reachedAt[fixture.promotedTo] === undefined)
          reachedAt[fixture.promotedTo] = (fixture.kickoffAt - start) / DAY
      }
      sim = hooks.afterSync(sim, synced.fixtures, profile, rng, ctx)
      // A Big Chance can promote too.
      for (let tier = 2; tier <= sim.state.league.tier; tier++) {
        if (reachedAt[tier] === undefined)
          reachedAt[tier] = (now - start) / DAY
      }

      const claimed = attempt(() => claimAll(ctx()))
      if (claimed)
        sim = apply(sim, claimed)

      // Rewarded ads, for a player who takes every one: the collection just made doubled, and a pack on the shelf.
      if (profile.ads) {
        for (const reward of ['stadium', 'pack'] as const) {
          const watched = attempt(() => applyAdReward(ctx(), reward))
          if (watched)
            sim = apply(sim, watched)
        }
      }

      // The arcade with the energy there is, then Position packs with the tokens it pays.
      sim = playArcade(sim, ctx, profile, rng, config)
      sim = buyPositionPacks(sim, ctx, opened => decide(opened, ctx, config, players), players, config)

      // Packs: shelf, Star packs, then coin packs while there are coins to spare.
      for (let guard = 0; guard < 40; guard++) {
        const source = sim.state.starPacks > 0 ? 'star' : sim.state.idle.shelfPacks > 0 ? 'shelf' : null
        const opened = source ? attempt(() => openPack(ctx(), source)) : (sim.state.coins > config.shelf.extraPackCoins * 2 ? attempt(() => buyShownPack(ctx())) : null)
        if (!opened)
          break
        sim = apply(sim, opened)
        sim = decide(sim, ctx, config, players)
      }

      for (const card of sim.cards.filter(entry => canUpgrade(entry, config))) {
        const merged = attempt(() => upgradeInClub(sim.state, sim.cards, card.id, config))
        if (merged)
          sim = apply(sim, merged)
      }

      const pool: PoolPlayer[] = sim.cards.map(card => ({ id: card.id, ...toFielded(card, players(card.playerId)!, config) }))
      const picked = attempt(() => setLineup(sim.state, sim.state.formation, padLineup(autoPick(sim.state.formation, pool, config).ids), sim.cards))
      if (picked)
        sim = { ...sim, state: picked }

      const upgraded = attempt(() => upgradeStadium(ctx()))
      if (upgraded)
        sim = apply(sim, upgraded)
      // The grounds: a building level when the slot is free, training sessions, the academy's intake.
      sim = tendGrounds(sim, ctx, players, config, profile.gauntlet !== undefined)

      // What the coins left over buy: a Pro pack and the transfer list (see `buyWithCoins`).
      sim = buyWithCoins(sim, ctx, opened => decide(opened, ctx, config, players), config, profile.legacy?.choosy ? players : undefined)
      // Player Requests and club projects, for a profile that uses them.
      sim = spendOnLegacy(sim, ctx, profile.legacy, players, config)
      // The All-Comers Cup: the fee, two ties a day, the reward.
      sim = playAllComersCup(sim, ctx, profile, config)
      // The Gauntlet: each ladder the profile plays, until stuck.
      sim = playGauntlet(sim, ctx, profile, rng, config, day)

      // Train the lineup, cheapest first.
      for (let guard = 0; guard < 30; guard++) {
        const options = sim.state.lineup
          .map(id => sim.cards.find(card => card.id === id))
          .filter((card): card is OwnedCard => card !== undefined)
          .map(card => ({ card, next: trainingCost(card, players(card.playerId)!, config) }))
          .filter(option => 'cost' in option.next && option.next.cost <= sim.state.coins)
          .sort((a, b) => ('cost' in a.next ? a.next.cost : 0) - ('cost' in b.next ? b.next.cost : 0))
        const trained = options[0] ? attempt(() => trainInClub(sim.state, sim.cards, options[0].card.id, players, config)) : null
        if (!trained)
          break
        sim = apply(sim, trained)
      }

      if (profile.warmupGold > 0 && sim.state.warmupTriedFor !== sim.state.league.fixtureNo) {
        const bonus = rng.next() < profile.warmupGold ? config.match.warmupGold : config.match.warmupGreen
        sim = { ...sim, state: { ...sim.state, warmupTriedFor: sim.state.league.fixtureNo, league: { ...sim.state.league, warmupBonus: bonus } } }
      }
    }
    const lineup = lineupForMatch(sim.state, sim.cards, players, config)
    const lineupScore = scoreLineup(lineup.formation, lineup.players, config, lineup.bonus).exact
    const entry: DayTrack = {
      day,
      lineupScore,
      tier: sim.state.league.tier,
      coins: sim.state.coins,
      ratings: lineupRatings(sim, players, config),
      // What the wallet gained, with what was spent from it put back.
      coinsEarned: sim.state.coins - yesterday.coins + (sim.spent - yesterday.spent),
      tokens: sim.state.tokens,
      packsOpened: sim.state.packsOpened,
      standLevels: sim.state.idle.stands.reduce((sum, value) => sum + value, 0),
      groundLevels: groundLevels(sim, config),
      lineupMaxStars: sim.state.lineup.every(id => (sim.cards.find(card => card.id === id)?.stars ?? 0) >= config.cards.maxStars),
      requests: sim.requests ?? 0,
      projectsBuilt: sim.state.projects.done.length,
      projectCoins: sim.projectCoins ?? 0,
      projectUnderWay: sim.state.projects.build !== null,
      // Read at 22:00 UTC: still the same UK day in summer, after the last visit.
      ...gauntletTrack(sim, makeContext(sim, config, catalogue, players, clubId, start - 8 * HOUR + (day + 1) * DAY - 2 * HOUR), config),
    }
    yesterday = { coins: sim.state.coins, spent: sim.spent }
    daily.push(entry)
    track?.(entry)
    watch?.day?.(day, sim)
  }
  const cupsWon = sim.state.trophies.filter(trophy => trophy.cup).length
  return { reachedAt, tier: sim.state.league.tier, lineup: averageLineup(sim, players, config), cards: sim.cards.length, days: daily, cupsWon, allComersWins: sim.allComersWins ?? [] }
}

function padLineup(ids: string[]) {
  return Array.from({ length: 5 }, (_, slot) => ids[slot] ?? null)
}

function lineupRatings(sim: Sim, players: (id: string) => Player | undefined, config: GameConfig) {
  return sim.state.lineup.map(id => sim.cards.find(card => card.id === id)).filter((card): card is OwnedCard => !!card).map(card => cardRating(card, players(card.playerId)!, config))
}

function averageLineup(sim: Sim, players: (id: string) => Player | undefined, config: GameConfig) {
  const ratings = lineupRatings(sim, players, config)
  return Math.round(ratings.reduce((sum, rating) => sum + rating, 0) / Math.max(1, ratings.length))
}

/** Signs every copy (they stack, for free) and any new player better than the worst on the bench; sells the rest. */
export function decide(sim: Sim, ctx: () => FlowContext, config: GameConfig, players: (id: string) => Player | undefined): Sim {
  const pending = sim.state.pendingPack
  if (!pending)
    return sim
  const owned = new Set(sim.cards.map(card => card.playerId))
  const rating = (card: OwnedCard) => cardRating(card, players(card.playerId)!, config)
  const bench = () => sim.cards.filter(card => !sim.state.lineup.includes(card.id)).sort((a, b) => rating(a) - rating(b))
  const plan = (choices: Array<'sign' | 'sell'>) => planSignings(sim.cards, sim.state.lineup, pending.playerIds, choices, benchLimit(sim.state, config))
  const wanted = pending.playerIds.map((id): 'sign' | 'sell' => {
    const player = players(id)!
    const worst = bench()[0]
    return owned.has(id) || !worst || player.rating > rating(worst) || plan(['sign', 'sign', 'sign']).fits ? 'sign' : 'sell'
  })
  // Make room by selling the weakest bench players that have no copies banked.
  for (let guard = 0; guard < 3 && !plan(wanted).fits; guard++) {
    const victim = bench().find(card => card.copies === 0) ?? bench()[0]
    const sold = victim ? attempt(() => sellCard(sim.state, sim.cards, victim.id, players, config)) : null
    if (!sold)
      break
    sim = apply(sim, sold)
  }
  const fits = plan(wanted).fits
  const decisions = wanted.map((want, index) => (fits || owned.has(pending.playerIds[index]) ? want : 'sell'))
  // From this squad, after the sales above: the caller's context still holds the squad from before them, which would
  // have no room and sell every new player, so the simulated lineup never grew.
  const here = () => ({ ...ctx(), state: sim.state, cards: sim.cards })
  const seen = (choice: typeof decisions) => ({ packNo: pending.no, playerIds: pending.playerIds, decisions: choice })
  const decided = attempt(() => decidePack(here(), seen(decisions))) ?? attempt(() => decidePack(here(), seen(decisions.map(() => 'sell'))))
  return decided ? apply(sim, decided) : sim
}

/** Merges `patch` into `base`, objects key by key, anything else replaced. */
export function merge<T>(base: T, patch: unknown): T {
  if (typeof patch !== 'object' || patch === null || Array.isArray(patch) || typeof base !== 'object' || base === null)
    return patch as T
  const out = { ...base } as Record<string, unknown>
  for (const [key, value] of Object.entries(patch))
    out[key] = merge(out[key], value)
  return out as T
}
