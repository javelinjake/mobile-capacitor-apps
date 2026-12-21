import type { CareerMilestone, ShirtId } from './careers'
import type { SpriteParts } from './catalogue'
import type { MatchMoment } from './commentary'
import type { GameConfig } from './config'
import type { FixtureResult } from './league'
import type { LiveMomentTrace } from './live-trace'
import type { MatchEvent, MatchResult, Odds } from './match'
import type { FormationId, Position } from './positions'
import type { GroundDecor } from './projects'
import type { ReplayDescriptor, ReplayHistory } from './replay-plan'
import { hashSeed } from '@ld/utils/random/rng'
import { HAIR_COLOURS, HAIR_STYLES, SKIN_TONES } from './catalogue'
import { commentate } from './commentary'
import { featuredMoment } from './full-time'
import { matchOdds } from './match'
import { commentarySeed, reportable } from './match-fixture'
import { momentLabel } from './moment-label'
import { FORMATIONS } from './positions'
import { planReplay } from './replay-plan'

/** The version of a saved report's shape. A reader treats a higher version it does not know as a written report only. */
export const REPORT_VERSION = 1

export type MatchCompetition = 'league' | 'debut' | 'friendly' | 'cup' | 'all-comers' | 'gauntlet'
export const MATCH_COMPETITIONS: readonly MatchCompetition[] = ['league', 'debut', 'friendly', 'cup', 'all-comers', 'gauntlet']

/** One player as they were on the day: selling them, or changing their look later, leaves the report as it was. */
export interface SnapshotPlayer {
  slot: number
  role: Position
  name: string
  /** The catalogue footballer, for our own side; null for a rival's invented player or an empty slot. */
  playerId: string | null
  shirt: number
  trim?: ShirtId
  rating: number | null
  sprite: SpriteParts
}

/** A side as it lined up: name, badge and kit, formation, the five players and how strong it was. */
export interface MatchTeamSnapshot {
  name: string
  crest: number | null
  kit: { primary: string, secondary: string } | null
  formation: FormationId
  players: SnapshotPlayer[]
  rating: number | null
  att: number | null
  def: number | null
}

/** A moment of the written report with the replay planned for it (null for one that is not a chance). */
export interface ReportMoment extends MatchMoment {
  replay: ReplayDescriptor | null
}

/**
 * A match as it is kept: who played, the score and what it meant, the events and the written report with a replay for
 * each chance. Saved by the server when the match is settled; a played chance that changes the result raises
 * `revision` and rewrites it. The frames are never stored: they are drawn from the descriptors.
 */
export interface MatchReport {
  version: number
  /** `league:12`, `debut`, `friendly:-3`, `cup:…`, `all-comers:…` or `gauntlet:…`: one per match, whatever its revision. */
  id: string
  revision: number
  competition: MatchCompetition
  playedAt: number
  ours: MatchTeamSnapshot
  theirs: MatchTeamSnapshot
  /** After normal time, ours first. A shoot-out or a tie settled on ratings is beside it, never added to it. */
  score: [number, number]
  result: MatchResult
  decidedBy: 'shootout' | 'ratings' | null
  /** The shoot-out's score, ours first, when one was taken. */
  shootout: [number, number] | null
  /** A knockout tie: whether the club went through. Null for a league match or a friendly. */
  advanced: boolean | null
  rewards: { coins: number, points: number, promotedTo: number | null }
  odds: Odds | null
  expected: { for: number, against: number } | null
  warmupBonus: number
  /** The written report's seed. */
  seed: string
  events: MatchEvent[]
  moments: ReportMoment[]
  /** What the manager did in the match's live moment or Big Chance, when they had one (`withLiveTrace`). */
  live?: LiveMomentTrace[]
  /** Career milestones reached in this match (`settleCareers`). */
  milestones?: CareerMilestone[]
  /** The club projects on show at the ground when the report was first saved (`groundDecor`). */
  decor?: GroundDecor[]
}

/** A look for a player the catalogue does not draw (a rival's): the same every time for that name. */
export function inventedSprite(name: string): SpriteParts {
  const hash = hashSeed('look', name)
  return { skin: hash % SKIN_TONES, hairStyle: (hash >>> 4) % HAIR_STYLES.length, hairColour: (hash >>> 8) % HAIR_COLOURS.length }
}

/** Shirt numbers for a formation: the keeper wears 1 and the others 2 upwards in slot order. */
export function shirtNumbers(formation: FormationId): number[] {
  let next = 2
  return FORMATIONS[formation].roles.map(role => (role === 'GK' ? 1 : next++))
}

export interface SnapshotSlot {
  trim?: ShirtId
  name: string
  playerId?: string | null
  rating?: number | null
  sprite?: SpriteParts
}

