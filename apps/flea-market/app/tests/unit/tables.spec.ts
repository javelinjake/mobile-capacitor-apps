import type { Move } from '@ld/flea-market-core'
import { ApiError } from '@ld/api-client'
import { lookAt, playFair, readMoves, resultOf, RULES, writeMoves } from '@ld/flea-market-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { neighboursOn } from '@/lib/tables/neighbours'
import { sayRefusal } from '@/lib/tables/refusals'
import { createMockTables, MOCK_CODE } from '@/lib/tables/tables.mock'

const SUNDAY = '2026-12-27'
/** Six things out of the van, and then home. */
const LAZY: Move[] = Array.from({ length: 6 }, () => ({ kind: 'van' }))

const said = (promise: Promise<unknown>) => promise.then(() => 'nothing', sayRefusal)

describe('the pretend tables', () => {
  let tables: ReturnType<typeof createMockTables>
  beforeEach(() => {
    const kept = new Map<string, string>()
    tables = createMockTables(() => ({
      getItem: key => kept.get(key) ?? null,
      setItem: (key, value) => void kept.set(key, value),
      removeItem: key => void kept.delete(key),
    }))
  })

  it('puts a packed-up Sunday where it belongs, and only then says how the others did it', async () => {
    const before = await tables.join({ date: SUNDAY, name: ' Sam ', code: MOCK_CODE.toLowerCase() }, 'a')
    expect(before.tables[0]!.stillToPlay).toContainEqual({ name: 'Sam', isMe: true })
    expect(before.tables[0]!.rows.every(({ moves }) => moves === null)).toBe(true)

    const { tables: [table] } = await tables.send({ date: SUNDAY, rules: RULES, moves: writeMoves(LAZY) }, 'b')
    expect(table!.rows.at(-1)).toMatchObject({ ...resultOf(playFair(SUNDAY, LAZY)!), name: 'Sam', isMe: true })
    expect(table!.rows.every(({ moves }) => moves !== null)).toBe(true)
    expect(table!.stillToPlay.some(({ isMe }) => isMe)).toBe(false)
  })

  it('takes no Sunday that couldn’t have happened', async () => {
    const moves = writeMoves([{ kind: 'take', at: 0, place: 0 }])
    expect(await said(tables.send({ date: SUNDAY, rules: RULES, moves }, 'a'))).toMatch(/didn’t add up/)
    expect(await said(tables.send({ date: SUNDAY, rules: RULES + 1, moves }, 'b'))).toMatch(/newest Flea Market/)
  })

  it('forgets a table that has been left', async () => {
    await tables.start({ date: SUNDAY, name: 'Sam', table: 'The allotment' }, 'a')
    const { tables: [table] } = await tables.read(SUNDAY)
    expect(table).toMatchObject({ name: 'The allotment', rows: [], stillToPlay: [{ name: 'Sam', isMe: true }] })
    expect((await tables.leave({ date: SUNDAY, table: table!.id }, 'b')).tables).toEqual([])
  })

  it('says why not, in words', async () => {
    expect(await said(tables.join({ date: SUNDAY, name: 'Sam', code: 'NOPE' }, 'a'))).toBe('There’s no table with that code.')
    expect(await said(tables.join({ date: SUNDAY, name: '  ', code: MOCK_CODE }, 'a'))).toBe('Pick a different name.')
  })
})

describe('the made-up neighbours', () => {
  it('really played the Sunday they say they did', () => {
    for (const { name, moves, takings } of neighboursOn(SUNDAY)) {
      const day = playFair(SUNDAY, readMoves(moves)!)
      expect(day, name).not.toBeNull()
      expect(lookAt(day!).takings, name).toBe(takings)
      expect(takings, name).toBeGreaterThan(0)
    }
  })
})

describe('a refusal in words', () => {
  it('puts anything the server never answered down to the signal', () => {
    expect(sayRefusal(new TypeError('Failed to fetch'))).toMatch(/signal/)
    expect(sayRefusal(new ApiError(500, 'Oh no', null))).toMatch(/signal/)
  })

  it('knows the shared code for a table with no seats left', () => {
    expect(sayRefusal(new ApiError(409, 'Full', { errors: [{ data: { code: 'group-full' } }] }))).toMatch(/20 is the most/)
  })
})
