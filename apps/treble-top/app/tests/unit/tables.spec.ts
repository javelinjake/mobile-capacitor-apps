import type { Game } from '@ld/treble-top-core'
import { ApiError } from '@ld/api-client'
import { newNight, recordOf, resultOf, RULES, throwInto } from '@ld/treble-top-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { sayRefusal } from '@/lib/tables/refusals'
import { createMockTables, MOCK_CODE } from '@/lib/tables/tables.mock'

const DATE = '2026-12-24'

/** Tonight’s run, lost in the first match by throwing every dart at the wall. */
function lostNight(): Game {
  let game = newNight(DATE)
  while (game.stage === 'throwing')
    game = throwInto(game, { x: 0, y: 400 })!.game
  return game
}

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

  it('puts a finished run where it belongs on the table', async () => {
    const night = lostNight()
    const before = await tables.join({ date: DATE, name: ' Sam ', code: MOCK_CODE.toLowerCase() }, 'a')
    expect(before.tables[0]!.stillToPlay).toContainEqual({ name: 'Sam', isMe: true })

    const { tables: [table] } = await tables.putUp({ date: DATE, rules: RULES, run: recordOf(night) }, 'b')
    expect(table!.rows.at(-1)).toEqual({ ...resultOf(night), name: 'Sam', isMe: true })
    expect(table!.stillToPlay.some(({ isMe }) => isMe)).toBe(false)
  })

  it('takes no score that the darts don’t add up to', async () => {
    const { darts, ...rest } = recordOf(lostNight())
    const short = { date: DATE, rules: RULES, run: { ...rest, darts: darts.slice(1) } }
    expect(await said(tables.putUp(short, 'a'))).toMatch(/didn’t add up/)
    expect(await said(tables.putUp({ ...short, rules: RULES + 1 }, 'b'))).toMatch(/newest Treble Top/)
  })

  it('forgets a table that has been left', async () => {
    await tables.start({ date: DATE, name: 'Sam', table: 'Dad’s side' }, 'a')
    const { tables: [table] } = await tables.read(DATE)
    expect(table).toMatchObject({ name: 'Dad’s side', rows: [], stillToPlay: [{ name: 'Sam', isMe: true }] })
    expect((await tables.leave({ date: DATE, table: table!.id }, 'b')).tables).toEqual([])
  })

  it('says why not, in words', async () => {
    expect(await said(tables.join({ date: DATE, name: 'Sam', code: 'NOPE' }, 'a'))).toBe('There’s no table with that code.')
    expect(await said(tables.join({ date: DATE, name: '  ', code: MOCK_CODE }, 'a'))).toBe('Pick a different name.')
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
