import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const kept = vi.hoisted(() => new Map<string, string>())
const sent = vi.hoisted(() => [] as string[])
const load = vi.hoisted(() => vi.fn())
vi.mock('@ld/native', () => ({
  createKeyValueStorage: () => ({ get: async (key: string) => kept.get(key) ?? null, set: async (key: string, value: string) => void kept.set(key, value) }),
}))
vi.mock('@ld/telemetry/browser', () => ({
  postHogSink: () => async () => {
    load()
    return { capture: (name: string) => void sent.push(name), identify: () => {}, reset: () => {}, shutdown: () => {} }
  },
}))

beforeEach(() => {
  kept.clear()
  sent.length = 0
  load.mockClear()
  vi.stubEnv('VITE_POSTHOG_KEY', 'phc_test')
})
afterEach(() => vi.unstubAllEnvs())

/** Opens the game afresh, as if the app had been closed. */
async function openAgain() {
  vi.resetModules()
  const counts = await import('@/lib/counts')
  await act(counts.startCounts)
  const { result } = renderHook(counts.useCounts)
  return { ...counts, now: () => result.current }
}

describe('the question about counting', () => {
  it('is asked the second time the game is opened, and not the first', async () => {
    // 1. Set up: a new phone
    const first = await openAgain()

    // 2. Do one thing: open the game again
    const second = await openAgain()

    // 3. Check: only the second one asks, and nothing is on yet
    expect([first.now().isAsking, second.now().isAsking]).toEqual([false, true])
    expect(second.now().isOn).toBe(false)
  })

  it.each([[true, ['ticket_seen', 'ticket_bought']], [false, []]])('is asked once, and a %s is kept to', async (isYes, expected) => {
    // 1. Set up: something has already happened when the question is answered
    await openAgain()
    const { count, answerCounts } = await openAgain()
    count('ticket_seen', { minutes: 1 })
    const before = [...sent]
    await act(() => answerCounts(isYes))

    // 2. Do one thing: open the game a third time
    const third = await openAgain()
    third.count('ticket_bought', { minutes: 2 })

    // 3. Check: nothing left before the answer, a no loads nothing and sends nothing, and nobody is asked twice
    expect(before).toEqual([])
    expect(sent).toEqual(expected)
    expect(load).toHaveBeenCalledTimes(isYes ? 2 : 0)
    expect(third.now()).toMatchObject({ isAsking: false, isOn: isYes })
  })

  it('is never asked by a build that has nowhere to send them', async () => {
    // 1. Set up: a build with no key
    vi.stubEnv('VITE_POSTHOG_KEY', '')
    await openAgain()

    // 2. Do one thing: open it a second time
    const { now, count } = await openAgain()
    count('ticket_seen', { minutes: 1 })

    // 3. Check: no question, no switch in Settings and nothing sent
    expect(now()).toEqual({ isOffered: false, isOn: false, isAsking: false })
    expect(sent).toEqual([])
  })
})
