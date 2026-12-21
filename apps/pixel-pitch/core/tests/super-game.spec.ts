import type { FlowContext, SuperMember } from '../src'
import { describe, expect, it } from 'vitest'
import { claimSuperChest, DEFAULT_CONFIG, evenSnapshot, finishSuperGo, FOOTBALLERS, isGameRuleError, newClubState, perfectTaps, playConfig, settleSuper, startSuperGo, superChest, superComputer, superGoSeed, superSchedule, superStanding } from '../src'

const config = DEFAULT_CONFIG
const WEEK = 2970
const sc = superComputer(1, WEEK, config)
const { kickoffAt, joinedBy } = superSchedule(WEEK, config)
const DAY = 86_400_000

function member(id: string, rating: number | null, over: Partial<SuperMember> = {}): SuperMember {
  return {
    id,
    owner: `owner-${id}`,
    clubName: `${id} Town`,
    joinedAt: joinedBy - 3 * DAY,
    leftAt: null,
    lineup: rating === null ? null : evenSnapshot('1-2-1', rating),
    arcade: null,
    ...over,
  }
}

describe('settling a Super Computer week', () => {
  it('plays everyone in the crew at kick-off who joined in time and reaches the entry rating', () => {
    const members = [
      member('a', sc.entry + 10),
      member('b', sc.entry - 1),
      member('c', sc.entry + 5, { joinedAt: joinedBy + 1 }),
      member('d', sc.entry + 5, { leftAt: kickoffAt - 1 }),
      member('e', sc.entry + 5, { leftAt: kickoffAt + 1 }),
      member('f', null),
    ]
    const settled = settleSuper('crew-1', members, sc, config)
    const line = (id: string) => settled.lines.find(entry => entry.id === id)
    expect(line('a')).toMatchObject({ qualified: true, miss: null })
    expect(line('a')!.result).not.toBeNull()
    expect(line('b')).toMatchObject({ qualified: false, miss: 'rating', points: 0, result: null })
    expect(line('c')).toMatchObject({ qualified: false, miss: 'late' })
    // Gone before kick-off: not listed. Left after: still played.
    expect(line('d')).toBeUndefined()
    expect(line('e')).toMatchObject({ qualified: true })
    expect(line('f')).toMatchObject({ qualified: false, miss: 'rating', lineupScore: 0 })
    expect(settled.points).toBe(settled.lines.reduce((sum, entry) => sum + entry.points, 0))
    expect(settleSuper('crew-1', members, sc, config)).toEqual(settled)
  })

  it('counts each qualifier\'s goals, win and arcade go at the style\'s prices, and is beaten at the target', () => {
    const strong = Array.from({ length: 16 }, (_, index) => member(`m${index}`, sc.rating + 30, { arcade: { score: 20, max: 27 } }))
    const settled = settleSuper('crew-2', strong, sc, config)
    for (const line of settled.lines) {
      const arcade = Math.round((20 / 27) * config.crews.super.arcadePoints)
      expect(line.points).toBe(line.goalsFor * sc.style.goalPoints + (line.result === 'win' ? sc.style.winPoints : 0) + arcade)
    }
    expect(settled.beaten).toBe(settled.points >= sc.target)
    expect(settled.beaten).toBe(true)
    // One member alone scores well short of a crew, and a crew under the minimum cannot beat it at all.
    const few = settleSuper('crew-3', strong.slice(0, config.crews.minMembers - 1), sc, { ...config, crews: { ...config.crews, super: { ...config.crews.super, firstTarget: 1 } } } as typeof config)
    expect(few).toMatchObject({ tooFew: true, beaten: false })
    expect(few.points).toBeGreaterThan(0)
  })

  it('says before kick-off who is in, who is close and who joined too late', () => {
    expect(superStanding(sc.entry, joinedBy - 1, sc, config)).toEqual({ in: true, short: 0, late: false })
    expect(superStanding(sc.entry - 2.25, joinedBy - 1, sc, config)).toEqual({ in: false, short: 2.3, late: false })
    expect(superStanding(sc.entry + 9, joinedBy, sc, config)).toEqual({ in: false, short: 0, late: true })
  })
})

describe('the arcade go', () => {
  const state = { ...newClubState(0, config), lineup: [] as Array<string | null> }
  const ctx = (now: number, over: Partial<FlowContext['state']> = {}): FlowContext => ({ state: { ...state, ...over }, cards: [], catalogue: FOOTBALLERS, players: () => undefined, config, clubId: 'club', now })

  it('is one play of the style\'s game on the week\'s shared pattern, replayed by the server', () => {
    const started = startSuperGo(ctx(kickoffAt - DAY), sc).state
    expect(started.ticket).toMatchObject({ kind: 'super', cabinet: sc.cabinet, seed: superGoSeed(WEEK, sc.cabinet) })
    const taps = perfectTaps(sc.cabinet, started.ticket!.seed, playConfig(config, started.ticket))
    const finished = finishSuperGo({ ...ctx(kickoffAt - DAY + 10 * 60_000), state: started }, taps)
    expect(finished.state.ticket).toBeNull()
    expect(finished.extra).toMatchObject({ week: WEEK, cabinet: sc.cabinet, startedAt: kickoffAt - DAY })
    expect(finished.extra!.score).toBe(finished.extra!.max)
  })

  it('cannot start once the game has kicked off', () => {
    let error: unknown
    try {
      startSuperGo(ctx(kickoffAt), sc)
    }
    catch (caught) {
      error = caught
    }
    expect(isGameRuleError(error) && error.code).toBe('super-kicked-off')
  })
})

describe('the chest', () => {
  it('pays the Mark\'s rewards into the club, with the coins and gems in the ledger', () => {
    const state = newClubState(0, config)
    const claimed = claimSuperChest({ state, cards: [], catalogue: FOOTBALLERS, players: () => undefined, config, clubId: 'club', now: 0 }, 3, WEEK)
    const rewards = superChest(3, config)
    expect(claimed.extra!.rewards).toEqual(rewards)
    expect(claimed.state.coins).toBe(state.coins + rewards.find(reward => reward.kind === 'coins')!.amount)
    expect(claimed.state.starPacks).toBe(state.starPacks + 1)
    expect(claimed.ledger!.map(entry => entry.currency).sort()).toEqual(['coins', 'gems'])
  })
})
