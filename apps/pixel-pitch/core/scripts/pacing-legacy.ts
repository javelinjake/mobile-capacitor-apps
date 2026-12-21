/**
 * The late-game report: plays the pacing profiles with Player Requests and club projects, under four configs (the
 * game as it was, requests alone, projects alone, both), and prints what each changes: early progress, five 99s, the
 * top star, stands and buildings finished, the Gauntlet, coins left, and the days a rich club had nothing to build.
 *
 *   pnpm --filter @ld/pixel-pitch-core pacing:legacy [days=365] [clubs=3]
 *   PACING_CONFIG='{"market":{"requests":{"priceMultiple":3}}}' pnpm --filter @ld/pixel-pitch-core pacing:legacy
 *
 * Each profile and config runs in its own process, so the twenty runs share the machine's cores.
 */
import type { GameConfig } from '../src'
import type { DayTrack, Profile } from './pacing'
import { execFile } from 'node:child_process'
import { cpus } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG } from '../src'
import { merge, PROFILES, simulate } from './pacing'

const [, casual, casualAds, engaged] = PROFILES as [Profile, Profile, Profile, Profile]

export const LEGACY_PROFILES: Profile[] = [
  { ...casualAds, name: 'asks for missing copies, builds with spare coins (casual, every ad)', legacy: { requests: 'duplicates', projects: 'spare' } },
  { ...engaged, name: 'collector: album players for Nations and Clubs squads (engaged)', legacy: { requests: 'collector', projects: 'spare' } },
  { ...casual, name: 'turns down list players who would not help (casual)', legacy: { choosy: true, requests: 'duplicates' } },
  { ...casualAds, name: 'spends spare coins on projects (casual, every ad)', legacy: { projects: 'spare' } },
  { ...engaged, name: 'saves for the dearest projects (engaged)', legacy: { projects: 'save', requests: 'duplicates' } },
]

const CONFIGS: Array<{ name: string, switches: { recruitment: boolean, projects: boolean } }> = [
  { name: 'existing game', switches: { recruitment: false, projects: false } },
  { name: 'requests', switches: { recruitment: true, projects: false } },
  { name: 'projects', switches: { recruitment: false, projects: true } },
  { name: 'both', switches: { recruitment: true, projects: true } },
]

function configFor(index: number): GameConfig {
  const base = merge(DEFAULT_CONFIG, { gauntlet: { enabled: true } })
  const tuned = process.env.PACING_CONFIG ? merge(base, JSON.parse(process.env.PACING_CONFIG)) : base
  return merge(tuned, { matchday: { switches: CONFIGS[index]!.switches } })
}

/** What one club's year comes to. Days are null when never reached. */
interface Outcome {
  promoted: number | null
  five99s: number | null
  topStars: number | null
  stands: number | null
  buildings: number | null
  legalDays: [number, number]
  rungs: [number, number, number]
  coins: number
  requests: number
  projects: number
  projectCoins: number
  nothingToBuild: number
}

function outcome(days: DayTrack[], reachedAt: Record<number, number>, config: GameConfig): Outcome {
  const most = config.stadium.stands.reduce((sum, stand) => sum + stand.cost.length, 0)
  const full = (entry: DayTrack) => config.grounds.buildings.every(building => (entry.groundLevels[building.id] ?? 0) >= building.levels.length)
  const first = (test: (entry: DayTrack) => boolean) => days.find(test)?.day ?? null
  const last = days.at(-1)!
  return {
    promoted: reachedAt[2] ?? null,
    five99s: first(entry => entry.ratings.filter(rating => rating >= 99).length >= 5),
    topStars: first(entry => entry.lineupMaxStars),
    stands: first(entry => entry.standLevels >= most),
    buildings: first(full),
    legalDays: [days.filter(day => day.nationsOpen).length, days.filter(day => day.clubsOpen).length],
    rungs: [last.gauntletRungs.mixed, last.gauntletRungs.nations, last.gauntletRungs.clubs],
    coins: last.coins,
    requests: last.requests,
    projects: last.projectsBuilt,
    projectCoins: last.projectCoins,
    // A rich club with its ground finished and nothing going up: what projects are for.
    nothingToBuild: days.filter((entry, index) => entry.coins >= 250_000 && entry.standLevels >= most && full(entry) && !entry.projectUnderWay && entry.projectCoins === (days[index - 1]?.projectCoins ?? 0)).length,
  }
}

function runOne(profile: number, config: number, days: number, clubs: number): Outcome[] {
  const settings = configFor(config)
  return Array.from({ length: clubs }, (_, index) => {
    const run = simulate(LEGACY_PROFILES[profile]!, 7000 + index, days, settings)
    return outcome(run.days, run.reachedAt, settings)
  })
}

