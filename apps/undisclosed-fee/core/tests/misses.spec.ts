import { describe, expect, it } from 'vitest'
import { parseConfig } from '../src/config'
import { football } from '../src/editions/football'
import { describeMiss, jointBids, MISS_KINDS, missKey, missKind, missView } from '../src/misses'

const config = football.config

const player = (id: string, fame = 50) => ({ id, kind: 'player' as const, fame })
const playerQuestion = { answerType: 'player' as const, answers: [{ person: 'kane', share: 0.4 }] }

describe('kinds of miss', () => {
  it('is not a miss for a valid answer', () => {
    expect(missKind({ panic: null, person: player('kane'), question: playerQuestion, config })).toBeNull()
  })

  it('calls running out of time, or giving up, late', () => {
    expect(missKind({ panic: 'timeout', person: null, config })?.kind).toBe('late')
  })

  it('calls a skip the intern\'s signing, with its own jokes', () => {
    expect(missKind({ panic: 'skip', person: null, config })?.kind).toBe('intern')
    const miss = describeMiss({ panic: 'skip', config, key: '2026-12-03:jake:1' })!
    expect(miss.tag).toBe('Intern')
    expect(config.misses.copy.intern.lines).toContain(miss.line)
  })

  it('keeps the intern\'s jokes when a saved config was written before skips existed', () => {
    const { intern: _intern, ...older } = config.misses.copy
    expect(parseConfig({ misses: { copy: older } }, football).misses.copy.intern.tag).toBe('Intern')
  })

  it('calls a manager for a player question the wrong job, and says which way round', () => {
    const found = missKind({ panic: 'wrong', person: { id: 'fergie', kind: 'manager', fame: 99 }, question: playerQuestion, config })
    expect(found).toEqual({ kind: 'wrong-job', vars: { picked: 'manager', wanted: 'player' } })
    expect(missView('wrong-job', 'k', config, found!.vars).line).not.toMatch(/\{/)
    const roles = [{ id: 'boss', singular: 'team boss' }, { id: 'engineer', singular: 'engineer' }]
    const said = missView('wrong-job', 'k', { ...config, misses: { ...config.misses, copy: { ...config.misses.copy, 'wrong-job': { tag: 'Wrong job', lines: ['That is {picked}, not {wanted}.'] } } } }, { picked: 'boss', wanted: 'engineer' }, roles)
    expect(said.line).toBe('That is a team boss, not an engineer.')
    expect(missKind({ panic: 'wrong', person: { id: 'fergie', kind: 'manager', fame: 99 }, question: { answerType: 'any' }, config })?.kind).toBe('big-name')
  })

  it('names another question only when it may be named', () => {
    const other = { index: 2, question: { answers: [{ person: 'tugay', share: 0.01 }] } }
    expect(missKind({ panic: 'wrong', person: player('tugay'), question: playerQuestion, namedQuestions: [other], config })).toEqual({ kind: 'wrong-question', vars: { question: 2 } })
    // A question still to come is not passed in, so it is never given away.
    expect(missKind({ panic: 'wrong', person: player('tugay'), question: playerQuestion, namedQuestions: [], config })?.kind).toBe('flop')
  })

  it('tells a big name from a flop by how well known they are', () => {
    expect(missKind({ panic: 'wrong', person: player('beckham', config.misses.bigNameFame), question: playerQuestion, config })?.kind).toBe('big-name')
    expect(missKind({ panic: 'wrong', person: player('nobody', config.misses.bigNameFame - 1), question: playerQuestion, config })?.kind).toBe('flop')
  })
})

describe('the joke', () => {
  it('picks the same line for the same key, wherever it runs', () => {
    const key = missKey('2026-12-02', '7', 1)
    expect(missView('flop', key, config)).toEqual(missView('flop', key, config))
    expect(config.misses.copy.flop.lines).toContain(missView('flop', key, config).line)
  })

  it('uses more than one line across a day of misses', () => {
    const lines = new Set(Array.from({ length: 40 }, (_, user) => missView('flop', missKey('2026-12-02', String(user), 0), config).line))
    expect(lines.size).toBeGreaterThan(2)
  })

  it('fills the question number and the mates', () => {
    for (let user = 0; user < 20; user++) {
      expect(missView('wrong-question', String(user), config, { question: 2 }).line).toMatch(/question 3/)
      expect(missView('joint-bid', String(user), config, { mates: 'Rich and Tom' }).line).toMatch(/Rich and Tom/)
    }
  })

  it('describes a signing in one call', () => {
    expect(describeMiss({ panic: 'timeout', config, key: 'a' })).toMatchObject({ kind: 'late', tag: 'Fax late' })
    expect(describeMiss({ panic: null, config, key: 'a' })).toBeNull()
  })

  it('has a short tag and a line for every kind', () => {
    for (const kind of MISS_KINDS) {
      expect(config.misses.copy[kind].tag.length).toBeLessThanOrEqual(10)
      expect(config.misses.copy[kind].lines.length).toBeGreaterThan(0)
    }
  })

  it('refuses a config with a kind left out', () => {
    const copy = { ...config.misses.copy, flop: { tag: 'Flop', lines: [] } }
    expect(() => parseConfig({ ...config, misses: { ...config.misses, copy } }, football)).toThrow(/misses\.copy\.flop/)
  })
})

describe('joint bids', () => {
  it('pairs up mates who made the same wrong pick, and nobody else', () => {
    const bids = jointBids([
      { userId: '1', name: 'Jake', personId: 'dyer', panic: 'wrong' },
      { userId: '2', name: 'Rich', personId: 'dyer', panic: 'wrong' },
      { userId: '3', name: 'Tom', personId: 'dyer', panic: 'wrong' },
      { userId: '4', name: 'Sam', personId: 'kane', panic: null },
      { userId: '5', name: 'Ali', personId: 'kane', panic: null },
      { userId: '6', name: 'Bo', personId: null, panic: 'timeout' },
      { userId: '7', name: 'Cy', personId: null, panic: 'timeout' },
    ])
    expect(bids.get('1')).toEqual(['Rich', 'Tom'])
    expect(bids.get('3')).toEqual(['Jake', 'Rich'])
    expect([...bids.keys()].sort()).toEqual(['1', '2', '3'])
  })
})
