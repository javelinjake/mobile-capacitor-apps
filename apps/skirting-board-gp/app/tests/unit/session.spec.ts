import type { SnapshotStorage } from '@ld/offline'
import { DEFAULT_BALANCE as BALANCE, jobsNow, lapsForBlueprint, MAX_COINS, partPrice, ROOM_IDS } from '@ld/skirting-board-gp-core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { atLastRace, atRoom } from '@/lib/game/playtest'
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
    store: createSaveStore(storage),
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
    session.replace(economy => ({ ...economy, medals: Object.fromEntries(ROOM_IDS.map(room => [`${room}-1`, 1])) }))
    for (const track of BALANCE.tracks.slice(1)) {
      session.grant(track.price)
      expect(session.build(track.id).ok, track.id).toBe(true)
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

  it('settles a race at the flag, and an app closed there keeps the medal, the prize and the plan', async () => {
    const { session, storage, time, economy } = await booted()
    session.replace(now => atRoom(now, 'bedroom'))
    const before = economy().coins
    const plan = { setup: 'speed', option: null } as const
    const result = session.finishRace('bedroom-1', plan, 78, 40)
    expect(result).toMatchObject({ ok: true, outcome: { medal: 3 }, better: true })
    expect(economy().coins).toBe(before + (result.ok ? result.prize : 0))
    await vi.waitFor(() => expect(session.getView().saveStatus).toBe('saved'))
    session.dispose()

    const again = await booted(storage, time.wall)
    expect(again.economy()).toMatchObject({ medals: { 'bedroom-1': 3 }, plans: { 'bedroom-1': plan }, races: 1 })
    // The same medal again pays nothing.
    const { coins } = again.economy()
    expect(again.session.finishRace('bedroom-1', plan, 78, 40)).toMatchObject({ ok: true, prize: 0, better: false })
    expect(again.economy().coins).toBe(coins)
  })

  it('refuses a race the player has not got to', async () => {
    const { session, economy } = await booted()
    expect(session.finishRace('cup-1', { setup: 'speed', option: 'dry' }, 999, 40).ok).toBe(false)
    expect(economy().races).toBe(0)
  })

  it('pays two days away once the club night has been won, and one until then', async () => {
    const { session, time } = await booted()
    session.replace(now => atRoom(now, 'cup'))
    await session.pause()
    time.wall += 90 * HOUR
    await session.resume()
    expect(session.getView().save.pendingSummary!.awayMs).toBe(48 * HOUR)
  })

  it('can still read a save with several long times away unread, however rich the team', async () => {
    const { session, storage, time } = await booted()
    session.replace((now) => {
      const cup = atRoom(now, 'cup')
      const level = Object.fromEntries(Object.entries(BALANCE.upgrades).map(([id, { cap }]) => [id, id === 'car' ? cup.level.car : cap])) as typeof cup.level
      return { ...cup, level, laps: lapsForBlueprint(BALANCE, 400), blueprints: 400, moves: 1, medals: { ...cup.medals, 'cup-1': 3 } }
    })
    for (let visit = 0; visit < 4; visit++) {
      await session.pause()
      time.wall += 48 * HOUR
      await session.resume()
    }
    expect(session.getView().save.pendingSummary!.credits).toBe(MAX_COINS)
    await session.pause()
    const again = await booted(storage, time.wall)
    expect(again.session.getView()).toMatchObject({ status: 'ready', fellBack: false })
    expect(again.economy().moves).toBe(1)
  })

  it('lets the crew buy parts only when told to, and never for more than their share', async () => {
    vi.useFakeTimers()
    try {
      const { session, pass, economy } = await booted()
      session.replace(now => atRoom(now, 'study'))
      session.grant(1e9)
      const parts = () => Object.values(economy().level).reduce((sum, level) => sum + level, 0)
      const start = parts()
      const second = () => {
        pass(1000)
        vi.advanceTimersByTime(1000)
      }
      second()
      expect(parts()).toBe(start)
      session.setCrewShare(10)
      const { coins } = economy()
      second()
      expect(parts()).toBe(start + 1)
      expect(economy().coins).toBeGreaterThan(coins * 0.9)
      // Only a share the game offers.
      session.setCrewShare(99)
      expect(economy().crewShare).toBe(10)
    }
    finally {
      vi.useRealTimers()
    }
  })

  it('moves house for what was shown, keeps the rooms, and says the season\'s story once', async () => {
    const { session, storage, time, economy } = await booted()
    session.replace(now => ({ ...atRoom(now, 'garden'), laps: 35_000 }))
    expect(session.moveHouse(5)).toMatchObject({ ok: false, reason: 'stale' })
    expect(session.moveHouse(2).ok).toBe(true)
    expect(economy()).toMatchObject({ coins: 0, blueprints: 2, moves: 1, phase: [0] })
    expect(Object.keys(economy().medals)).toHaveLength(7)
    session.setLook({ paint: 'rose' })
    session.markSeasonSeen()
    session.markYearSeen(2)
    // Reading an earlier year again does not bring a later one back.
    session.markYearSeen(1)
    await session.pause()

    const again = await booted(storage, time.wall)
    expect(again.economy()).toMatchObject({ moves: 1, look: { paint: 'rose', body: 'racer' } })
    expect(again.session.getView().save).toMatchObject({ seasonSeen: true, yearsSeen: 2 })
  })

  it('goes on tour once the season is won, and from house to house for what was shown', async () => {
    const { session, storage, time, economy } = await booted()
    session.replace(now => atRoom(now, 'garden'))
    expect(session.moveOn(0).ok).toBe(false)
    session.replace(atLastRace)
    expect(session.moveOn(1).ok).toBe(false)
    expect(economy().tour.house).toBe(0)
    expect(session.moveOn(0)).toMatchObject({ ok: true, reward: { part: 'wide-tyres' } })
    expect(economy()).toMatchObject({ coins: 0, track: 0, phase: [0], tour: { house: 1 } })
    // A second press of the same button is for a house already left.
    expect(session.moveOn(0).ok).toBe(false)
    await session.pause()

    const again = await booted(storage, time.wall)
    expect(again.economy().tour).toMatchObject({ house: 1, parts: { 'wide-tyres': 1 }, fitted: ['wide-tyres'] })
  })

  it('pays a job once, and its cogs make a gadget better by the level that was shown', async () => {
    const { session, economy } = await booted()
    session.replace(atLastRace)
    session.moveOn(0)
    const [first] = jobsNow(economy())
    expect(session.claimJob(first!.job.serial).ok).toBe(false)
    // Far more of everything than any job asks for.
    const lots = 1e9
    session.replace(now => ({ ...now, taps: lots, laps: lots, tour: { ...now.tour, counts: { caught: lots, bought: lots, turbos: lots, medals: lots, golds: lots, speed: lots, control: lots, range: lots } } }))
    expect(session.claimJob(first!.job.serial).ok).toBe(true)
    expect(economy().tour.cogs).toBe(first!.cogs)
    expect(session.claimJob(first!.job.serial).ok).toBe(false)

    expect(session.improvePart('wide-tyres', 1).ok).toBe(false)
    session.replace(now => ({ ...now, tour: { ...now.tour, cogs: 100 } }))
    expect(session.improvePart('wide-tyres', 1).ok).toBe(true)
    expect(session.improvePart('wide-tyres', 1).ok).toBe(false)
    expect(economy().tour).toMatchObject({ cogs: 100 - partPrice(1)!, parts: { 'wide-tyres': 2 } })
    session.togglePart('wide-tyres')
    expect(economy().tour.fitted).toEqual([])
  })
})
