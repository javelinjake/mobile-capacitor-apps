import type { MatchTeamSnapshot, ReplayDescriptor } from '@ld/pixel-pitch-core'
import type { Move, Track } from './moves'

/** Reserve the actual participants before assigning the rest of each five to supporting runs. */
export function roster(attack: MatchTeamSnapshot, defence: MatchTeamSnapshot, cast: ReplayDescriptor['cast']) {
  const order = (team: MatchTeamSnapshot, slots: number[]) => {
    const outfield = team.players.filter(player => player.role !== 'GK')
    const priority = slots.map(slot => outfield.find(player => player.slot === slot)).filter(player => !!player)
    return [...new Set([...priority, ...outfield])]
  }
  const a = order(attack, [cast.p, cast.q])
  const d = order(defence, [cast.d])
  return [a[1], a[0], d[0], d[1], a[2], d[2], a[3], d[3], attack.players.find(player => player.role === 'GK'), defence.players.find(player => player.role === 'GK')]
}

/** A wide outlet, recovering marker and the opposite keeper holding position behind the play. */
export function support(move: Move): Track[] {
  const wing = move.target[0] > 0 ? -1 : 1
  return [
    [[0, wing * 10, 19], [move.shoot, wing * 8, 13], [move.impact + 1.4, wing * 6, 10]],
    [[0, wing * 8, 14], [move.shoot + 0.18, wing * 7, 9], [move.impact + 1.4, wing * 5, 7]],
    [[0, 0, 36], [move.shoot, wing, 34], [move.impact + 1.4, 0, 35]],
  ]
}
