import type { MockSessionStorage } from '@ld/api-client'
import type { NightResult, TableRefusal, TablesResponse, TableView } from '@ld/treble-top-core'
import type { TablesApi } from './tables-api'
import { ApiError } from '@ld/api-client'
import { checkNight, compareNights, RULES, TABLE, tidyName } from '@ld/treble-top-core'

/** Made-up mates, for tests and the playtest build. Everybody at the pretend table is one of them, or you. */
const MATES: readonly (NightResult & { name: string })[] = [
  { name: 'Priya', matchesWon: 9, dartsUsed: 71 },
  { name: 'Marcus', matchesWon: 9, dartsUsed: 78 },
  { name: 'Dev', matchesWon: 5, dartsUsed: 51 },
  { name: 'Dad', matchesWon: 2, dartsUsed: 25 },
]
const STILL_TO_PLAY = ['Jo']

/** The one code there is a table for. */
export const MOCK_CODE = 'BULLSEYE'
const KEY = 'treble-top-mock-tables'

interface Stored {
  tables: { id: string, name: string, code: string, me: string }[]
  nights: Record<string, NightResult>
}

function refuse(status: number, code: TableRefusal | 'group-full'): ApiError {
  return new ApiError(status, code, { errors: [{ message: code, data: { code } }] })
}

/** An in-memory stand-in for the api, with the same rules and the same refusals. It checks a score the same way too. */
export function createMockTables(storage: () => MockSessionStorage): TablesApi {
  const read = (): Stored => JSON.parse(storage().getItem(KEY) ?? '{"tables":[],"nights":{}}') as Stored
  const write = (stored: Stored) => storage().setItem(KEY, JSON.stringify(stored))

  function viewOf({ id, name, code, me }: Stored['tables'][number], night: NightResult | undefined): TableView {
    const others = id === '1' ? MATES : []
    const waiting = id === '1' ? STILL_TO_PLAY.map(mate => ({ name: mate, isMe: false })) : []
    return {
      id,
      name,
      code,
      rows: [...others.map(mate => ({ ...mate, isMe: false })), ...night ? [{ ...night, name: me, isMe: true }] : []].sort(compareNights),
      stillToPlay: night ? waiting : [...waiting, { name: me, isMe: true }],
    }
  }

  const answer = (date: string, { tables, nights }: Stored): TablesResponse => ({ date, tables: tables.map(table => viewOf(table, nights[date])) })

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
      const id = String(read().tables.length + 2)
      return sitDown(date, name, { id, name: tidy, code: `TABLE${id}` })
    },
    async join({ date, name, code }) {
      if (code.trim().toUpperCase() !== MOCK_CODE)
        throw refuse(404, 'no-such-table')
      return sitDown(date, name, { id: '1', name: 'Quiz team', code: MOCK_CODE })
    },
    async leave({ date, table }) {
      const stored = read()
      const next = { ...stored, tables: stored.tables.filter(({ id }) => id !== table) }
      write(next)
      return answer(date, next)
    },
    async putUp({ date, rules, run }) {
      const result = rules === RULES ? checkNight(date, run) : null
      if (!result)
        throw refuse(400, rules === RULES ? 'bad-run' : 'other-rules')
      const stored = read()
      const next = { ...stored, nights: { [date]: result, ...stored.nights } }
      write(next)
      return answer(date, next)
    },
  }
}