/** A side's snapshot from its five slots, in the formation's order. A missing name is shown as "A trialist". */
export function teamSnapshot(input: { name: string, crest?: number | null, kit?: { primary: string, secondary: string } | null, formation: FormationId, slots: ReadonlyArray<SnapshotSlot | null>, rating?: number | null, att?: number | null, def?: number | null }): MatchTeamSnapshot {
  const roles = FORMATIONS[input.formation].roles
  const shirts = shirtNumbers(input.formation)
  return {
    name: input.name,
    crest: input.crest ?? null,
    kit: input.kit ? { primary: input.kit.primary, secondary: input.kit.secondary } : null,
    formation: input.formation,
    players: roles.map((role, slot) => {
      const entry = input.slots[slot] ?? null
      const name = entry?.name ?? 'A trialist'
      return { slot, role, name, playerId: entry?.playerId ?? null, shirt: shirts[slot], ...(entry?.trim ? { trim: entry.trim } : {}), rating: entry?.rating ?? null, sprite: entry?.sprite ?? inventedSprite(name) }
    }),
    rating: input.rating ?? null,
    att: input.att ?? null,
    def: input.def ?? null,
  }
}

/** The rival in a fixture, from what the fixture kept. */
export function rivalSnapshot(fixture: Pick<FixtureResult, 'rival' | 'squads'>, look: { crest?: number | null, kit?: { primary: string, secondary: string } | null } = {}): MatchTeamSnapshot {
  const { rival } = fixture
  return teamSnapshot({ name: rival.name, ...look, formation: rival.formation, slots: (fixture.squads?.theirs ?? []).map(name => ({ name })), rating: rival.rating, att: rival.att, def: rival.def })
}

export interface ReportInput {
  id: string
  competition: MatchCompetition
  fixture: FixtureResult
  ours: MatchTeamSnapshot
  theirs: MatchTeamSnapshot
  config: GameConfig
  playedAt?: number
  decidedBy?: MatchReport['decidedBy']
  shootout?: [number, number] | null
  advanced?: boolean | null
  odds?: Odds | null
  /** Recent matches' replays, newest first (`recentReplays`), so this one does not repeat them. */
  recent?: ReplayHistory['recent']
}

/** The written report of a fixture, each chance with its replay. */
export function reportMoments(fixture: FixtureResult, clubName: string, config: Pick<GameConfig, 'match'>, recent: ReplayHistory['recent'] = []): ReportMoment[] {
  const seed = commentarySeed(fixture)
  // In order, so each chance knows the variations used before it in the match.
  const used: ReplayHistory['used'] = new Map()
  return commentate({ clubName, fixture: reportable(fixture), config, seed }).map((moment) => {
    const replay = planReplay(moment, seed, { used, recent })
    if (replay)
      used.set(replay.family, [...used.get(replay.family) ?? [], replay.variation])
    return { ...moment, replay }
  })
}

/** The replays of saved reports, newest report first and its latest moment first: what the next match should not repeat. */
export function recentReplays(reports: readonly MatchReport[]): ReplayHistory['recent'] {
  return [...reports]
    .sort((a, b) => b.playedAt - a.playedAt)
    .flatMap(report => report.moments.filter(moment => moment.replay && !moment.filler).map(moment => moment.replay!).reverse())
    .map(replay => ({ family: replay.family, variation: replay.variation }))
}

/**
 * The chances before kick-off, from the two sides as saved: their attack, defence and formations, and the warm-up
 * bonus. Null when a side's strength was not kept. Close to, not exactly, the odds the app showed: skills that change
 * expected goals are not in a snapshot.
 */
export function snapshotOdds(ours: MatchTeamSnapshot, theirs: MatchTeamSnapshot, config: GameConfig, warmupBonus = 0): Odds | null {
  if (ours.att === null || ours.def === null || theirs.att === null || theirs.def === null)
    return null
  return matchOdds({ formation: ours.formation, att: ours.att, def: ours.def }, { formation: theirs.formation, att: theirs.att, def: theirs.def }, config, warmupBonus)
}

