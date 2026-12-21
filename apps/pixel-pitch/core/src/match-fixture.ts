import type { FixtureResult } from './league'
import type { MatchOutcome } from './match'
import type { FormationId } from './positions'
import type { LineupSnapshot } from './snapshot'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { inventName, NATIONS } from './catalogue'
import { FORMATIONS } from './positions'

/** Matches saved before squads were recorded have none: give them plain names so a report can still be written. */
export function reportable(fixture: FixtureResult): FixtureResult {
  if (fixture.squads && fixture.formation)
    return fixture
  const named = (roles: readonly string[], prefix: string) => roles.map((role, index) => `${prefix} ${role.toLowerCase()} ${index + 1}`)
  return {
    ...fixture,
    formation: fixture.formation ?? '2-2',
    squads: fixture.squads ?? { ours: named(FORMATIONS[fixture.formation ?? '2-2'].roles, 'Our'), theirs: named(FORMATIONS[fixture.rival.formation].roles, 'Their') },
  }
}

/** The side a cup tie was against, as known: its name and rating, and the side it played if known. */
export interface TieSide {
  name: string
  rating: number
  formation?: FormationId
  names?: Array<string | null>
}

/**
 * Names for a side, slot by slot: its own where known, else invented (the same every time for that side), as a league
 * rival's are, so a computer side's players read as people in the report.
 */
function fillNames(names: ReadonlyArray<string | null> | undefined, formation: FormationId, seed: string) {
  const rng = createRng(hashSeed('cup-squad', seed))
  return FORMATIONS[formation].roles.map((_, index) => names?.[index] ?? inventName(rng, rng.int(0, NATIONS.length - 1)))
}

/**
 * A cup tie (a level cup, the All-Comers Cup or the Gauntlet) as a fixture the match report can tell: our side as it
 * played, theirs as drawn, and the match itself. `no` is negative and unique to the tie, so it never meets a league
 * match; nothing here is league points or coins. The app and the api build it the same way, so a saved report reads as
 * the one watched.
 */
export function tieFixture(input: { key: string, ours: LineupSnapshot, opponent: TieSide, outcome: MatchOutcome, tier: number, at: number }): FixtureResult {
  const { ours, opponent, outcome } = input
  const theirFormation = opponent.formation ?? '2-2'
  return {
    no: -1000 - (hashSeed('cup-tie', input.key) % 1_000_000),
    formation: ours.formation,
    squads: { ours: fillNames(ours.names, ours.formation, `${input.key}:ours`), theirs: fillNames(opponent.names, theirFormation, opponent.name) },
    tier: input.tier,
    kickoffAt: input.at,
    rival: { index: hashSeed('cup-rival', opponent.name) % 64, name: opponent.name, formation: theirFormation, rating: opponent.rating, att: opponent.rating, def: opponent.rating },
    goalsFor: outcome.goalsFor,
    goalsAgainst: outcome.goalsAgainst,
    result: outcome.result,
    points: 0,
    coins: 0,
    events: outcome.events,
    warmupBonus: 0,
    promotedTo: null,
  }
}

/** The key a level cup's tie is told by, and its report's id: the cup, its week and start, and the round. */
export const cupTieKey = (run: { cup: string, week: number, startDay: number }, round: number) => `cup:${run.cup}:${run.week}:${run.startDay}:${round}`

/** The key an All-Comers Cup tie is told by, and its report's id. */
export const allComersTieKey = (week: number, round: number) => `all-comers:${week}:${round}`

/** The seed a fixture's written report is told with: the same on the phone and in a saved report. */
export const commentarySeed = (fixture: Pick<FixtureResult, 'no' | 'kickoffAt'>) => `${fixture.no}:${fixture.kickoffAt}`
