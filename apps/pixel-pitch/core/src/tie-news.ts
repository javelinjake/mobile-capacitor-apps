import type { ClubState, CupRun, CupTie } from './club-state'
import type { CupOpponent } from './cup'
import type { MatchOutcome } from './match'
import type { TieSide } from './match-fixture'
import type { MatchCompetition, MatchReport } from './match-report'
import type { FormationId } from './positions'
import type { LineupSnapshot } from './snapshot'
import { cupTieKey } from './match-fixture'

// Knockout ties (level cups, the All-Comers Cup, the Gauntlet) as the rules settle them, for their reports. The rules
// know the match but not the club's name and badge, so they describe each tie (`TieNews`) and whoever saves the club
// (the api, or the offline game) writes the report with the club's look. A level cup tie that goes to a shoot-out is
// reported when it is played, and settled when the shoot-out or the ratings decide it.

/** How a tie was decided, beside its score. */
export interface TieSettlement {
  decidedBy: MatchReport['decidedBy']
  shootout: MatchReport['shootout']
  advanced: boolean | null
}

/** A tie played: everything its report needs but the club's look. */
export interface TieGame {
  kind: 'played'
  /** The report's id. */
  id: string
  /** The key its fixture is told by (`tieFixture`), the same as the app's, so the report reads as the one watched. */
  key: string
  competition: Extract<MatchCompetition, 'cup' | 'all-comers' | 'gauntlet'>
  /** Our side by card id, as it played. */
  side: { formation: FormationId, lineup: Array<string | null> }
  /** Our side as the match played it (names, and the strength the tie was played at). */
  snapshot: LineupSnapshot
  /** Our strength in the tie, when it is not the line-up's own (the Gauntlet's boost). */
  strength?: number
  opponent: TieSide
  /** Another player's club: its badge and kit. */
  opponentLook?: { crest: number, kitPrimary: string, kitSecondary: string }
  outcome: MatchOutcome
  tier: number
  at: number
  /** How it was decided; null for a level cup tie waiting for its shoot-out. */
  settled: TieSettlement | null
}

/** A tie reported earlier, now decided. */
export interface TieDecided {
  kind: 'settled'
  id: string
  settled: TieSettlement
}

export type TieNews = TieGame | TieDecided

/** How a level cup's tie was decided: in normal time, on a shoot-out (on ratings if still level) or on ratings. */
export function cupTieSettlement(tie: Pick<CupTie, 'shootout' | 'result'>): TieSettlement {
  const advanced = tie.result === 'win'
  if (!tie.shootout)
    return { decidedBy: null, shootout: null, advanced }
  if (tie.shootout === 'ratings')
    return { decidedBy: 'ratings', shootout: null, advanced }
  const { for: scored, against } = tie.shootout
  return { decidedBy: scored === against ? 'ratings' : 'shootout', shootout: [scored, against], advanced }
}

/** A tie decided in normal time, or on ratings after a level game: the All-Comers Cup's way. */
export const ratingsSettlement = (outcome: Pick<MatchOutcome, 'goalsFor' | 'goalsAgainst'>, won: boolean): TieSettlement => ({ decidedBy: outcome.goalsFor === outcome.goalsAgainst ? 'ratings' : null, shootout: null, advanced: won })

/** The side a cup tie was against, as the report names it. */
export function tieOpponent(opponent: CupOpponent): Pick<TieGame, 'opponent' | 'opponentLook'> {
  return {
    opponent: { name: opponent.name, rating: opponent.rating, formation: opponent.lineup.formation, names: [...opponent.lineup.names] },
    ...(opponent.club ? { opponentLook: { ...opponent.club } } : {}),
  }
}

/** A level cup's tie as played on the club's league line-up. */
export function cupTieGame(input: { run: Pick<CupRun, 'cup' | 'week' | 'startDay'>, round: number, state: Pick<ClubState, 'formation' | 'lineup' | 'league'>, snapshot: LineupSnapshot, opponent: CupOpponent, outcome: MatchOutcome, at: number, tie: CupTie | null }): TieGame {
  const id = cupTieKey(input.run, input.round)
  return {
    kind: 'played',
    id,
    key: id,
    competition: 'cup',
    side: { formation: input.state.formation, lineup: [...input.state.lineup] },
    snapshot: input.snapshot,
    ...tieOpponent(input.opponent),
    outcome: input.outcome,
    tier: input.state.league.tier,
    at: input.at,
    settled: input.tie ? cupTieSettlement(input.tie) : null,
  }
}
