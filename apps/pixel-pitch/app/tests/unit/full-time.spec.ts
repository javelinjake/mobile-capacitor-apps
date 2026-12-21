import type { FixtureResult, ReportMoment } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, fullTime, momentLabel, momentName } from '@ld/pixel-pitch-core'
import { describe, expect, it } from 'vitest'
import { leagueContext } from '@/features/game/components/full-time/context'
import { sampleReport } from '@/features/game/replays/sample-report'

const fixture = (no: number, result: FixtureResult['result'], goalsAgainst = 1) => ({ no, result, goalsAgainst }) as FixtureResult

describe('full time on the match screen', () => {
  it('reads league form newest first, and claims a first clean sheet only with every earlier match to hand', () => {
    const all = [fixture(0, 'loss'), fixture(1, 'loss'), fixture(2, 'win', 0)]
    expect(leagueContext(fixture(3, 'loss'), all)).toEqual({ form: ['win', 'loss', 'loss'], cleanSheetsBefore: 1 })
    expect(leagueContext(fixture(3, 'loss'), all.slice(1))).toEqual({ form: ['win', 'loss'] })
    expect(leagueContext(fixture(-2, 'win'), all)).toEqual({})
  })

  it('names the scorer of a goal and the keeper of a save', () => {
    const report = sampleReport('labels')
    const chance = (kind: string) => report.moments.find(moment => moment.kind === kind && moment.replay && moment.play?.family !== 'ownGoal') as ReportMoment | undefined
    const goal = chance('goal')
    if (goal) {
      const side = goal.side === 'for' ? report.ours : report.theirs
      expect(momentLabel(report, goal)).toBe(`${goal.minute}′ ${side.players[goal.cast!.p].name.split(' ').at(-1)} · Goal`)
    }
    const save = chance('save')
    if (save) {
      const keeper = (save.side === 'for' ? report.theirs : report.ours).players[save.cast!.gk].name
      expect(momentName(report, save)).toBe(keeper.split(' ').at(-1))
    }
  })

  it('features a moment of a sample match that the replay can draw', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const shown = fullTime(sampleReport(seed), DEFAULT_CONFIG)
      if (shown.featured)
        expect(shown.featured.replay).not.toBeNull()
      expect(shown.reel.length).toBeLessThanOrEqual(5)
    }
  })
})
