import type { SnapshotStorage } from '@ld/offline'
import { DEFAULT_BALANCE as BALANCE } from '@ld/skirting-board-gp-core'
import { afterEach, describe, expect, it } from 'vitest'
import { GameSession } from '@/lib/game/session'
import { createSaveStore } from '@/lib/game/store'

const HOUR = 3_600_000
const START = Date.UTC(2026, 11, 16, 9)

function memoryStorage(): SnapshotStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    get: async key => data.get(key) ?? null,
    set: async (key, value) => {
      data.set(key, value)
    },
    remove: async (key) => {
      data.delete(key)
    },
  }
}

/** A session on fake clocks the test moves by hand. */
function harness(storage = memoryStorage(), wallStart = START) {
  const time = { steady: 0, wall: wallStart }
  const session = new GameSession({
    balance: BALANCE,
    store: createSaveStore(storage, BALANCE),
    clocks: { steady: () => time.steady, wall: () => time.wall },
  })
  const pass = (ms: number) => {
    time.steady += ms
    time.wall += ms
  }
  return { session, storage, time, pass, economy: () => session.getView().save.economy }
}

const sessions: GameSession[] = []
afterEach(() => {
  for (const session of sessions.splice(0))
    session.dispose()
})

async function booted(storage?: ReturnType<typeof memoryStorage>, wallStart?: number) {
  const h = harness(storage, wallStart)
  sessions.push(h.session)
  await h.session.boot()
  return h
}

describe('game session', () => {
  it('starts a new game with one car and saves it', async () => {
    const { session, storage, economy } = await booted()
    expect(session.getView().status).toBe('ready')
    expect(economy().phase).toEqual([0])
    expect(storage.data.size).toBe(1)
  })

  it('pays a tap at once, and the first lap at 8 seconds of watching', async () => {
    const { session, pass, economy } = await booted()
    const tapped = session.tap()!
    expect(economy()).toMatchObject({ taps: 1, coins: tapped.credits })
    pass(7999)
    session.tap()
    expect(economy().laps).toBe(0)
    pass(1)
    session.tap()
    expect(economy().laps).toBe(1)
    expect(session.getView().payout?.credits).toBe(10)
  })

  it('pays no taps while the app is in the background', async () => {
    const { session, economy } = await booted()
    await session.pause()
    expect(session.tap()).toBeNull()
    expect(economy().taps).toBe(0)
  })

  it('pays time away once, capped at a day, with a summary kept until it is seen', async () => {
    const { session, storage, time } = await booted()
    await session.pause()
    time.wall += 49 * HOUR
    await session.resume()
    const summary = session.getView().save.pendingSummary!
    expect(summary.awayMs).toBe(24 * HOUR)
    expect(summary.laps).toBeGreaterThan(0)

    // The app is killed before the player sees it: the next launch shows the same summary and pays nothing more.
    session.dispose()
    const again = await booted(storage, time.wall)
    expect(again.session.getView().save.pendingSummary).toEqual(summary)
    expect(again.economy().laps).toBe(session.getView().save.economy.laps)

    again.session.dismissSummary()
    expect(again.session.getView().save.pendingSummary).toBeNull()
  })

  it('pays nothing for a clock set back, and short breaks without a summary', async () => {
    const { session, time, economy } = await booted()
    await session.pause()
    time.wall -= 5 * HOUR
    await session.resume()
    expect(economy().elapsed).toBe(0)
    await session.pause()
    time.wall += 5 * HOUR + 30_000
    await session.resume()
    expect(economy().elapsed).toBe(30_000)
    expect(session.getView().save.pendingSummary).toBeNull()
  })

  it('pays time up to a purchase at the old rate, then buys the level that was shown', async () => {
    const { session, pass, economy } = await booted()
    pass(16_000)
    expect(session.purchase('motor', 1)).toMatchObject({ ok: false, reason: 'stale' })
    expect(session.purchase('motor', 0).ok).toBe(true)
    expect(economy()).toMatchObject({ laps: 2, coins: 5, level: { motor: 1 } })
    // The same press twice buys once.
    session.grant(1000)
    expect(session.purchase('motor', 0)).toMatchObject({ ok: false, reason: 'stale' })
    expect(session.getView().rates[0]).toBe(3 * 159)
  })

  it('builds every track in turn from one save to the next', async () => {
    const { session, storage, time } = await booted()
    for (const track of BALANCE.tracks.slice(1)) {
      session.grant(track.price)
      expect(session.build(track.id).ok).toBe(true)
    }
    await session.pause()
    const again = await booted(storage, time.wall)
    expect(again.economy().track).toBe(BALANCE.tracks.length - 1)
  })

  it('catches a loose battery once', async () => {
    const { session, pass, economy } = await booted()
    const { serial, at } = economy().battery
    pass(at)
    expect(session.catchBattery(serial)).toMatchObject({ ok: true })
    const { coins } = economy()
    expect(session.catchBattery(serial)).toMatchObject({ ok: false })
    expect(economy().coins).toBe(coins)
  })

  it('starts a new game, unpaid, from a save made by the first playtest build', async () => {
    const storage = memoryStorage()
    const { session } = await booted(storage)
    await session.pause()
    const { checksum } = await import('@ld/offline')
    for (const [key, text] of storage.data) {
      const record = JSON.parse(text)
      record.payload = { schema: 1, settledUtcMs: START, economy: { run: { coins: 900 } } }
      record.sum = checksum(JSON.stringify(record.payload))
      storage.data.set(key, JSON.stringify(record))
    }

    const later = await booted(storage, START + 5 * HOUR)
    expect(later.session.getView()).toMatchObject({ status: 'ready', save: { pendingSummary: null, settledUtcMs: START + 5 * HOUR } })
    expect(later.economy()).toMatchObject({ coins: 0, laps: 0, taps: 0 })
    expect(later.economy().seed).toBeGreaterThan(0)
  })

  it('never overwrites a save from a newer build', async () => {
    const storage = memoryStorage()
    const { session } = await booted(storage)
    await session.pause()
    const [key, text] = [...storage.data.entries()][0]!
    const record = JSON.parse(text)
    record.payload.schema = 99
    const { checksum } = await import('@ld/offline')
    record.sum = checksum(JSON.stringify(record.payload))
    storage.data.set(key, JSON.stringify(record))

    const newer = await booted(storage)
    expect(newer.session.getView().status).toBe('future')
    await newer.session.pause()
    expect(JSON.parse(storage.data.get(key)!).payload.schema).toBe(99)
  })

  it('playtest time is paid as time away, with a summary', async () => {
    const { session, economy } = await booted()
    await session.advance(HOUR)
    expect(economy().elapsed).toBe(HOUR)
    expect(session.getView().save.pendingSummary?.awayMs).toBe(HOUR)
  })
})
