import { describe, expect, it } from 'vitest'
import { rollbackOwned } from '../src/object/rollback-owned'

interface Club {
  club: { id: number, version: number, state: { coins: number, lineup: Array<string | null>, locked: string[], careers: Record<string, { goals: number, shirt: string | null }> } }
  cards: Array<{ id: string }>
}

const base: Club = {
  club: { id: 1, version: 4, state: { coins: 100, lineup: ['a', 'b'], locked: [], careers: { a: { goals: 3, shirt: null }, b: { goals: 1, shirt: null } } } },
  cards: [{ id: 'a' }, { id: 'b' }],
}
const withState = (from: Club, state: Partial<Club['club']['state']>): Club => ({ ...from, club: { ...from.club, state: { ...from.club.state, ...state } } })
/** What the server answers: parsed afresh, so nothing in it is the same object as anything here. */
const fromServer = (club: Club): Club => JSON.parse(JSON.stringify(club)) as Club

describe('undoing a failed optimistic edit', () => {
  it('puts back what the edit changed when nothing happened since', () => {
    const optimistic = withState(base, { lineup: ['b', 'a'] })
    expect(rollbackOwned(base, optimistic, optimistic)).toEqual(base)
  })

  it('keeps a newer answer from the server whole: its balance, squad and careers', () => {
    const optimistic = withState(base, { lineup: ['b', 'a'] })
    // A reward landed while the line-up was being saved: the server's club never had the new line-up.
    const rewarded = fromServer({ ...withState(base, { coins: 250 }), club: { ...withState(base, { coins: 250 }).club, version: 5 }, cards: [...base.cards, { id: 'c' }] })
    const after = rollbackOwned(base, optimistic, rewarded)
    expect(after).toBe(rewarded)
  })

  it('undoes only its own change when another edit was made on top', () => {
    const lockOptimistic = withState(base, { locked: ['a'] })
    // A shirt change made after the lock, on top of it.
    const careers = { ...lockOptimistic.club.state.careers, b: { ...lockOptimistic.club.state.careers.b, shirt: 'gold' } }
    const shirtOnTop = withState(lockOptimistic, { careers })
    const after = rollbackOwned(base, lockOptimistic, shirtOnTop)
    expect(after.club.state.locked).toEqual([])
    expect(after.club.state.careers.b.shirt).toBe('gold')
  })

  it('undoes one player\'s shirt and leaves another\'s, edited on top, alone', () => {
    const first = withState(base, { careers: { ...base.club.state.careers, a: { ...base.club.state.careers.a, shirt: 'red' } } })
    const second = withState(first, { careers: { ...first.club.state.careers, b: { ...first.club.state.careers.b, shirt: 'blue' } } })
    const after = rollbackOwned(base, first, second)
    expect(after.club.state.careers.a.shirt).toBeNull()
    expect(after.club.state.careers.b.shirt).toBe('blue')
  })

  it('leaves the server\'s value alone even when it equals what the edit wrote', () => {
    const optimistic = withState(base, { careers: { ...base.club.state.careers, a: { ...base.club.state.careers.a, shirt: 'red' } } })
    const confirmedElsewhere = fromServer(optimistic)
    expect(rollbackOwned(base, optimistic, confirmedElsewhere)).toBe(confirmedElsewhere)
  })

  it('removes a key the edit added', () => {
    const optimistic = withState(base, { careers: { ...base.club.state.careers, z: { goals: 0, shirt: 'red' } } })
    expect(rollbackOwned(base, optimistic, optimistic).club.state.careers).toEqual(base.club.state.careers)
  })
})
