import type { SentGo, TrialTable } from '@ld/thatll-do-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// The client's side of the table: which player it is, what gets sent, and what happens when the server says no.

const WEEK = '2026-12-21'
const server = {
  read: vi.fn<() => Promise<TrialTable>>(),
  start: vi.fn<(name: string) => Promise<TrialTable>>(),
  join: vi.fn<(name: string, code: string) => Promise<TrialTable>>(),
  leave: vi.fn<() => Promise<TrialTable>>(),
  sendGo: vi.fn<(go: SentGo, key: string) => Promise<TrialTable>>(),
}
let player: { id: string } | null = null
const ensurePlayer = vi.fn(async () => player ??= { id: 'one' })
const deletePlayer = vi.fn(async () => {
  player = null
})

vi.mock('@/lib/trial/trial-api', () => ({ trialApi: server }))
vi.mock('@/lib/trial/player', () => ({ ensurePlayer, deletePlayer, knownPlayer: async () => player }))

const answer = (table: TrialTable['table'], won: string[] = []): TrialTable => ({ now: Date.parse('2026-12-24T12:00:00Z'), week: WEEK, table, won })
const SAM = { code: 'WALLOP', rows: [{ id: '7', name: 'Sam', isYou: true }] }

async function load() {
  vi.resetModules()
  const [table, goes, { game }] = [await import('@/lib/trial/table'), await import('@/lib/trial/goes'), await import('@/lib/save/game')]
  await game.load()
  // From the same fresh load, or it would not be the class the code looks for.
  const { ApiError } = await import('@ld/api-client')
  return { ApiError, ...table, ...goes, game, read: () => table.trialQueries.fetchQuery({ queryKey: ['trial-table'], queryFn: table.readTable, retry: false }) }
}

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2026-12-24T12:00:00Z'), toFake: ['Date'] })
  localStorage.clear()
  player = null
  for (const each of [...Object.values(server), ensurePlayer, deletePlayer])
    each.mockClear()
  server.read.mockResolvedValue(answer(SAM))
  server.join.mockResolvedValue(answer(SAM))
  server.leave.mockResolvedValue(answer(null))
  server.sendGo.mockResolvedValue(answer(SAM))
})

const TWO_GOES = { week: WEEK, begun: 2, goes: [{ go: 1, seconds: 63, lost: 0 }, { go: 2, seconds: 58.2, lost: 2 }] }

describe('sending goes', () => {
  it('sends nothing, and makes nobody, for somebody with no table', async () => {
    const { game, sendGoes } = await load()
    game.change(save => ({ ...save, trial: TWO_GOES }))
    await sendGoes()
    expect(ensurePlayer).not.toHaveBeenCalled()
    expect(server.sendGo).not.toHaveBeenCalled()
  })

  it('sends each finished go once, with the same key if it is sent again', async () => {
    const { game, sendGoes } = await load()
    game.change(save => ({ ...save, trial: TWO_GOES, entry: { name: 'Sam', code: 'WALLOP' } }))
    server.sendGo.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await sendGoes()
    expect(server.sendGo).toHaveBeenCalledTimes(1)
    await sendGoes()
    const keys = server.sendGo.mock.calls.map(([, key]) => key)
    expect(keys).toEqual([`one:${WEEK}:1`, `one:${WEEK}:1`, `one:${WEEK}:2`])
    expect(server.sendGo.mock.calls.at(-1)![0]).toEqual({ week: WEEK, go: 2, seconds: 58.2, lost: 2 })
  })

  it('remembers that one came in too late, to say so once', async () => {
    const { ApiError, game, sendGoes, takeTooLate } = await load()
    game.change(save => ({ ...save, trial: { ...TWO_GOES, goes: TWO_GOES.goes.slice(0, 1) }, entry: { name: 'Sam', code: 'WALLOP' } }))
    server.sendGo.mockRejectedValueOnce(new ApiError(409, 'That trial has finished.'))
    await sendGoes()
    expect(takeTooLate()).toBe(1)
    expect(takeTooLate()).toBe(0)
  })
})

describe('reading the table', () => {
  it('goes back on it by itself when the server has forgotten who they are', async () => {
    const { ApiError, game, read } = await load()
    player = { id: 'gone' }
    game.change(save => ({ ...save, entry: { name: 'Sam', code: 'WALLOP' } }))
    server.read.mockImplementationOnce(async () => {
      player = null
      throw new ApiError(401, 'Unauthorised')
    })
    expect((await read()).table).toEqual(SAM)
    expect(server.join).toHaveBeenCalledWith('Sam', 'WALLOP')
    expect(player).toEqual({ id: 'one' })
  })

  it('forgets a table that is not there any more', async () => {
    const { ApiError, game, read } = await load()
    game.change(save => ({ ...save, entry: { name: 'Sam', code: 'WALLOP' } }))
    server.join.mockRejectedValueOnce(new ApiError(404, 'There’s no table with that code.'))
    server.read.mockResolvedValue(answer(null))
    await read()
    expect(game.getView().save.entry).toBeUndefined()
  })

  it('keeps the trials the server says were won, and never loses one', async () => {
    const { game, read } = await load()
    player = { id: 'one' }
    game.change(save => ({ ...save, entry: { name: 'Sam', code: 'WALLOP' }, trialsWon: ['2026-11-30'] }))
    server.read.mockResolvedValue(answer(SAM, ['2026-12-14']))
    await read()
    expect(game.getView().save.trialsWon).toEqual(['2026-11-30', '2026-12-14'])
  })
})

describe('leaving the table', () => {
  it('counts last week first, then deletes them', async () => {
    const { game, leaveTable } = await load()
    player = { id: 'one' }
    game.change(save => ({ ...save, trial: TWO_GOES, entry: { name: 'Sam', code: 'WALLOP' } }))
    server.leave.mockResolvedValue(answer(null, ['2026-12-14']))
    await leaveTable()
    expect(deletePlayer).toHaveBeenCalledTimes(1)
    const { save } = game.getView()
    expect(save.entry).toBeUndefined()
    expect(save.trialsWon).toEqual(['2026-12-14'])
    expect(save.trial).toEqual(TWO_GOES)
  })

  it('leaves everything as it was if the server cannot be reached', async () => {
    const { game, leaveTable } = await load()
    player = { id: 'one' }
    game.change(save => ({ ...save, entry: { name: 'Sam', code: 'WALLOP' } }))
    server.leave.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(leaveTable()).rejects.toThrow('Failed to fetch')
    expect(game.getView().save.entry).toEqual({ name: 'Sam', code: 'WALLOP' })
  })
})