/** Builds a match's first report. The written report is told exactly as the app tells it, from the same seed. */
export function buildMatchReport(input: ReportInput): MatchReport {
  const { fixture } = input
  return {
    version: REPORT_VERSION,
    id: input.id,
    revision: 1,
    competition: input.competition,
    playedAt: input.playedAt ?? fixture.kickoffAt,
    ours: input.ours,
    theirs: input.theirs,
    score: [fixture.goalsFor, fixture.goalsAgainst],
    result: fixture.result,
    decidedBy: input.decidedBy ?? null,
    shootout: input.shootout ?? null,
    advanced: input.advanced ?? null,
    rewards: { coins: fixture.coins, points: fixture.points, promotedTo: fixture.promotedTo },
    odds: input.odds ?? snapshotOdds(input.ours, input.theirs, input.config, fixture.warmupBonus),
    expected: null,
    warmupBonus: fixture.warmupBonus,
    seed: commentarySeed(fixture),
    events: fixture.events.map(event => ({ ...event })),
    moments: reportMoments(fixture, input.ours.name, input.config, input.recent),
  }
}

/** Keep the original action and cast. Score-dependent context only belongs to the original score. */
export function reviseMatchReport(report: MatchReport, fixture: FixtureResult, config: Pick<GameConfig, 'match'>): MatchReport {
  const before = new Map(report.moments.map(moment => [moment.id, moment]))
  const moments = reportMoments(fixture, report.ours.name, config).map((moment) => {
    const kept = before.get(moment.id)
    if (!kept?.play || kept.filler || kept.kind !== moment.kind || kept.side !== moment.side)
      return moment
    const score = moment.score
    if (kept.kind !== 'goal' || (score[0] === kept.score[0] && score[1] === kept.score[1]))
      return { ...kept, score }
    const text = kept.goalText ?? 'Goal!'
    return { ...kept, score, outcome: `${text} (${score[0]}–${score[1]})` }
  })
  return {
    ...report,
    revision: report.revision + 1,
    score: [fixture.goalsFor, fixture.goalsAgainst],
    result: fixture.result,
    rewards: { coins: fixture.coins, points: fixture.points, promotedTo: fixture.promotedTo },
    events: fixture.events.map(event => ({ ...event })),
    moments,
  }
}

/** The report id of a league match, the debut or a friendly, from its fixture number. */
export function fixtureReportId(no: number, debutNo: number): { id: string, competition: MatchCompetition } {
  if (no === debutNo)
    return { id: 'debut', competition: 'debut' }
  return no < 0 ? { id: `friendly:${no}`, competition: 'friendly' } : { id: `league:${no}`, competition: 'league' }
}

/** A side's name, badge and kit, as a history list shows it. */
export type TeamBadge = Pick<MatchTeamSnapshot, 'name' | 'crest' | 'kit'>

/** One line of the match history: enough to list it, without the moments. */
export interface ReportSummary {
  id: string
  competition: MatchCompetition
  revision: number
  playedAt: number
  score: [number, number]
  result: MatchResult
  decidedBy: MatchReport['decidedBy']
  shootout: [number, number] | null
  advanced: boolean | null
  ours: TeamBadge
  theirs: TeamBadge
  favourite: boolean
  /** The moment that mattered (`featuredMoment`), named: "88′ Reyes · Goal". Null in a match with none. */
  key: { id: string, label: string } | null
}

/** The history line of a saved report. */
export function reportSummary(report: MatchReport, favourite: boolean, config: Pick<GameConfig, 'match'>): ReportSummary {
  const badge = (team: MatchTeamSnapshot): TeamBadge => ({ name: team.name, crest: team.crest, kit: team.kit })
  const key = featuredMoment(report, config)
  return { id: report.id, competition: report.competition, revision: report.revision, playedAt: report.playedAt, score: report.score, result: report.result, decidedBy: report.decidedBy, shootout: report.shootout, advanced: report.advanced, ours: badge(report.ours), theirs: badge(report.theirs), favourite, key: key ? { id: key.id, label: momentLabel(report, key) } : null }
}

/** Whether another match can be made a favourite: fewer than `matchday.history.favourites` are already. */
export function canFavourite(favourites: number, config: Pick<GameConfig, 'matchday'>): boolean {
  return favourites < config.matchday.history.favourites
}

/** The history's filters, and the competitions each shows. */
export const HISTORY_FILTERS = {
  all: MATCH_COMPETITIONS,
  league: ['league'],
  cups: ['cup', 'all-comers'],
  gauntlet: ['gauntlet'],
  friendlies: ['friendly', 'debut'],
} as const satisfies Record<string, readonly MatchCompetition[]>

export type HistoryFilter = keyof typeof HISTORY_FILTERS | 'favourites'

/** A page of the match history, newest first. */
export interface ReportPage {
  reports: ReportSummary[]
  page: number
  hasMore: boolean
}

/** A favourite set or cleared: the match, whether it is one now, and how many of how many the club has. */
export interface FavouriteResponse {
  id: string
  favourite: boolean
  favourites: number
  limit: number
}

/** One saved match as read: its report and whether it is a favourite. */
export interface SavedReport {
  report: MatchReport
  favourite: boolean
}
