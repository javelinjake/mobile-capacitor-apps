import type { MockSessionStorage } from '@ld/api-client'
import type { SplitTo } from '@/lib/family/family-api'
import { GIVING, HOUR, indexFamily, MINUTE, treeAround } from '@ld/mother-dough-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { skipTime } from '@/lib/clock'
import { createMockFamily, MOCK_CODE } from '@/lib/family/family.mock'
import { refusalOf } from '@/lib/family/refusals'

const refusal = (asking: Promise<unknown>) => asking.then(() => 'said yes', refusalOf)
const DAY_ONE = '2026-12-26'

/** The pretend server stands in for the real one in every other test, so it has to say no to the same things. */
describe('the pretend family', () => {
  let family: ReturnType<typeof createMockFamily>
  beforeEach(() => {
    const kept = new Map<string, string>()
    const storage: MockSessionStorage = { getItem: key => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), removeItem: key => void kept.delete(key) }
    family = createMockFamily(() => storage)
  })
  const takeHome = (ref = MOCK_CODE, name = 'Gerald') => family.takeHome({ ref, name, day: DAY_ONE }, 'key')
  const split = (to: SplitTo) => family.split(to, 'key')

  it('has a link with a fifth generation piece behind it, and a family of 41 once he’s in it', async () => {
    expect(await family.look(MOCK_CODE.toLowerCase())).toMatchObject({ generation: 5, founder: 'moira', living: 40, isOpened: false, from: { name: 'Priya’s' } })
    expect(await takeHome()).toMatchObject({ name: 'Gerald', generation: 5, founder: 'moira' })
    const { living, relatives, mine } = await family.family()
    expect(living).toBe(41)
    expect(treeAround(indexFamily(relatives), mine)?.founder?.relative.name).toBe('Old Faithful')
  })

  it('joins up: everybody in it goes back to Moira', async () => {
    await takeHome()
    const { relatives } = await family.family()
    const byId = new Map(relatives.map(relative => [relative.id, relative]))
    for (const { parent, generation, name } of relatives)
      expect(parent === null ? 0 : byId.get(parent)!.generation + 1, name ?? '').toBe(generation)
  })

  it('says no to what the server says no to', async () => {
    expect(await refusal(family.look('NOTACODE'))).toBe('no-such-piece')
    expect(await refusal(takeHome('TOOLATE2'))).toBe('already-opened')
    expect(await refusal(takeHome(MOCK_CODE, '  '))).toBe('bad-name')
    expect(await refusal(split('friend'))).toBe('nobody-home')
    await takeHome()
    expect(await refusal(takeHome())).toBe('one-each')
    expect(await refusal(family.report('nobody', 'key'))).toBe('not-family')
  })

  it('keeps him from being split again and again, and has a friend open what was sent', async () => {
    await takeHome()
    expect(await refusal(split('friend'))).toBe('too-soon')
    skipTime(GIVING.betweenSplits + HOUR)
    const { gift } = await split('friend')
    expect(await refusal(split('shelf'))).toBe('too-soon')
    expect((await family.family()).waiting).toEqual([gift])

    skipTime(3 * MINUTE)
    const { waiting, relatives, living } = await family.family()
    expect(waiting).toEqual([])
    expect(relatives.at(-1)).toMatchObject({ parent: 'me', generation: 6, name: 'Little G' })
    expect(living).toBe(42)
  })
})
