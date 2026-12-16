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
  return { session, storage, time, pass, run: () => session.getView().save.economy.run }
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
    const { session, storage, run } = await booted()
    expect(session.getView().status).toBe('ready')
    expect(run().phase).toEqual([0])
    expect(storage.data.size).toBe(1)
  })

  it('pays the first lap at 12 seconds of watching, and a second car joins at 24', async () => {
    const { session, pass, run } = await booted()
    pass(11_999)
    await session.pause()
    expect(run().laps).toBe(0)
    await session.resume()
    pass(1)
    await session.pause()
    expect(run()).toMatchObject({ laps: 1, coins: 3 })
    await session.resume()
    pass(12_000)
    await session.pause()
    expect(run().laps).toBe(2)
    expect(run().phase).toHaveLength(2)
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
    expect(again.run().laps).toBe(session.getView().save.economy.run.laps)

    again.session.dismissSummary()
    expect(again.session.getView().save.pendingSummary).toBeNull()
  })

  it('pays nothing for a clock set back, and short breaks without a summary', async () => {
    const { session, time, run } = await booted()
    await session.pause()
    time.wall -= 5 * HOUR
    await session.resume()
    expect(run().elapsed).toBe(0)
    await session.pause()
    time.wall += 5 * HOUR + 30_000
    await session.resume()
    expect(run().elapsed).toBe(30_000)
    expect(session.getView().save.pendingSummary).toBeNull()
  })

  it('pays time up to a purchase at the old rate, then buys at the price shown', async () => {
    const { session, pass, run } = await booted()
    pass(24_000)
    const refused = session.purchase('motor', 1, { fromLevel: 0, total: 7 })
    expect(refused).toMatchObject({ ok: false, reason: 'stale' })
    const bought = session.purchase('motor', 1, { fromLevel: 0, total: 6 })
    expect(bought.ok).toBe(true)
    expect(run()).toMatchObject({ laps: 2, coins: 0, level: { motor: 1 } })
    expect(session.getView().rates[0]).toBe(315)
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
    const { session, run } = await booted()
    await session.advance(HOUR)
    expect(run().elapsed).toBe(HOUR)
    expect(session.getView().save.pendingSummary?.awayMs).toBe(HOUR)
  })
})
