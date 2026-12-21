import type { OwnedCard } from './cards'
import type { PlayerLookup } from './club'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { Fielded, PoolPlayer } from './lineup'
import type { Side } from './match'
import type { MatchReport, MatchTeamSnapshot } from './match-report'
import type { FormationId } from './positions'
import { toFielded } from './cards'
import { lineupForMatch } from './club'
import { bestFormation } from './counter-pick'
import { leagueName } from './league-names'
import { scoreLineup, sideOf } from './lineup'
import { expectedPoints, matchOdds } from './match'
import { FORMATIONS, positionFit } from './positions'

// What full time says about the result and the one thing to do next. Each observation is something the saved report
// or the squad proves; an action is offered only when it is open to the club now and would help (a formation only if
// it previews better against this opponent, a line-up review only if a starter is still out of position). A defeat is
// never put on a player: the match engine gives no evidence for it.

export type AdviceAction = 'view-league' | 'change-team' | 'review-lineup' | 'compare-formations' | 'improve-chemistry' | 'improve-squad'

export interface Observation {
  kind: 'promoted' | 'rung-in-reach' | 'out-of-position' | 'better-formation' | 'low-chemistry' | 'underdogs' | 'favourites' | 'scorer' | 'clean-sheet'
  text: string
}

export interface Advice {
  /** One or two, most useful first. */
  observations: Observation[]
  /** The one suggested next step, or null when nothing would help. */
  action: { kind: AdviceAction, label: string, formation?: FormationId } | null
}

/** Below this share of the most chemistry five can have, a side's chemistry is low. */
export const LOW_CHEMISTRY = 0.3
/** A formation must be worth this many more league points a match against the opponent to be suggested. */
export const FORMATION_GAIN = 0.1

const LABELS: Record<AdviceAction, string> = {
  'view-league': 'View the league',
  'change-team': 'Change your team',
  'review-lineup': 'Review line-up',
  'compare-formations': 'Compare formations',
  'improve-chemistry': 'Improve chemistry',
  'improve-squad': 'Strengthen the squad',
}

