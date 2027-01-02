import type { DigEvent, DigState } from '@ld/down-tools-core'
import type { SnapshotStorage } from '@ld/offline'
import { BALANCE, courseCount, knowHowFor, MOST, priceNow, steadyPower } from '@ld/down-tools-core'
import { afterEach, describe, expect, it } from 'vitest'
import { atCourse, nearlyThrough } from '@/lib/game/playtest'
import { GameSession } from '@/lib/game/session'
import { createSaveStore } from '@/lib/game/store'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const START = Date.UTC(2027, 0, 2, 9)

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

const sessions: GameSession[] = []
afterEach(() => {
  for (const session of sessions.splice(0))
    session.dispose()
})

/** A session on fake clocks the test moves by hand. */
async function booted(storage = memoryStorage(), wallStart = START) {
  const time = { steady: 0, wall: wallStart }
  const session = new GameSession({
    store: createSaveStore(storage),
    clocks: { steady: () => time.steady, wall: () => time.wall },
  })
  sessions.push(session)
  await session.boot()
  const heard: DigEvent[] = []
  session.watch(events => heard.push(...events))
  const pass = (ms: number) => {
    time.steady += ms
    time.wall += ms
  }
  const away = async (ms: number) => {
    await session.pause()
    time.wall += ms
    await session.resume()
  }
  return { session, storage, time, pass, away, heard, dig: () => session.getView().save.dig }
}

const rich = (dig: DigState): DigState => ({ ...dig, money: 1e6 })

describe('game session', () => {
  it('starts a new hole and saves it', async () => {
    const { session, storage, dig } = await booted()
    expect(session.getView().status).toBe('ready')
    expect(dig()).toMatchObject({ course: 0, money: 0, holes: 0 })
    expect(storage.data.size).toBe(1)
  })

  it('digs by itself with nobody touching it, and a tap pays at once on top', async () => {
    const { session, pass, dig } = await booted()
    pass(10_000)
    const tapped = session.tap()!
    // Ten seconds of his own digging were paid before the tap.
    const alone = 10 * steadyPower(dig(), BALANCE) * priceNow(dig(), BALANCE)
    expect(tapped.earned).toBeGreaterThan(0)
    expect(dig().money).toBeCloseTo(alone + tapped.earned)
  })

  it('takes no taps and digs nothing by the second while the app is in the background', async () => {
    const { session, pass, dig } = await booted()
    await session.pause()
    pass(5000)
    expect(session.tap()).toBeNull()
    expect(dig().money).toBe(0)
  })

  it('pays time away once, up to a limit, with a report kept until it has been seen', async () => {
    const { session, storage, time, away, dig } = await booted()
    session.replace(now => atCourse(now, 20))
    const before = dig().money
    await away(100 * HOUR)
    const report = session.getView().save.away!
    expect(report.ms).toBe(BALANCE.away.capMs)
    expect(report.from).toBe(20)
    expect(report.to).toBe(dig().course)
    expect(dig().money - before).toBeCloseTo(report.earned, 0)

    // The app is killed before the player sees it: the next launch shows the same report and pays nothing more.
    session.dispose()
    const again = await booted(storage, time.wall)
    expect(again.session.getView().save.away).toEqual(report)
    expect(again.dig().money).toBe(dig().money)
    again.session.dismissReport()
    expect(again.session.getView().save.away).toBeNull()
  })

  it('keeps going for longer once longer shifts have been learned', async () => {
    const { session, away } = await booted()
    session.replace(dig => ({ ...dig, perks: { ...dig.perks, hours: 2 } }))
    await away(100 * HOUR)
    expect(session.getView().save.away!.ms).toBe(BALANCE.away.capMs + 2 * BALANCE.perks.hours.step)
  })

  it('pays nothing for a clock set back, and short breaks without a report', async () => {
    const { session, time, away, dig } = await booted()
    await away(-5 * HOUR)
    expect(dig().money).toBe(0)
    time.wall += 5 * HOUR
    await away(30_000)
    expect(dig().money).toBeGreaterThan(0)
    expect(session.getView().save.away).toBeNull()
  })

  it('tells whoever is watching what turned up, and keeps what turned up while away for the report', async () => {
    const { session, pass, away, heard, dig } = await booted()
    session.replace(now => atCourse(now, 30))
    while (dig().course < 45) {
      pass(1000)
      session.tap()
    }
    expect(heard.some(event => event.kind === 'find')).toBe(true)
    const loud = heard.length
    await away(4 * HOUR)
    expect(heard).toHaveLength(loud)
    expect(session.getView().save.away!.to).toBeGreaterThan(45)
  })

  it('buys the level that was shown, once', async () => {
    const { session, dig } = await booted()
    expect(session.hire('mole', 0, 1)).toMatchObject({ ok: false, reason: 'poor' })
    session.replace(rich)
    expect(session.hire('mole', 0, 1).ok).toBe(true)
    expect(session.hire('mole', 0, 1)).toMatchObject({ ok: false, reason: 'changed' })
    expect(session.buyGear('tool', 0, 10).ok).toBe(true)
    expect(dig()).toMatchObject({ crew: { mole: 1 }, gear: { tool: 10 } })
  })

  it('fills the hole in for the know-how that was shown, and keeps the shelf', async () => {
    const { session, storage, time, dig } = await booted()
    session.replace(now => ({ ...atCourse(now, 200), shelf: { marbles: 3 } }))
    expect(session.fillIn(1e9, 0).ok).toBe(false)
    const gain = knowHowFor(dig(), BALANCE)
    expect(session.fillIn(gain, 0).ok).toBe(true)
    expect(dig()).toMatchObject({ course: 0, holes: 1, knowHow: gain, learned: gain, shelf: { marbles: 3 } })
    await session.pause()
    const again = await booted(storage, time.wall)
    expect(again.dig()).toMatchObject({ holes: 1, learned: gain })
  })

  it('comes out of the other side, says so once, and can then dig the Moon', async () => {
    const { session, pass, heard, dig } = await booted()
    session.replace(nearlyThrough)
    for (let n = 0; n < 400 && dig().course < courseCount(dig(), BALANCE); n++) {
      pass(1000)
      session.tap()
    }
    expect(heard.filter(event => event.kind === 'through')).toHaveLength(1)
    expect(dig().money).toBeLessThan(MOST)
    session.markTold('through:0')
    session.markTold('through:0')
    expect(session.getView().save.told).toEqual(['through:0'])
    expect(session.fillIn(knowHowFor(dig(), BALANCE), 1).ok).toBe(true)
    expect(dig()).toMatchObject({ site: 1, course: 0, through: 1 })
  })

  it('leaves a save it cannot read alone until the player starts again', async () => {
    const { session, storage, time } = await booted()
    await session.pause()
    for (const key of storage.data.keys())
      storage.data.set(key, '{"broken')
    const again = await booted(storage, time.wall)
    expect(again.session.getView().status).toBe('corrupt')
    expect(again.session.tap()).toBeNull()
    await again.session.reset()
    expect(again.session.getView().status).toBe('ready')
  })
})
