/**
 * The pacing report: plays clubs through the real rules for a year (or `days`) and prints, as Markdown tables, when
 * each profile reaches each level, how fast the line-up tops out (99s), and what coins come in a day. Run it after
 * changing league, pack or economy numbers:
 *
 *   pnpm --filter @ld/pixel-pitch-core pacing [days=365] [clubs=5]
 *   PACING_CONFIG='{"league":{"rivalMaxRating":105}}' pnpm --filter @ld/pixel-pitch-core pacing
 *
 * Five clubs a profile is a small sample: read the days as rough. The numbers in docs/products/pixel-pitch/
 * ENDGAME-HANDOVER.md come from this.
 */
import type { GameConfig } from '../src'
import type { DayTrack } from './pacing'
import process from 'node:process'
import { DEFAULT_CONFIG, leagueLabel, leagueName, levelStarts } from '../src'
import { merge, PROFILES, simulate } from './pacing'
import { openingReport } from './pacing-opening'

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : Number.NaN
}
const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : Number.NaN)
const day = (value: number) => (Number.isFinite(value) ? `day ${Math.round(value)}` : 'not reached')
const span = (values: number[], of: number) => (values.length === 0 ? 'not reached' : `${day(median(values))} (${values.length}/${of}: ${Math.round(Math.min(...values))} to ${Math.round(Math.max(...values))})`)

/** The day each club first had `count` 99s in its line-up. */
function firstWith99s(days: DayTrack[], count: number) {
  return days.find(entry => entry.ratings.filter(rating => rating >= 99).length >= count)?.day
}

/** Coins earned a day over [from, to) days, from a run's daily track. */
function earnedOver(days: DayTrack[], from: number, to: number) {
  const window = days.slice(from, to)
  return window.length ? mean(window.map(entry => entry.coinsEarned)) : Number.NaN
}

type Run = ReturnType<typeof simulate>

/**
 * The Gauntlet's rows: how high each ladder gets in a week, what it pays against everything the week paid, and how
 * long it takes. A week is Monday to Sunday (the run starts on a Monday), read at its Sunday.
 */
function gauntletRows(runs: Run[], never: boolean, config: GameConfig, length: number, clubs: number): string[] {
  if (never)
    return ['| Gauntlet | never plays it |']
  const marks = [30, 90, 180, 365].filter(entry => entry <= length)
  const sunday = (at: number) => Math.min(length - 1, Math.floor((at - 1) / 7) * 7 + 6)
  const weekOf = (run: Run, at: number) => {
    const end = sunday(at)
    const before = run.days[end - 7]
    const last = run.days[end]
    const earned = run.days.slice(Math.max(0, end - 6), end + 1).reduce((sum, entry) => sum + entry.coinsEarned, 0)
    const coins = last.gauntletCoins - (before?.gauntletCoins ?? 0)
    return { rungs: last.gauntletRungs, coins, earned, matches: last.gauntletMatches - (before?.gauntletMatches ?? 0) }
  }
  const at = (mark: number) => runs.map(run => weekOf(run, mark))
  const rungs = (mark: number) => (['mixed', 'nations', 'clubs'] as const).map(ladder => Math.round(mean(at(mark).map(week => week.rungs[ladder])))).join(' · ')
  const minutes = (matches: number) => Math.round(matches * (config.gauntlet.matchSeconds + config.gauntlet.lineupWindowSeconds) / 60)
  const opened = (key: 'nationsOpen' | 'clubsOpen') => span(runs.map(run => run.days.find(entry => entry[key])?.day).filter((value): value is number => value !== undefined), clubs)
  return [
    `| Gauntlet rungs cleared in the week of day ${marks.join(' / ')} (Mixed · Nations · Clubs) | ${marks.map(rungs).join(' / ')} |`,
    `| Gauntlet coins that week, and its share of the week's coins | ${marks.map(mark => `${Math.round(mean(at(mark).map(week => week.coins))).toLocaleString('en-GB')} (${Math.round(100 * mean(at(mark).map(week => week.coins / Math.max(1, week.earned))))}%)`).join(' / ')} |`,
    `| Gauntlet minutes of play that week | ${marks.map(mark => minutes(mean(at(mark).map(week => week.matches)))).join(' / ')} |`,
    `| Nations ladder first open, Clubs ladder first open | ${opened('nationsOpen')}; ${opened('clubsOpen')} |`,
  ]
}

