import { afterEach, beforeEach, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers({ now: Date.parse('2026-12-24T12:00:00Z'), toFake: ['Date'] })
  sessionStorage.clear()
})
afterEach(() => vi.useRealTimers())

async function load() {
  const { createMockTrialApi } = await import('@/lib/trial/mock-trial-api')
  const { skipDays } = await import('@/lib/clock')
  return { api: createMockTrialApi(() => sessionStorage), skipDays }
}

it('has four mates on a new table, who did the same thing each time it is read', async () => {
  const { api } = await load()
  const { table } = await api.start('Sam')
  expect(table!.rows).toHaveLength(5)
  expect(table!.rows.at(-1)).toMatchObject({ name: 'Sam', isYou: true })
  expect(await api.read()).toMatchObject({ table })
})

it('only lets anybody on with the right code', async () => {
  const { api } = await load()
  await expect(api.join('Sam', 'nope')).rejects.toMatchObject({ status: 404 })
  expect((await api.join('Sam', ' wallop ')).table!.code).toBe('WALLOP')
})

it('counts a win once the week is over, which is how to see Midnight in a playtest', async () => {
  const { api, skipDays } = await load()
  await api.start('Sam')
  const { table, won } = await api.sendGo({ week: '2026-12-21', go: 1, seconds: 5, lost: 0 }, 'a')
  expect(table!.rows[0]).toMatchObject({ isYou: true, place: 1 })
  expect(won).toEqual([])
  skipDays(7)
  expect((await api.read()).won).toEqual(['2026-12-21'])
  expect((await api.read()).won).toEqual(['2026-12-21'])
})
