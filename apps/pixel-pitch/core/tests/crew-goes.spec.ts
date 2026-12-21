import type { FlowContext, SuperMember, Ticket } from '../src'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, evenSnapshot, finishedGo, finishSuperGo, FOOTBALLERS, goCounts, goShare, goStart, newClubState, OPEN_GO, perfectTaps, playConfig, settleSuper, startSuperGo, superComputer, superGoSeed, superSchedule } from '../src'

// A crew arcade go is one go: recorded at its start, played on after a crash only straight away, and checked like the
// daily challenge's scores. Leaving one, or finishing it long after it began, counts 0.

const config = DEFAULT_CONFIG
const WEEK = 2970
const sc = superComputer(1, WEEK, config)
const { kickoffAt, settlesAt, joinedBy } = superSchedule(WEEK, config)
const ticket: Ticket = { id: '1', kind: 'super', cabinet: 'pens', seed: superGoSeed(WEEK, 'pens'), issuedAt: 1_000_000, paid: false, tier: 4 }

describe('starting a go', () => {
  it('is new once, played on while its ticket is the club\'s, and had after that', () => {
    expect(goStart(null, null, ticket.seed)).toBe('new')
    expect(goStart(OPEN_GO, ticket, ticket.seed)).toBe('resume')
    // Left: another play took the club's ticket.
    expect(goStart(OPEN_GO, { seed: 'arcade:kick:9' }, ticket.seed)).toBe('played')
    expect(goStart(OPEN_GO, null, ticket.seed)).toBe('played')
    expect(goStart({ score: 8, max: 10 }, ticket, ticket.seed)).toBe('played')
  })
})

describe('what a go counts for', () => {
  it('is nothing while open or held', () => {
    expect(goCounts({ score: 8, max: 10 })).toBe(true)
    expect(goCounts(OPEN_GO)).toBe(false)
    expect(goCounts({ score: 10, max: 10, held: 'too-regular' })).toBe(false)
    expect(goShare({ score: 8, max: 10 })).toBe(80)
    expect(goShare({ score: 10, max: 10, held: 'late' })).toBe(0)
  })

  it('is held when the play ended long after the go began', () => {
    const play = { score: 9, max: 10, playMs: 20_000 }
    const limit = config.crews.goStartSeconds * 1000
    expect(finishedGo(ticket, play, [], ticket.issuedAt + play.playMs + limit, config)).toEqual({ score: 9, max: 10 })
    expect(finishedGo(ticket, play, [], ticket.issuedAt + play.playMs + limit + 1, config)).toEqual({ score: 9, max: 10, held: 'late' })
  })
})

describe('the Super Computer go', () => {
  const state = { ...newClubState(0, config), lineup: [] as Array<string | null> }
  const ctx = (now: number): FlowContext => ({ state, cards: [], catalogue: FOOTBALLERS, players: () => undefined, config, clubId: 'club', now })

  it('settles a few minutes after kick-off, so a go begun before it can finish', () => {
    expect(settlesAt).toBe(kickoffAt + config.crews.super.settleMinutes * 60_000)
    const begun = startSuperGo(ctx(kickoffAt - 30_000), sc).state.ticket!
    const taps = perfectTaps(begun.cabinet!, begun.seed, playConfig(config, begun))
    const finished = finishSuperGo({ ...ctx(kickoffAt + 30_000), state: { ...state, ticket: begun } }, taps as never)
    expect(finished.extra).toMatchObject({ startedAt: kickoffAt - 30_000, go: { score: finished.extra!.max } })
    expect(finished.extra!.go.held).toBeUndefined()
  })

  it('counts only a finished go that is not held, and plays every game on the week\'s secret', () => {
    const member = (id: string, arcade: SuperMember['arcade']): SuperMember => ({ id, owner: `owner-${id}`, clubName: id, joinedAt: joinedBy - 86_400_000, leftAt: null, lineup: evenSnapshot('1-2-1', sc.entry + 10), arcade })
    const settled = settleSuper('crew', [member('a', { score: 10, max: 10 }), member('b', OPEN_GO), member('c', { score: 10, max: 10, held: 'too-regular' })], sc, config)
    expect(settled.lines.map(line => [line.id, line.arcadeShare]).sort()).toEqual([['a', 1], ['b', 0], ['c', 0]])
    const many = Array.from({ length: 12 }, (_, index) => member(`m${index}`, null))
    const goals = (salt?: string) => settleSuper('crew', many, sc, config, salt).lines.map(line => `${line.id}:${line.goalsFor}`).sort().join(' ')
    expect(goals('secret')).toBe(goals('secret'))
    expect(goals('secret')).not.toBe(goals())
  })
})
