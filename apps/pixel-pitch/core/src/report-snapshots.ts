import type { OwnedCard } from './cards'
import type { PlayerLookup } from './club'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { FixtureResult } from './league'
import type { MatchReport, MatchTeamSnapshot } from './match-report'
import type { FormationId } from './positions'
import type { ReplayHistory } from './replay-plan'
import { cardRating } from './cards'
import { lineupForMatch } from './club'
import { DEBUT_NO } from './club-state'
import { scoreLineup } from './lineup'
import { buildMatchReport, fixtureReportId, recentReplays, rivalSnapshot, teamSnapshot } from './match-report'
import { shirtWorn } from './shirts'

/** A club's own name, badge and kit, as stored beside its state. */
export interface ClubLook {
  name: string
  crest: number
  kitPrimary: string
  kitSecondary: string
}

/**
 * A club's own side as it lines up in `formation` with `lineup` (card ids by slot): each footballer, their rating that
 * day and their look, and the side's strength. A card sold since leaves its slot empty, as the match played it.
 */
export function clubSnapshot(input: { look: ClubLook, formation: FormationId, lineup: ReadonlyArray<string | null>, state: Pick<ClubState, 'album'> & Partial<Pick<ClubState, 'careers'>>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig }): MatchTeamSnapshot {
  const { look, formation, cards, players, config } = input
  const byId = new Map(cards.map(card => [card.id, card]))
  const side = lineupForMatch({ formation, lineup: [...input.lineup], album: input.state.album }, cards, players, config)
  const score = scoreLineup(side.formation, side.players, config, side.bonus ?? 0)
  return teamSnapshot({
    name: look.name,
    crest: look.crest,
    kit: { primary: look.kitPrimary, secondary: look.kitSecondary },
    formation: side.formation,
    slots: input.lineup.map((cardId) => {
      const card = cardId ? byId.get(cardId) : undefined
      const player = card ? players(card.playerId) : undefined
      const trim = card && player && config.matchday.switches.careers ? shirtWorn(card, player, input.state.careers?.[player.id], config) : null
      return card && player ? { ...(trim ? { trim } : {}), name: player.name, playerId: player.id, rating: cardRating(card, player, config), sprite: { ...player.sprite } } : null
    }),
    rating: Math.round(score.exact * 10) / 10,
    att: Math.round(score.att * 10) / 10,
    def: Math.round(score.def * 10) / 10,
  })
}

/** A club's league side now: its formation and line-up from its state. */
export function leagueSnapshot(input: { look: ClubLook, state: Pick<ClubState, 'formation' | 'lineup' | 'album'>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig }): MatchTeamSnapshot {
  return clubSnapshot({ ...input, formation: input.state.formation, lineup: input.state.lineup })
}

/** A league match's, the debut's or a friendly's report, from its fixture and our side as it played. */
export function fixtureReport(fixture: FixtureResult, ours: MatchTeamSnapshot, config: GameConfig, recent: ReplayHistory['recent'] = []): MatchReport {
  const { id, competition } = fixtureReportId(fixture.no, DEBUT_NO)
  return buildMatchReport({ id, competition, fixture, ours, theirs: rivalSnapshot(fixture), config, recent })
}

/** A group of matches played on one line-up: the club's state and squad they were played with. */
export interface PlayedOn {
  fixtures: readonly FixtureResult[]
  state: Pick<ClubState, 'formation' | 'lineup' | 'album'>
  cards: readonly OwnedCard[]
}

/**
 * The reports of the matches one request settled, each group with our side as it played: a catch-up's on the line-up
 * the club came back to, an action's own (the debut, a friendly) on the line-up it played. The api and the offline
 * game both save these.
 */
export function settledReports(input: { look: ClubLook, groups: readonly PlayedOn[], players: PlayerLookup, config: GameConfig, recent?: ReplayHistory['recent'] }): MatchReport[] {
  const { look, players, config } = input
  // Each match in turn, so one does not repeat the replays of the matches before it (`recent` holds the saved ones).
  let recent = input.recent ?? []
  return input.groups.flatMap((group) => {
    if (group.fixtures.length === 0)
      return []
    const ours = leagueSnapshot({ look, state: group.state, cards: group.cards, players, config })
    return group.fixtures.map((fixture) => {
      const report = fixtureReport(fixture, ours, config, recent)
      recent = [...recentReplays([report]), ...recent]
      return report
    })
  })
}

/**
 * Which saved reports to delete: all but the newest `keep` that are not favourites. Favourites are kept for good.
 * Newest by kick-off, then by id for two at the same time.
 */
export function reportsToPrune<T extends { id: string | number, playedAt: number, favourite?: boolean | null }>(rows: readonly T[], keep: number): T[] {
  return rows
    .filter(row => !row.favourite)
    .sort((a, b) => b.playedAt - a.playedAt || String(b.id).localeCompare(String(a.id)))
    .slice(keep)
}
