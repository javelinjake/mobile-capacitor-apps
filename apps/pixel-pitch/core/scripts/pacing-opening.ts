/**
 * The first session, played through the real rules: a new club kicks off its league matches itself (free in the
 * opening run), opening packs and setting its line-up between them, until it goes up or the run ends. Reports how many
 * matches and minutes the first promotion takes, and how many clubs reach it inside the run. A paying profile then
 * brings the next matches forward with gems. Part of `pnpm pacing`; on its own:
 *
 *   pnpm --filter @ld/pixel-pitch-core exec tsx scripts/pacing-opening.ts [clubs=40]
 */
import type { GameConfig, PoolPlayer } from '../src'
import type { Sim } from './pacing-sim'
import process from 'node:process'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { autoPick, DEFAULT_CONFIG, FOOTBALLERS, foundClub, kickOffNow, kickoffPrice, openPack, setLineup, syncClub, toFielded, withTeams } from '../src'
import { decide, merge } from './pacing'
import { pacingHooks } from './pacing-hooks'
import { apply, attempt, makeContext } from './pacing-sim'

const MINUTE = 60_000

interface OpeningProfile {
  name: string
  /** Share of live moments scored. */
  skill: number
  /** Minutes between kick-offs: watching the match and doing the things around it. */
  minutesPerMatch: number
  /** Brings matches forward with gems after the run, as often as allowed, until promoted (within `days`). */
  buysKickoffs: boolean
}

const PROFILES: OpeningProfile[] = [
  { name: 'quick (skips matches, misses moments)', skill: 0.2, minutesPerMatch: 1.5, buysKickoffs: false },
  { name: 'average', skill: 0.5, minutesPerMatch: 3, buysKickoffs: false },
  { name: 'skilled, watches every match', skill: 0.8, minutesPerMatch: 5, buysKickoffs: false },
  { name: 'pays gems to kick off after the run', skill: 0.5, minutesPerMatch: 3, buysKickoffs: true },
]

export interface OpeningRun {
  promotedAtMatch: number | null
  /** Minutes from founding to the first promotion, while kicking off. */
  minutes: number | null
  insideRun: boolean
  gemsOnKickoffs: number
}

export function playOpening(profile: OpeningProfile, clubId: number, config: GameConfig): OpeningRun {
  const catalogue = withTeams(FOOTBALLERS, config)
  const byId = new Map(catalogue.map(player => [player.id, player]))
  const players = (id: string) => byId.get(id)
  const start = Date.UTC(2026, 0, 5, 18)
  const rng = createRng(hashSeed('opening', profile.name, clubId))
  const founded = foundClub({ clubId, now: start, config, catalogue, players })
  let sim: Sim = apply({ state: founded.state, cards: founded.cards, nextId: 1, spent: 0 }, { state: founded.state, cards: founded.cards })
  const hooks = pacingHooks(config)
  let now = start
  let gems = 0
  const ctx = () => makeContext(sim, config, catalogue, players, clubId, now)
  const tidy = () => {
    for (let guard = 0; guard < 10; guard++) {
      const source = sim.state.starPacks > 0 ? 'star' : sim.state.idle.shelfPacks > 0 ? 'shelf' : null
      const opened = source ? attempt(() => openPack(ctx(), source)) : null
      if (!opened)
        break
      sim = decide(apply(sim, opened), ctx, config, players)
    }
    const pool: PoolPlayer[] = sim.cards.map(card => ({ id: card.id, ...toFielded(card, players(card.playerId)!, config) }))
    const ids = autoPick(sim.state.formation, pool, config).ids
    const picked = attempt(() => setLineup(sim.state, sim.state.formation, Array.from({ length: 5 }, (_, slot) => ids[slot] ?? null), sim.cards))
    if (picked)
      sim = { ...sim, state: picked }
  }

  // Kick off while it is free (or, for the paying profile, while gems and the day allow), for at most two weeks.
  for (let guard = 0; guard < 400 && sim.state.league.tier === 1; guard++) {
    now += profile.minutesPerMatch * MINUTE
    const synced = syncClub({ state: sim.state, cards: sim.cards, players, clubId, config, now })
    sim = hooks.afterSync({ ...sim, state: synced.state }, synced.fixtures, { name: profile.name, visits: [], warmupGold: 0, skill: profile.skill }, rng, ctx)
    if (sim.state.league.tier > 1)
      break
    tidy()
    const price = kickoffPrice(sim.state, config, now)
    if (!price.free && (!profile.buysKickoffs || price.left < 1 || sim.state.idle.gems < price.gems)) {
      // Waits for the timer (a paying player comes back the next morning).
      if (!profile.buysKickoffs || now - start > 14 * 24 * 60 * MINUTE)
        break
      now = Math.max(now, sim.state.league.nextKickoffAt - profile.minutesPerMatch * MINUTE)
      continue
    }
    const kicked = attempt(() => kickOffNow(ctx()))
    if (!kicked)
      break
    gems += kicked.extra!.gems
    sim = apply(sim, kicked)
  }
  const promoted = sim.state.league.tier > 1
  const atMatch = promoted ? (sim.state.league.rampFrom ?? sim.state.league.fixtureNo) : null
  return { promotedAtMatch: atMatch, minutes: promoted ? (now - start) / MINUTE : null, insideRun: promoted && atMatch! <= config.league.openingRun.maxMatches, gemsOnKickoffs: gems }
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : Number.NaN
}

export function openingReport(config: GameConfig, clubs: number) {
  const lines = [`### The opening run (${clubs} clubs a profile, run of ${config.league.openingRun.maxMatches}, gate ${config.league.promotionPoints[0]})`, '', '| Profile | Promoted inside the run | Matches to go up | Minutes of play to go up | Gems on kick-offs |', '| --- | --- | --- | --- | --- |']
  for (const profile of PROFILES) {
    const runs = Array.from({ length: clubs }, (_, index) => playOpening(profile, 9000 + index, config))
    const up = runs.filter(run => run.promotedAtMatch !== null)
    const inside = runs.filter(run => run.insideRun)
    lines.push(`| ${profile.name} | ${inside.length}/${clubs} | ${median(up.map(run => run.promotedAtMatch!))} | ${Math.round(median(inside.map(run => run.minutes!)))} | ${Math.round(median(runs.map(run => run.gemsOnKickoffs)))} |`)
  }
  return lines.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const clubs = Number(process.argv[2] ?? 40)
  const config = process.env.PACING_CONFIG ? merge(DEFAULT_CONFIG, JSON.parse(process.env.PACING_CONFIG)) : DEFAULT_CONFIG
  console.log(openingReport(config, clubs))
}
