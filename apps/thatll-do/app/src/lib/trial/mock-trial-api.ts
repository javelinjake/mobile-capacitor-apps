import type { SentGo, TrialGo, TrialRow, TrialTable } from '@ld/thatll-do-core'
import type { TrialApi } from './trial-api'
import { ApiError } from '@ld/api-client'
import { bestGo, placeRows, trialFor, winnersOf } from '@ld/thatll-do-core'
import { sleep } from '@ld/utils/async/sleep'
import { createRng } from '@ld/utils/random/rng'
import { trialWeekNow } from '@/lib/clock'

/** A trial table with nobody else on it but pretend mates, for development, tests and the playtest build. */

const KEY = 'thatll-do-mock-trial'
const YOU = 'you'
const CODE = 'WALLOP'
const MATES = ['Marcus', 'Priya', 'Leah', 'Dad']

interface Stored { name: string | null, goes: SentGo[], won: string[], settled: string[] }

const nobody = (): Stored => ({ name: null, goes: [], won: [], settled: [] })

/** How a mate did, which is always the same for one week. The first two are good at it. */
function mateScore(mate: string, order: number, week: string): Pick<TrialGo, 'seconds' | 'lost'> {
  const { next } = createRng(`${mate} ${week}`)
  const quickest = 0.34 + order * 0.07
  return { seconds: Math.round(trialFor(week).seconds * (quickest + next() * 0.22) * 10) / 10, lost: next() < 0.55 ? 0 : 1 + Math.floor(next() * 2) }
}

export function createMockTrialApi(storage: () => Storage): TrialApi {
  function read(): Stored {
    const raw = storage().getItem(KEY)
    return raw ? JSON.parse(raw) as Stored : nobody()
  }

  function rowsFor(stored: Stored, week: string): TrialRow[] {
    const best = bestGo(stored.goes.filter(go => go.week === week))
    return [
      { id: YOU, name: stored.name ?? 'You', ...(best ? { best: { seconds: best.seconds, lost: best.lost } } : {}) },
      ...MATES.map((name, order) => ({ id: name, name, best: mateScore(name, order, week) })),
    ]
  }

  /** The server counts a win once the week is over. */
  function settle(stored: Stored, week: string): Stored {
    const over = [...new Set(stored.goes.map(go => go.week))].filter(past => past < week && !stored.settled.includes(past))
    const won = over.filter(past => winnersOf(rowsFor(stored, past)).includes(YOU))
    return { ...stored, settled: [...stored.settled, ...over], won: [...stored.won, ...won] }
  }

  async function answer(change: (stored: Stored) => Stored = stored => stored): Promise<TrialTable> {
    await sleep(120)
    const week = trialWeekNow()
    const stored = settle(change(read()), week)
    storage().setItem(KEY, JSON.stringify(stored))
    const table = stored.name === null ? null : { code: CODE, rows: placeRows(rowsFor(stored, week)).map(row => ({ ...row, isYou: row.id === YOU })) }
    return { now: Date.now(), week, table, won: stored.won }
  }

  return {
    read: () => answer(),
    start: name => answer(stored => ({ ...stored, name })),
    join: (name, code) => answer((stored) => {
      if (code.trim().toUpperCase() !== CODE)
        throw new ApiError(404, 'There’s no table with that code. Check it with whoever sent it.', { errors: [{ data: { code: 'no-table' } }] })
      return { ...stored, name }
    }),
    leave: () => answer(stored => ({ ...stored, name: null, goes: [] })),
    sendGo: go => answer(stored => stored.goes.some(sent => sent.week === go.week && sent.go === go.go) ? stored : { ...stored, goes: [...stored.goes, go] }),
  }
}
