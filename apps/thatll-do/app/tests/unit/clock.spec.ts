import { afterEach, beforeEach, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

const load = () => import('@/lib/clock')

it('takes the trial’s week from the server, not from a phone with the wrong date', async () => {
  const { learnServerTime, trialWeekNow } = await load()
  vi.setSystemTime('2026-12-01T12:00:00Z')
  expect(trialWeekNow()).toBe('2026-11-30')
  learnServerTime(Date.parse('2026-12-24T12:00:00Z'))
  expect(trialWeekNow()).toBe('2026-12-21')
})

it('turns the week over at midnight on Monday in the UK', async () => {
  const { trialWeekNow } = await load()
  vi.setSystemTime('2026-12-27T23:59:00Z')
  expect(trialWeekNow()).toBe('2026-12-21')
  vi.setSystemTime('2026-12-28T00:00:00Z')
  expect(trialWeekNow()).toBe('2026-12-28')
})

it('skips days for the playtest tools', async () => {
  const { skipDays, today, trialWeekNow } = await load()
  vi.setSystemTime('2026-12-24T12:00:00Z')
  const before = today()
  skipDays(7)
  expect(today() > before).toBe(true)
  expect(trialWeekNow()).toBe('2026-12-28')
})
