import { describe, expect, it } from 'vitest'
import config from '../src/packs/football/config'
import { footballDomain } from '../src/packs/football/domain'
import { factTemplates } from '../src/packs/football/templates'
import { difficultyOf, draftShares, gateAnswers, gateShares, shareWeight } from '../src/rules'
import { ruleFlags } from '../src/steps/check'
import { backing } from '../src/steps/verify'

const many = (n: number, fame: number) => Array.from({ length: n }, () => fame)

describe('share formula', () => {
  // The spec's worked example: the Golden Boot, 14 winners whose weights total 23.6.
  const named = [
    { id: 'shearer', fame: 95, relevance: 5 },
    { id: 'ronaldo', fame: 99, relevance: 4 },
    { id: 'phillips', fame: 60, relevance: 4 },
    { id: 'dublin', fame: 65, relevance: 1 },
  ]
  const rest = (23.6 - named.reduce((sum, a) => sum + shareWeight(a.fame, a.relevance, config), 0)) / 10
  const others = Array.from({ length: 10 }, (_, i) => ({ id: `other${i}`, fame: 100 * Math.cbrt(rest / 3), relevance: 4 }))
  const shares = draftShares([...named, ...others], 'easy', config)
  const percent = (id: string) => Number((shares.get(id)! * 100).toFixed(1))

  it('reproduces the worked example', () => {
    expect(percent('shearer')).toBeCloseTo(24.7, 1)
    expect(percent('ronaldo')).toBeCloseTo(10.5, 1)
    expect(percent('phillips')).toBeCloseTo(2.3, 1)
    expect(shares.get('dublin')! * 100).toBeCloseTo(0.05, 1)
  })

  it('keeps a pinned share and spreads what it leaves', () => {
    const pinned = draftShares([{ ...named[3]!, pinned: 0.3 }, ...named.slice(0, 3)], 'easy', config)
    expect(pinned.get('dublin')).toBe(0.3)
    const rest = ['shearer', 'ronaldo', 'phillips'].map(id => pinned.get(id)!)
    expect(rest.reduce((sum, s) => sum + s, 0)).toBeLessThanOrEqual(0.85 - 0.3 + 1e-9)
    expect(rest[0]).toBeGreaterThan(rest[2]!)
  })

  it('never totals more than the share who answer rightly, and gives nobody zero', () => {
    const tiny = Array.from({ length: 2000 }, (_, i) => ({ id: `t${i}`, fame: 1, relevance: 1 }))
    for (const [difficulty, answers] of [['easy', [...named, ...tiny]], ['medium', named]] as const) {
      const out = [...draftShares([...answers], difficulty, config).values()]
      expect(out.reduce((sum, s) => sum + s, 0)).toBeLessThanOrEqual(config.shares.correctRate[difficulty] + 1e-9)
      expect(Math.min(...out)).toBeGreaterThan(0)
    }
  })
})

describe('gate rules', () => {
  // Asks for three well-known answers whatever the shipped setting, so the count itself is tested.
  const strict = { ...config, gate: { ...config.gate, obvious: { count: 3, fame: 75 } } }
  const sound = [...many(3, 90), ...many(7, 30)]

  it('passes a sound candidate', () => {
    expect(gateAnswers(sound, strict)).toEqual([])
    expect(gateShares([0.2, 0.15, ...many(5, 0.005)], config)).toEqual([])
  })

  it('too few answers', () => {
    expect(gateAnswers(sound.slice(0, 9), strict)).toEqual(['too-few-answers'])
  })

  it('no obvious answers', () => {
    expect(gateAnswers([...many(2, 90), ...many(8, 74)], strict)).toEqual(['no-obvious-answers'])
  })

  it('an answer that is not in the pool', () => {
    expect(gateAnswers([...sound, null], strict)).toEqual(['unknown-entity'])
  })

  it('no marquee names', () => {
    expect(gateShares([0.2, 0.09, ...many(5, 0.005)], config)).toEqual(['no-marquee'])
  })

  it('no long tail', () => {
    expect(gateShares([0.2, 0.15, ...many(4, 0.005)], config)).toEqual(['no-long-tail'])
  })

  it('is easy when the five best known average 80', () => {
    expect(difficultyOf([90, 85, 80, 75, 70, 1, 1], config)).toBe('easy')
    expect(difficultyOf([90, 85, 80, 75, 69], config)).toBe('medium')
  })
})

describe('who backs an answer', () => {
  const claims = new Map([
    [1, { tie: 'p played_for a', sources: ['one'] }],
    [2, { tie: 'p played_for a', sources: ['two'] }],
    [3, { tie: 'p played_for b', sources: ['one', 'two'] }],
    [4, { tie: 'p played_for c', sources: ['two'] }],
  ])
  const ask = (factIds: number[], min = 1, listId: string | null = null, checked: string | null = null) => backing({ factIds, listId }, claims, new Map([['l', checked]]), min, id => (id === 'lists' ? 3 : 2))

  it('counts a source that holds any spell of every tie', () => {
    expect(ask([1, 2, 3], 2)).toEqual({ backedBy: ['one', 'two'], verified: true })
  })

  it('lets two halves be backed by two sources, but each needs the sources asked for', () => {
    expect(ask([1, 4])).toEqual({ backedBy: ['one', 'two'], verified: true })
    expect(ask([1, 4], 2).verified).toBe(false)
    expect(ask([1, 3], 2)).toEqual({ backedBy: ['one'], verified: false })
  })

  it('takes a list only once a person has checked it', () => {
    expect(ask([], 1, 'l').verified).toBe(false)
    expect(ask([], 2, 'l', '2027-01-01').verified).toBe(true)
  })
})

describe('the game\'s own people', () => {
  const mine = { id: 'lionel-messi', kind: 'person', name: 'Lionel Messi', birthDate: null, meta: { seedId: 'lionel-messi' } }
  const found = (article: string) => footballDomain.autoMatch!({ source: 'wikidata', externalId: 'Q1', kind: 'person', name: 'Lionel Messi', meta: { article } }, [mine])

  it('joins the article of the bare name, even when the game list loaded first', () => {
    expect(found('Lionel Messi')).toBe('lionel-messi')
  })

  it('leaves any other namesake for a person to decide', () => {
    expect(found('Lionel Messi (footballer, born 1990)')).toBeNull()
  })

  it('says a list is short while someone it names waits to be matched', () => {
    const question = { templateId: 'honour-player', slotEntities: ['honour:x'] } as unknown as Parameters<typeof ruleFlags>[1]
    expect(ruleFlags(factTemplates, question, [], new Set(), new Set(), new Set(['honour:x']))).toEqual(['waiting-on-duplicates'])
    expect(ruleFlags(factTemplates, { ...question, templateId: 'played-for-both' }, [], new Set(), new Set(), new Set(['honour:x']))).toEqual([])
  })
})
