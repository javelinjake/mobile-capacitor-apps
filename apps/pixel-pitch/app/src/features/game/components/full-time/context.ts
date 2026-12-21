import type { FixtureResult, FullTimeContext } from '@ld/pixel-pitch-core'

/**
 * What full time knows of the club's league form before this match, from the fixtures the app holds. A first clean
 * sheet is claimed only when every earlier match is there to check.
 */
export function leagueContext(fixture: FixtureResult, fixtures: readonly FixtureResult[] | undefined): FullTimeContext {
  if (fixture.no < 0 || !fixtures)
    return {}
  const earlier = fixtures.filter(entry => entry.no >= 0 && entry.no < fixture.no).sort((a, b) => b.no - a.no)
  const complete = new Set(earlier.map(entry => entry.no)).size === fixture.no
  return {
    form: earlier.map(entry => entry.result),
    ...(complete ? { cleanSheetsBefore: earlier.filter(entry => entry.goalsAgainst === 0).length } : {}),
  }
}
