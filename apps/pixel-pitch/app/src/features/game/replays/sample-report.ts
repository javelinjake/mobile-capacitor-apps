import type { MatchReport } from '@ld/pixel-pitch-core'
import { buildMatchReport, DEFAULT_CONFIG, evenSnapshot, playSnapshots, rivalSnapshot, teamSnapshot, tieFixture } from '@ld/pixel-pitch-core'

// A made-up match for the replay lab, the same for the same seed: two even sides, the match played by the real
// engine and its report built as the api builds one. Development only: it never reaches a club.

const config = DEFAULT_CONFIG

export function sampleReport(seed: string, rating = 70): MatchReport {
  const ours = evenSnapshot('2-2', rating + 4)
  const theirs = evenSnapshot('1-2-1', rating)
  const outcome = playSnapshots(ours, theirs, `replay-lab:${seed}`, config)
  const fixture = tieFixture({ key: `replay-lab:${seed}`, ours, opponent: { name: 'Emberland', rating, formation: theirs.formation }, outcome, tier: 1, at: 0 })
  return buildMatchReport({
    id: `lab:${seed}`,
    competition: 'friendly',
    fixture,
    ours: teamSnapshot({ name: 'Harbour Town', crest: 0, kit: { primary: '#1b66ef', secondary: '#f2fbff' }, formation: ours.formation, slots: (fixture.squads?.ours ?? []).map(name => ({ name })) }),
    theirs: rivalSnapshot(fixture, { crest: 5, kit: { primary: '#f33a50', secondary: '#24284a' } }),
    config,
  })
}
