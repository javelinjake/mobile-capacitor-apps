import type { FixtureResult, MatchCompetition, MatchReport, SavedReport } from '@ld/pixel-pitch-core'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildMatchReport, DEFAULT_CONFIG, evenSnapshot, playSnapshots, REPLAY_VERSION, REPORT_VERSION, reviseMatchReport, rivalSnapshot, teamSnapshot, tieFixture } from '@ld/pixel-pitch-core'

// Writes the saved-report fixtures for the report and replay versions of today, one per competition, with a pinned
// match, a revised one and a tie settled on penalties: made-up clubs and players only. Run once when REPORT_VERSION
// or REPLAY_VERSION goes up (`pnpm exec tsx tests/fixtures/reports/make-fixtures.ts`), and keep the files of every
// earlier version: `report-history.spec.ts` reads them all, so a report saved by any version still opens.

const config = DEFAULT_CONFIG
const at = Date.UTC(2026, 11, 16, 12)

function built(seed: string, id: string, competition: MatchCompetition, extra: Partial<Parameters<typeof buildMatchReport>[0]> = {}): { report: MatchReport, fixture: FixtureResult } {
  for (let attempt = 0; ; attempt++) {
    const ours = evenSnapshot('2-2', 72)
    const theirs = evenSnapshot('1-2-1', 70)
    const key = `fixture:${seed}:${attempt}`
    const outcome = playSnapshots(ours, theirs, key, config)
    const fixture = tieFixture({ key, ours, opponent: { name: 'Emberland', rating: 70, formation: theirs.formation }, outcome, tier: 2, at })
    const report = buildMatchReport({
      id,
      competition,
      fixture,
      ours: teamSnapshot({ name: 'Harbour Town', crest: 1, kit: { primary: '#1b66ef', secondary: '#f2fbff' }, formation: ours.formation, slots: (fixture.squads?.ours ?? []).map(name => ({ name })) }),
      theirs: rivalSnapshot(fixture, { crest: 5, kit: { primary: '#f33a50', secondary: '#24284a' } }),
      config,
      playedAt: at,
      ...extra,
    })
    const level = report.score[0] === report.score[1]
    if (report.moments.some(moment => moment.replay) && report.moments.some(moment => moment.kind === 'goal') && (extra.decidedBy !== 'shootout' || level))
      return { report, fixture }
  }
}

const made = (...input: Parameters<typeof built>) => built(...input).report

const league = built('league', 'league:12', 'league')
// A played chance that changed the result: our side scored once more, and the report was told again as revision 2.
const goalsFor = league.fixture.goalsFor + 1
const scored: FixtureResult = { ...league.fixture, goalsFor, result: goalsFor > league.fixture.goalsAgainst ? 'win' : goalsFor === league.fixture.goalsAgainst ? 'draw' : 'loss' }
const fixtures: Record<string, SavedReport> = {
  'league': { report: league.report, favourite: false },
  'league-pinned': { report: made('pinned', 'league:4', 'league'), favourite: true },
  'league-revised': { report: reviseMatchReport(league.report, scored, config), favourite: false },
  'debut': { report: made('debut', 'debut', 'debut'), favourite: false },
  'friendly': { report: made('friendly', 'friendly:-3', 'friendly'), favourite: false },
  'cup-shootout': { report: made('cup', 'cup:park-shield:2', 'cup', { decidedBy: 'shootout', shootout: [4, 3], advanced: true }), favourite: true },
  'all-comers': { report: made('all-comers', 'all-comers:2026-50:1', 'all-comers', { advanced: null }), favourite: false },
  'gauntlet': { report: made('gauntlet', 'gauntlet:2026-50:bronze:0', 'gauntlet'), favourite: false },
}

const file = join(import.meta.dirname, `report-v${REPORT_VERSION}-replay-v${REPLAY_VERSION}.json`)
writeFileSync(file, `${JSON.stringify(fixtures, null, 1)}\n`)
console.warn(`Wrote ${Object.keys(fixtures).length} reports to ${file}`)