export function report(config: GameConfig, length: number, clubs: number) {
  const starts = levelStarts(config)
  // The level starts worth a row, then the first Grand League titles.
  const milestones = [...starts.slice(1), starts.at(-1)! + 1, starts.at(-1)! + 3]
  const lines: string[] = [`Pacing: ${clubs} clubs a profile, ${length} days, config version ${config.version}, the Gauntlet ${config.gauntlet.enabled ? 'on' : 'off'}.`, '']

  for (const profile of PROFILES) {
    const runs = Array.from({ length: clubs }, (_, index) => simulate(profile, 7000 + index, length, config))
    lines.push(`### ${profile.name}`, '', '| | |', '| --- | --- |')
    for (const tier of milestones) {
      const label = tier > starts.at(-1)! ? `${leagueName(tier, config)}, title ${tier - starts.at(-1)!}` : leagueName(tier, config)
      lines.push(`| Reaches ${label} | ${span(runs.map(run => run.reachedAt[tier]).filter((value): value is number => value !== undefined), clubs)} |`)
    }
    const checkpoints = [30, 60, 90, 180, 365].filter(entry => entry <= length)
    lines.push(`| Line-up average on day ${checkpoints.join(' / ')} | ${checkpoints.map(at => mean(runs.map(run => mean(run.days[at - 1]?.ratings ?? []))).toFixed(1)).join(' / ')} |`)
    for (const count of [1, 3, 5])
      lines.push(`| ${count === 1 ? 'First 99' : count === 3 ? 'Three 99s' : 'All five 99s'} | ${span(runs.map(run => firstWith99s(run.days, count)).filter((value): value is number => value !== undefined), clubs)} |`)
    const bands: Array<[string, number, number]> = [['1–14', 0, 14], ['15–30', 14, 30], ['31–60', 30, 60], ['61–90', 60, 90], ['181–365', 180, 365]]
    lines.push(`| Coins earned a day, days ${bands.filter(([, from]) => from < length).map(([name]) => name).join(' / ')} | ${bands.filter(([, from]) => from < length).map(([, from, to]) => Math.round(mean(runs.map(run => earnedOver(run.days, from, Math.min(to, length))))).toLocaleString('en-GB')).join(' / ')} |`)
    lines.push(`| Packs opened a day | ${mean(runs.map(run => (run.days.at(-1)?.packsOpened ?? 0) / length)).toFixed(1)} |`)
    const most = config.stadium.stands.reduce((sum, stand) => sum + stand.cost.length, 0)
    lines.push(`| Stand levels built on day ${[90, 180, 365].filter(entry => entry <= length).join(' / ')} (of ${most}) | ${[90, 180, 365].filter(entry => entry <= length).map(at => mean(runs.map(run => run.days[at - 1]?.standLevels ?? 0)).toFixed(1)).join(' / ')} |`)
    for (const building of config.grounds.buildings) {
      const marks = [7, 30, 90, 365].filter(entry => entry <= length)
      const firstBuilt = runs.map(run => run.days.find(entry => (entry.groundLevels[building.id] ?? 0) > 0)?.day).filter((value): value is number => value !== undefined)
      lines.push(`| ${building.name}: first built, then level on day ${marks.join(' / ')} (of ${building.levels.length}) | ${span(firstBuilt, clubs)}; ${marks.map(at => mean(runs.map(run => run.days[at - 1]?.groundLevels[building.id] ?? 0)).toFixed(1)).join(' / ')} |`)
    }
    lines.push(`| Level cups won in ${length} days | ${mean(runs.map(run => run.cupsWon)).toFixed(1)} |`)
    const acRuns = runs.map(run => run.allComersWins)
    lines.push(`| All-Comers runs played, and wins a run | ${mean(acRuns.map(entry => entry.length)).toFixed(1)}, ${mean(acRuns.flat()).toFixed(1)} |`)
    lines.push(...gauntletRows(runs, profile.gauntlet === undefined, config, length, clubs))
    lines.push(`| Coins in the bank on day ${[90, 365].filter(entry => entry <= length).join(' / ')} | ${[90, 365].filter(entry => entry <= length).map(at => Math.round(mean(runs.map(run => run.days[at - 1]?.coins ?? 0))).toLocaleString('en-GB')).join(' / ')} |`)
    // Where the clubs have got to: with rivals strong enough, clubs settle at different places on the ladder.
    for (const at of [90, 180, 365].filter(entry => entry <= length)) {
      const tiers = runs.map(run => run.days[at - 1]?.tier ?? 1).sort((a, b) => a - b)
      const name = (tier: number) => (tier > starts.at(-1)! ? `G+${tier - starts.at(-1)!}` : leagueLabel(tier, config).short)
      lines.push(`| Where the clubs are on day ${at} | ${tiers.map(name).join(', ')} |`)
    }
    lines.push('')
  }
  return lines.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const length = Number(process.argv[2] ?? 365)
  const clubs = Number(process.argv[3] ?? 5)
  // PACING_CONFIG='{"league":{"rivalMaxRating":105}}' tries numbers without editing the config.
  // The Gauntlet is switched off in the shipped config until its screens are built; the report plays it.
  const withGauntlet = merge(DEFAULT_CONFIG, { gauntlet: { enabled: true } })
  const config = process.env.PACING_CONFIG ? merge(withGauntlet, JSON.parse(process.env.PACING_CONFIG)) : withGauntlet
  console.log(openingReport(config, 40))
  console.log('')
  console.log(report(config, length, clubs))
}
