import type { MockSessionStorage } from '@ld/api-client'
import type { TableRefusal, TablesResponse, TableView } from '@ld/flea-market-core'
import type { TablesApi } from './tables-api'
import { ApiError } from '@ld/api-client'
import { compareFairs, playFair, readMoves, resultOf, RULES, TABLE, tidyName } from '@ld/flea-market-core'
import { neighboursOn, STILL_TO_PLAY } from './neighbours'

/** The one code there is a table for. */
export const MOCK_CODE = 'BARGAIN'
const KEY = 'flea-market-mock-tables'

interface Stored {
  tables: { id: string, name: string, code: string, me: string }[]
  /** What was done each Sunday, as it was sent. */
  goes: Record<string, string>
}

function refuse(status: number, code: TableRefusal | 'group-full'): ApiError {
  return new ApiError(status, code, { errors: [{ message: code, data: { code } }] })
}

/** An in-memory stand-in for the api, with the same rules and the same refusals. It counts the money the same way too. */
export function createMockTables(storage: () => MockSessionStorage): TablesApi {
  const read = (): Stored => JSON.parse(storage().getItem(KEY) ?? '{"tables":[],"goes":{}}') as Stored
  const write = (stored: Stored) => storage().setItem(KEY, JSON.stringify(stored))

  function viewOf(date: string, { id, name, code, me }: Stored['tables'][number], moves: string | undefined): TableView {
    const isShared = id === '1'
    const mine = moves === undefined ? null : playFair(date, readMoves(moves) ?? [])
    const others = isShared ? neighboursOn(date).map(row => ({ ...row, isMe: false, ...mine ? {} : { best: null, moves: null } })) : []
    const waiting = isShared ? STILL_TO_PLAY.map(neighbour => ({ name: neighbour, isMe: false })) : []
    return {
      id,
      name,
      code,
      rows: [...others, ...mine ? [{ ...resultOf(mine), name: me, isMe: true, moves: moves! }] : []].sort(compareFairs),
      stillToPlay: mine ? waiting : [...waiting, { name: me, isMe: true }],
    }
  }

  const answer = (date: string, { tables, goes }: Stored): TablesResponse => ({ date, tables: tables.map(table => viewOf(date, table, goes[date])) })

  function sitDown(date: string, name: string, table: { id: string, name: string, code: string }): TablesResponse {
    const me = tidyName(name, TABLE.longestName)
    if (!me)
      throw refuse(400, 'bad-name')
    const stored = read()
    if (stored.tables.length >= TABLE.mostTables)
      throw refuse(400, 'too-many-tables')
    const next = { ...stored, tables: [...stored.tables.filter(({ id }) => id !== table.id), { ...table, me }] }
    write(next)
    return answer(date, next)
  }

  return {
    async read(date) {
      return answer(date, read())
    },
    async start({ date, name, table }) {
      const tidy = tidyName(table, TABLE.longestTableName)
      if (!tidy)
        throw refuse(400, 'bad-name')
      const id = String(Math.max(1, ...read().tables.map(other => Number(other.id))) + 1)
      return sitDown(date, name, { id, name: tidy, code: `TABLE${id}` })
    },
    async join({ date, name, code }) {
      if (code.trim().toUpperCase() !== MOCK_CODE)
        throw refuse(404, 'no-such-table')
      return sitDown(date, name, { id: '1', name: 'Harbour Lane', code: MOCK_CODE })
    },
    async leave({ date, table }) {
      const stored = read()
      const next = { ...stored, tables: stored.tables.filter(({ id }) => id !== table) }
      write(next)
      return answer(date, next)
    },
    async send({ date, rules, moves }) {
      const list = rules === RULES ? readMoves(moves) : null
      if (!list || !playFair(date, list))
        throw refuse(400, rules === RULES ? 'bad-fair' : 'other-rules')
      const stored = read()
      const next = { ...stored, goes: { [date]: moves, ...stored.goes } }
      write(next)
      return answer(date, next)
    },
  }
}