const listed = (names: readonly string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const surname = (name: string) => name.trim().split(/\s+/).at(-1) ?? name

/** Our starters, as they played, who were out of their position (by the catalogue's positions). */
export function outOfPosition(side: MatchTeamSnapshot, players: PlayerLookup): string[] {
  return side.players.flatMap((slot) => {
    const player = slot.playerId ? players(slot.playerId) : undefined
    return player && positionFit(player, slot.role) < 1 ? [slot.name] : []
  })
}

/** The side as it played, for chemistry: each starter's catalogue nation and team, at their rating on the day. */
function fieldedAsPlayed(side: MatchTeamSnapshot, players: PlayerLookup): Array<Fielded | null> {
  return side.players.map((slot) => {
    const player = slot.playerId ? players(slot.playerId) : undefined
    return player ? { position: player.position, altPosition: player.altPosition, nation: player.nation, rating: slot.rating ?? player.rating, ...(player.team ? { team: player.team } : {}) } : null
  })
}

function chemistryShare(formation: FormationId, fielded: ReadonlyArray<Fielded | null>, config: GameConfig) {
  const score = scoreLineup(formation, fielded, config)
  return score.maxPips > 0 ? score.pips / score.maxPips : 1
}

/** The club now: its footballers as a pool, and its line-up as it would play. */
function squadNow(club: { state: Pick<ClubState, 'formation' | 'lineup' | 'album'>, cards: readonly OwnedCard[] }, players: PlayerLookup, config: GameConfig) {
  const pool: PoolPlayer[] = club.cards.flatMap((card) => {
    const player = players(card.playerId)
    return player ? [{ id: card.id, ...toFielded(card, player, config) }] : []
  })
  return { pool, lineup: lineupForMatch(club.state, club.cards, players, config) }
}

/** A better formation against this opponent from the squad now, or null when the current one is as good. */
function betterFormation(rival: Side, now: ReturnType<typeof squadNow>, config: GameConfig) {
  const bonus = now.lineup.bonus ?? 0
  const current = scoreLineup(now.lineup.formation, now.lineup.players, config, bonus)
  const currentPoints = expectedPoints(matchOdds(sideOf(now.lineup.formation, current), rival, config), config)
  const best = bestFormation(now.pool, rival, config, bonus)[0]
  return best && best.formation !== now.lineup.formation && best.points >= currentPoints + FORMATION_GAIN ? best : null
}

/**
 * Advice for a saved match: observations it proves and at most one action. `club` is the club as it is now; without
 * it nothing about the line-up is suggested.
 */
export function matchAdvice(input: { report: MatchReport, players: PlayerLookup, config: GameConfig, club?: { state: Pick<ClubState, 'formation' | 'lineup' | 'album'>, cards: readonly OwnedCard[] } }): Advice {
  const { report, players, config } = input
  const [ours, theirs] = report.score
  const observations: Observation[] = []
  let action: Advice['action'] = null
  const offer = (kind: AdviceAction, formation?: FormationId) => {
    action ??= { kind, label: LABELS[kind], ...(formation ? { formation } : {}) }
  }
  const now = input.club ? squadNow(input.club, players, config) : null

  if (report.rewards.promotedTo !== null) {
    observations.push({ kind: 'promoted', text: `You are up to ${leagueName(report.rewards.promotedTo, config)}.` })
    offer('view-league')
  }
  if (report.competition === 'gauntlet' && report.advanced === false && theirs - ours <= 1) {
    observations.push({ kind: 'rung-in-reach', text: 'One goal was the difference: this rung is within reach.' })
    offer('change-team')
  }

  if (report.result !== 'win') {
    const out = outOfPosition(report.ours, players)
    if (out.length > 0) {
      const names = out.map(surname)
      observations.push({ kind: 'out-of-position', text: out.length === 1 ? `${names[0]} played out of position.` : out.length <= 3 ? `${listed(names)} played out of position.` : `${out.length} of your starters played out of position.` })
      const still = now && now.lineup.players.some((player, slot) => player && positionFit(player, FORMATIONS[now.lineup.formation].roles[slot]) < 1)
      if (still)
        offer('review-lineup')
    }
    const rival = report.theirs.att !== null && report.theirs.def !== null ? { formation: report.theirs.formation, att: report.theirs.att, def: report.theirs.def } : null
    const better = now && rival ? betterFormation(rival, now, config) : null
    if (better) {
      observations.push({ kind: 'better-formation', text: `${FORMATIONS[better.formation].name} would do better against ${report.theirs.name}.` })
      offer('compare-formations', better.formation)
    }
    if (chemistryShare(report.ours.formation, fieldedAsPlayed(report.ours, players), config) < LOW_CHEMISTRY) {
      observations.push({ kind: 'low-chemistry', text: 'This five shared little chemistry.' })
      if (now && chemistryShare(now.lineup.formation, now.lineup.players, config) < LOW_CHEMISTRY)
        offer('improve-chemistry')
    }
    if (report.odds && report.odds.win < 0.3) {
      observations.push({ kind: 'underdogs', text: `${report.theirs.name} were the stronger side before kick-off.` })
      offer('improve-squad')
    }
    else if (report.odds && report.odds.win > 0.6 && report.result === 'loss') {
      observations.push({ kind: 'favourites', text: 'You were favourites before kick-off. Upsets happen.' })
    }
  }

  // A win or a draw says what went right, from the report.
  const scorers = new Map<string, number>()
  for (const moment of report.moments) {
    if (moment.kind === 'goal' && moment.side === 'for' && !moment.filler && moment.play?.family !== 'ownGoal' && moment.cast) {
      const name = report.ours.players[moment.cast.p]?.name
      if (name)
        scorers.set(name, (scorers.get(name) ?? 0) + 1)
    }
  }
  const top = [...scorers].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  if (top && top[1] >= 2)
    observations.push({ kind: 'scorer', text: `${surname(top[0])} scored ${top[1] === 2 ? 'twice' : `${top[1]} goals`}.` })
  if (theirs === 0 && report.result !== 'loss')
    observations.push({ kind: 'clean-sheet', text: 'Nothing got past your defence.' })

  return { observations: observations.slice(0, 2), action }
}
