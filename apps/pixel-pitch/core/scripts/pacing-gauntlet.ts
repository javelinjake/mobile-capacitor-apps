import type { FlowContext, GameConfig, GauntletLadderId, GauntletPick, GauntletRun } from '../src'
import type { Profile } from './pacing'
import type { Sim } from './pacing-sim'
import { finishGauntletMatch, gauntletBest, gauntletBestRung, gauntletLadderStatus, gauntletMomentConfig, gauntletOpen, gauntletOpponent, gauntletStuck, gauntletWeek, kickOffGauntlet, perfectTaps, startGauntletWeek } from '../src'
import { apply, attempt } from './pacing-sim'

/** What the simulation keeps of a club's Gauntlet: each ladder's run, last week's best, and the line-up it picked today. */
export interface GauntletSim {
  runs: Partial<Record<GauntletLadderId, GauntletRun>>
  lastBest: Partial<Record<GauntletLadderId, number>>
  picks: Partial<Record<GauntletLadderId, { day: number, pick: GauntletPick | null }>>
  /** Totals since the club was founded, for the daily track. */
  coins: number
  matches: number
  momentsTaken: number
}

export const newGauntletSim = (): GauntletSim => ({ runs: {}, lastBest: {}, picks: {}, coins: 0, matches: 0, momentsTaken: 0 })

/** The ladders a profile plays. */
export function laddersFor(profile: Profile): GauntletLadderId[] {
  return profile.gauntlet === 'all' ? ['mixed', 'nations', 'clubs'] : profile.gauntlet === 'mixed' ? ['mixed'] : []
}

const coinsIn = (ledger: ReadonlyArray<{ currency: string, amount: number }> | undefined) => (ledger ?? []).filter(entry => entry.currency === 'coins').reduce((sum, entry) => sum + entry.amount, 0)

/**
 * The Gauntlet on a visit: each ladder the profile plays, auto-played from where it stands until it is stuck (three
 * matches without a win), as the app's auto-play does. The best legal five is picked once a day against the rung's
 * opponent. Moments are taken `skill` of the time by a profile that plays them (played perfectly), and missed
 * otherwise. Each match takes `matchSeconds` and the line-up window, on a clock of the visit's own.
 */
export function playGauntlet(sim: Sim, ctx: () => FlowContext, profile: Profile, rng: { next: () => number }, config: GameConfig, day: number): Sim {
  const ladders = laddersFor(profile)
  if (ladders.length === 0 || !gauntletOpen(sim.state.league.tier, config))
    return sim
  let current = sim
  let gauntlet = current.gauntlet ?? newGauntletSim()
  let clock = ctx().now
  const at = () => ({ ...ctx(), state: current.state, cards: current.cards, now: clock })
  const step = (config.gauntlet.matchSeconds + config.gauntlet.lineupWindowSeconds) * 1000

  for (const ladder of ladders) {
    if (!gauntletLadderStatus(ladder, at()).open)
      continue
    const week = gauntletWeek(clock, config)
    let run = gauntlet.runs[ladder]
    if (!run || run.week !== week) {
      const lastBest = run && run.week === week - 1 ? gauntletBestRung(run) : 0
      const started = attempt(() => startGauntletWeek(at(), ladder, lastBest))
      if (!started)
        continue
      current = apply(current, started)
      gauntlet = { ...gauntlet, coins: gauntlet.coins + coinsIn(started.ledger), lastBest: { ...gauntlet.lastBest, [ladder]: lastBest } }
      run = started.extra!.run
    }
    // The best five, picked once a day; again when a player in it has been sold since.
    const owned = (pick: GauntletPick | null) => pick !== null && pick.lineup.every(id => id === null || current.cards.some(card => card.id === id))
    let picked = gauntlet.picks[ladder]
    if (!picked || picked.day !== day || !owned(picked.pick)) {
      picked = { day, pick: gauntletBest(at(), ladder, week, gauntletOpponent(week, ladder, run.rung, config)) }
      gauntlet = { ...gauntlet, picks: { ...gauntlet.picks, [ladder]: picked } }
    }
    const pick = picked.pick
    if (!pick)
      continue
    let winless = 0
    for (let guard = 0; guard < 200 && !gauntletStuck(winless, config); guard++) {
      const kicked = attempt(() => kickOffGauntlet(at(), run!, pick.formation, pick.lineup))
      if (!kicked)
        break
      current = apply(current, kicked)
      const { match } = kicked.extra!
      clock += config.gauntlet.matchSeconds * 1000
      const take = profile.gauntletMoments === true && rng.next() < profile.skill
      const taps = take ? perfectTaps(match.moment.cabinet, match.moment.seed, gauntletMomentConfig(match.moment, config)) : null
      const done = attempt(() => finishGauntletMatch(at(), kicked.extra!.run, taps))
      if (!done)
        break
      current = apply(current, done)
      gauntlet = { ...gauntlet, coins: gauntlet.coins + coinsIn(done.ledger), matches: gauntlet.matches + 1, momentsTaken: gauntlet.momentsTaken + (take ? 1 : 0) }
      run = done.extra!.run
      winless = done.extra!.result === 'win' ? 0 : winless + 1
      clock += step - config.gauntlet.matchSeconds * 1000
    }
    gauntlet = { ...gauntlet, runs: { ...gauntlet.runs, [ladder]: run } }
  }
  return { ...current, gauntlet }
}

/** Each ladder's best rung this week, and whether Nations and Clubs could be played: for the daily track. */
export function gauntletTrack(sim: Sim, ctx: FlowContext, config: GameConfig) {
  const week = gauntletWeek(ctx.now, config)
  const best = (ladder: GauntletLadderId) => {
    const run = sim.gauntlet?.runs[ladder]
    return run && run.week === week ? gauntletBestRung(run) : 0
  }
  return {
    gauntletRungs: { mixed: best('mixed'), nations: best('nations'), clubs: best('clubs') },
    gauntletCoins: sim.gauntlet?.coins ?? 0,
    gauntletMatches: sim.gauntlet?.matches ?? 0,
    nationsOpen: gauntletLadderStatus('nations', ctx).open,
    clubsOpen: gauntletLadderStatus('clubs', ctx).open,
  }
}
