import type { OwnedCard } from './cards'
import type { PlayerLookup } from './club'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { MatchReport } from './match-report'
import type { ClubLook } from './report-snapshots'
import type { TieGame, TieNews, TieSettlement } from './tie-news'
import { tieFixture } from './match-fixture'
import { buildMatchReport, rivalSnapshot } from './match-report'
import { clubSnapshot } from './report-snapshots'

// Writing the reports of the ties the rules describe (`tie-news.ts`), with the club's look.

/** A played tie's report, with our side as it played. */
export function tieReport(game: TieGame, input: { look: ClubLook, state: Pick<ClubState, 'album'>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig }): MatchReport {
  const fixture = tieFixture({ key: game.key, ours: game.snapshot, opponent: game.opponent, outcome: game.outcome, tier: game.tier, at: game.at })
  const side = clubSnapshot({ ...input, formation: game.side.formation, lineup: game.side.lineup })
  const ours = game.strength === undefined ? side : { ...side, rating: game.strength }
  const look = game.opponentLook
  const theirs = rivalSnapshot(fixture, look ? { crest: look.crest, kit: { primary: look.kitPrimary, secondary: look.kitSecondary } } : {})
  return {
    ...buildMatchReport({ id: game.id, competition: game.competition, fixture, ours, theirs, config: input.config, ...(game.settled ?? {}) }),
    expected: game.outcome.expectedFor || game.outcome.expectedAgainst ? { for: game.outcome.expectedFor, against: game.outcome.expectedAgainst } : null,
  }
}

/** A report decided since it was written (a cup tie's shoot-out): the next revision, with how it was decided. */
export function settleTieReport(report: MatchReport, settled: TieSettlement): MatchReport {
  const same = report.decidedBy === settled.decidedBy && report.advanced === settled.advanced && String(report.shootout) === String(settled.shootout)
  return same ? report : { ...report, ...settled, revision: report.revision + 1 }
}

/**
 * The reports one request's ties make: each played tie's own, and each decided tie's next revision of the report
 * already saved (`saved`), or of the one played in the same request. A decided tie whose report is not kept is left.
 */
export function tieReports(news: readonly TieNews[], input: { look: ClubLook, state: Pick<ClubState, 'album'>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig, saved: (id: string) => MatchReport | null }): MatchReport[] {
  const written = new Map<string, MatchReport>()
  for (const item of news) {
    if (item.kind === 'played') {
      written.set(item.id, tieReport(item, input))
      continue
    }
    const report = written.get(item.id) ?? input.saved(item.id)
    if (report)
      written.set(item.id, settleTieReport(report, item.settled))
  }
  return [...written.values()]
}
