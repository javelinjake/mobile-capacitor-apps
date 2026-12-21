import { describe, expect, it } from 'vitest'
import { kickOffAnswered, kickOffFor, nextGauntletMatchId, pendingKickOff } from '@/features/game/lib/gauntlet-kickoff'

// Kicking off a Gauntlet match: one key and one team for the next match until the server answers, so a resend after a
// lost answer is answered with the first kick-off's match and never starts a second one.

const team = (name: string) => ({ formation: '2-2' as never, lineup: [name, null, null, null, null] })

describe('kicking off a Gauntlet match', () => {
  it('names the next match from this week\'s run, or the week\'s first', () => {
    expect(nextGauntletMatchId(9, 'mixed', null)).toBe('9:mixed:0')
    expect(nextGauntletMatchId(9, 'mixed', { week: 9, played: 4 })).toBe('9:mixed:4')
    expect(nextGauntletMatchId(9, 'mixed', { week: 8, played: 4 })).toBe('9:mixed:0')
  })

  it('sends the first key and team again until answered, then a new kick-off', () => {
    const first = kickOffFor(1, 'mixed', '9:mixed:0', team('a'))
    const again = kickOffFor(1, 'mixed', '9:mixed:0', team('changed since'))
    expect(again).toBe(first)
    expect(again.team.lineup[0]).toBe('a')
    expect(pendingKickOff(1, 'mixed')).toBe(first)

    kickOffAnswered(1, 'mixed', '9:mixed:0')
    expect(pendingKickOff(1, 'mixed')).toBeUndefined()
    expect(kickOffFor(1, 'mixed', '9:mixed:0', team('b')).key).not.toBe(first.key)
  })

  it('keeps clubs and ladders apart, and starts again once the run has moved on', () => {
    const mine = kickOffFor(2, 'mixed', '9:mixed:3', team('a'))
    const other = kickOffFor(3, 'mixed', '9:mixed:3', team('b'))
    const nations = kickOffFor(2, 'nations', '9:nations:0', team('c'))
    expect(new Set([mine.key, other.key, nations.key]).size).toBe(3)
    // The run has played that match since (another device): the next kick-off is for the next match.
    const next = kickOffFor(2, 'mixed', '9:mixed:4', team('d'))
    expect(next.key).not.toBe(mine.key)
    // An answer for an older match does not drop the newer kick-off.
    kickOffAnswered(2, 'mixed', '9:mixed:3')
    expect(pendingKickOff(2, 'mixed')).toBe(next)
  })
})