function percentile(values: Array<number | null>, fraction: number) {
  const reached = values.filter((value): value is number => value !== null).sort((a, b) => a - b)
  return reached.length === 0 ? null : reached[Math.max(0, Math.ceil(reached.length * fraction) - 1)]!
}
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
function dayCell(values: Array<number | null>) {
  const middle = percentile(values, 0.5)
  const reached = values.filter(value => value !== null).length
  return middle === null ? 'not reached' : `day ${Math.round(middle)} [${percentile(values, 0.1)!.toFixed(2)}–${percentile(values, 0.9)!.toFixed(2)}]${reached < values.length ? ` (${reached}/${values.length})` : ''}`
}
const coins = (value: number) => Math.round(value).toLocaleString('en-GB')

function table(results: Outcome[][]): string[] {
  const rows: Array<[string, (clubs: Outcome[]) => string]> = [
    ['First promotion', clubs => dayCell(clubs.map(club => club.promoted))],
    ['All five 99s', clubs => dayCell(clubs.map(club => club.five99s))],
    ['Line-up all at the top star', clubs => dayCell(clubs.map(club => club.topStars))],
    ['Every stand built in full', clubs => dayCell(clubs.map(club => club.stands))],
    ['Every building built in full', clubs => dayCell(clubs.map(club => club.buildings))],
    ['Mean days with an eligible five (Nations · Clubs)', clubs => [0, 1].map(ladder => mean(clubs.map(club => club.legalDays[ladder]!)).toFixed(1)).join(' · ')],
    ['Gauntlet rungs, last week (Mixed · Nations · Clubs)', clubs => [0, 1, 2].map(ladder => mean(clubs.map(club => club.rungs[ladder]!)).toFixed(1)).join(' · ')],
    ['Year-end coins P10 / P50 / P90', clubs => [0.1, 0.5, 0.9].map(q => coins(percentile(clubs.map(club => club.coins), q)!)).join(' / ')],
    ['Coins in the bank at the end', clubs => coins(mean(clubs.map(club => club.coins)))],
    ['Player Requests made', clubs => mean(clubs.map(club => club.requests)).toFixed(1)],
    ['Club projects built, and coins put in', clubs => `${mean(clubs.map(club => club.projects)).toFixed(1)}, ${coins(mean(clubs.map(club => club.projectCoins)))}`],
    ['Days rich with nothing to build', clubs => mean(clubs.map(club => club.nothingToBuild)).toFixed(0)],
  ]
  return [
    `| | ${CONFIGS.map(config => config.name).join(' | ')} |`,
    `| --- | ${CONFIGS.map(() => '---').join(' | ')} |`,
    ...rows.map(([label, cell]) => `| ${label} | ${results.map(cell).join(' | ')} |`),
  ]
}

function child(args: string[]): Promise<Outcome[]> {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...args], { env: process.env, maxBuffer: 1 << 24 }, (error, stdout) => {
      if (error)
        reject(error)
      else
        resolve(JSON.parse(stdout) as Outcome[])
    })
  })
}

async function main() {
  if (process.argv[2] === '--one') {
    const [profile, config, days, clubs] = process.argv.slice(3).map(Number)
    process.stdout.write(JSON.stringify(runOne(profile!, config!, days!, clubs!)))
    return
  }
  const days = Number(process.argv[2] ?? 365)
  const clubs = Number(process.argv[3] ?? 3)
  const jobs = LEGACY_PROFILES.flatMap((_, profile) => CONFIGS.map((__, config) => ({ profile, config })))
  const results = new Map<string, Outcome[]>()
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++]!
      results.set(`${job.profile}:${job.config}`, await child(['--one', String(job.profile), String(job.config), String(days), String(clubs)]))
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, cpus().length - 1) }, worker))
  const config = configFor(3)
  const lines = [`Days show the nearest-rank P50 [P10–P90] among clubs reaching each milestone. Late game: ${clubs} clubs a profile, ${days} days, config version ${config.version}, the Gauntlet on. Requests ${config.market.requests.priceMultiple}× the list price, one a day from tier ${config.market.requests.fromTier}; projects ${config.matchday.projects.list.map(project => project.coins.toLocaleString('en-GB')).join(' / ')} coins, ×${config.matchday.projects.growth} an edition up to ×${config.matchday.projects.maxMultiple}.`, '']
  LEGACY_PROFILES.forEach((profile, index) => {
    lines.push(`### ${profile.name}`, '', ...table(CONFIGS.map((_, config) => results.get(`${index}:${config}`)!)), '')
  })
  console.log(lines.join('\n'))
}

void main()
