/**
 * How big a club's save grows: plays the pacing profiles for five years and weighs what the server stores and sends
 * for a new club and at 30 days, 90 days, one, three and five years. The club row's state is broken down by part;
 * the rows that grow beside it (cards, fixtures, saved reports) are counted and weighed. Prints Markdown.
 *
 *   pnpm --filter @ld/pixel-pitch-core save-growth [clubs=2] > report.md
 *
 * Sizes are bytes of compact JSON, as Postgres `jsonb` and a response body hold them before compression.
 */
import type { FixtureResult, MatchReport } from '../src'
import type { Profile } from './pacing'
import type { Sim } from './pacing-sim'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { buildMatchReport, DEFAULT_CONFIG, rivalSnapshot, teamSnapshot } from '../src'
import { merge, PROFILES, simulate } from './pacing'

const CHECKPOINTS = [0, 30, 90, 365, 3 * 365, 5 * 365] as const
const config = merge(DEFAULT_CONFIG, { gauntlet: { enabled: true }, matchday: { switches: { recruitment: true, projects: true } } })
const clubs = Number(process.argv[2] ?? 2)

/** Parts of the club state shown on their own: any that reach this many bytes by five years. */
const SHOWN = 512

const bytes = (value: unknown) => (value === undefined ? 0 : Buffer.byteLength(JSON.stringify(value)))
const kb = (value: number) => `${(value / 1024).toFixed(1)}`

interface Weighed {
  day: number
  /** The club state without unseen news, and the news on its own (the app clears it once shown; the simulation never looks). */
  state: number
  news: number
  parts: Record<string, number>
  cards: number
  cardBytes: number
  fixtures: number
  fixtureBytes: number
  reports: number
  reportBytes: number
  sync: number
}

/** A saved report of an average size, made from one of the club's own fixtures, as the server would save it. */
function reportOf(fixture: FixtureResult): MatchReport {
  return buildMatchReport({
    id: `league:${fixture.no}`,
    competition: 'league',
    fixture,
    ours: teamSnapshot({ name: 'Harbour Town', crest: 1, kit: { primary: '#1b66ef', secondary: '#f2fbff' }, formation: fixture.formation ?? '2-2', slots: (fixture.squads?.ours ?? []).map(name => ({ name })) }),
    theirs: rivalSnapshot(fixture, { crest: 5, kit: { primary: '#f33a50', secondary: '#24284a' } }),
    config,
  })
}

function weigh(profile: Profile, clubId: number): Weighed[] {
  const out: Weighed[] = []
  let fixtures = 0
  let fixtureBytes = 0
  const recent: number[] = []
  const take = (day: number, sim: Sim) => {
    const parts = Object.fromEntries(Object.entries(sim.state).map(([part, value]) => [part, bytes(value)]))
    // Reports kept: the newest `keep`, plus the favourites (counted full here, the most a manager can pin).
    const kept = Math.min(fixtures, config.matchday.history.keep) + Math.min(fixtures, config.matchday.history.favourites)
    const each = recent.length > 0 ? recent.reduce((sum, value) => sum + value, 0) / recent.length : 0
    const news = bytes(sim.state.news)
    const state = bytes({ ...sim.state, news: null })
    const cardBytes = bytes(sim.cards)
    out.push({ day, state, news, parts, cards: sim.cards.length, cardBytes, fixtures, fixtureBytes, reports: kept, reportBytes: Math.round(kept * each), sync: state + news + cardBytes + 200 })
  }
  simulate(profile, clubId, CHECKPOINTS.at(-1)! + 1, config, undefined, {
    fixtures: (played) => {
      for (const fixture of played) {
        fixtures++
        fixtureBytes += bytes(fixture)
        if (recent.length < 40 && fixtures % 7 === 0)
          recent.push(bytes(reportOf(fixture)))
      }
    },
    day: (day, sim) => {
      if ((CHECKPOINTS as readonly number[]).includes(day))
        take(day, sim)
    },
  })
  return out
}

const average = (rows: Weighed[][], index: number, pick: (row: Weighed) => number) => rows.reduce((sum, run) => sum + pick(run[index]!), 0) / rows.length
const label = (day: number) => (day === 0 ? 'new' : day < 365 ? `${day} days` : `${day / 365} year${day === 365 ? '' : 's'}`)

const lines: string[] = [
  `# Pixel Pitch save growth, config version ${config.version}`,
  '',
  `Five years of each pacing profile, ${clubs} club${clubs === 1 ? '' : 's'} each, with the Gauntlet, Player Requests and club projects on. Sizes in KB of compact JSON (before compression), averaged over the clubs. Made by \`pnpm --filter @ld/pixel-pitch-core save-growth\`.`,
  '',
]
for (const profile of PROFILES) {
  const runs = Array.from({ length: clubs }, (_, index) => weigh(profile, 9000 + index))
  lines.push(`## ${profile.name}`, '')
  lines.push('| Age | Club state | Unseen news | Sync response | Cards (rows) | Cards KB | Fixtures (rows) | Fixtures KB | Reports kept (rows) | Reports KB |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  CHECKPOINTS.forEach((day, index) => {
    const a = (pick: (row: Weighed) => number) => average(runs, index, pick)
    lines.push(`| ${label(day)} | ${kb(a(row => row.state))} | ${kb(a(row => row.news))} | ${kb(a(row => row.sync))} | ${Math.round(a(row => row.cards))} | ${kb(a(row => row.cardBytes))} | ${Math.round(a(row => row.fixtures))} | ${kb(a(row => row.fixtureBytes))} | ${Math.round(a(row => row.reports))} | ${kb(a(row => row.reportBytes))} |`)
  })
  lines.push('', 'Club state by part (KB):', '')
  const all = Object.keys(runs[0]!.at(-1)!.parts).filter(part => part !== 'news').sort()
  const parts = all.filter(part => average(runs, CHECKPOINTS.length - 1, row => row.parts[part] ?? 0) >= SHOWN)
  lines.push(`| Age | ${parts.join(' | ')} |`, `| --- | ${parts.map(() => '---').join(' | ')} |`)
  CHECKPOINTS.forEach((day, index) => {
    lines.push(`| ${label(day)} | ${parts.map(part => kb(average(runs, index, row => row.parts[part] ?? 0))).join(' | ')} |`)
  })
  const small = all.filter(part => !parts.includes(part)).map(part => `${part} ${average(runs, CHECKPOINTS.length - 1, row => row.parts[part] ?? 0).toFixed(0)}`)
  lines.push('', `Every other part, in bytes at five years: ${small.join(', ')}.`, '')
}
process.stdout.write(`${lines.join('\n')}\n`)
