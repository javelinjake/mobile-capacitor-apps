import { describe, expect, it, vi } from 'vitest'
import { sendTimeZone } from '../../src/lib/game/time-zone'

describe('telling the server the time zone', () => {
  it('tells it once for each player, and again for the next account after signing out', async () => {
    const send = vi.fn(async () => undefined)
    sendTimeZone('ada', send)
    sendTimeZone('ada', send)
    expect(send).toHaveBeenCalledTimes(1)
    sendTimeZone(null, send)
    sendTimeZone('bee', send)
    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenLastCalledWith(Intl.DateTimeFormat().resolvedOptions().timeZone)
  })

  it('tries again after a send that failed', async () => {
    const send = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    sendTimeZone('cal', send)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    await Promise.resolve()
    sendTimeZone('cal', send)
    expect(send).toHaveBeenCalledTimes(2)
  })
})
