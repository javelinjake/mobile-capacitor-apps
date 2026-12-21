import type { IdlePayMode } from '../src'
import { describe, expect, it } from 'vitest'
import { createIdleSession } from '../src'

const HOUR = 3_600_000

function setup(wall = 1_000_000) {
  const clocks = { steadyNow: 0, wallNow: wall }
  const paid: [number, IdlePayMode][] = []
  const session = createIdleSession({
    clocks: { steady: () => clocks.steadyNow, wall: () => clocks.wallNow },
    awayCapMs: 24 * HOUR,
    pay: (ms, mode) => paid.push([ms, mode]),
  })
  const pass = (ms: number) => {
    clocks.steadyNow += ms
    clocks.wallNow += ms
  }
  const total = () => paid.reduce((sum, [ms]) => sum + ms, 0)
  return { clocks, paid, session, pass, total }
}

describe('createIdleSession', () => {
  it('pays foreground time in whole milliseconds, carrying fractions', () => {
    const { session, pass, paid, total } = setup()
    session.start()
    for (let frame = 0; frame < 60; frame++) {
      pass(16.6)
      session.tick()
    }
    expect(total()).toBe(996)
    expect(paid.every(([, mode]) => mode === 'foreground')).toBe(true)
    expect(session.watermark()).toBe(1_000_000 + 996)
  })

  it('pays time away once on return, capped at a day', () => {
    const { clocks, session, paid, total } = setup()
    session.start()
    session.pause()
    clocks.wallNow += 49 * HOUR
    expect(session.resume()).toEqual({ paidMs: 24 * HOUR, forfeitMs: 25 * HOUR })
    expect(session.resume()).toEqual({ paidMs: 0, forfeitMs: 0 })
    expect(paid).toEqual([[24 * HOUR, 'away']])
    session.pause()
    expect(session.resume()).toEqual({ paidMs: 0, forfeitMs: 0 })
    expect(total()).toBe(24 * HOUR)
  })

  it('pays the time since the save on a cold start', () => {
    const { session, paid } = setup(5_000_000)
    expect(session.start(5_000_000 - 90_000)).toEqual({ paidMs: 90_000, forfeitMs: 0 })
    expect(paid).toEqual([[90_000, 'away']])
  })

  it('pays nothing for a clock set back, until it passes the watermark again', () => {
    const { clocks, session, total, pass } = setup()
    session.start()
    pass(10_000)
    session.pause()
    clocks.wallNow -= HOUR
    session.resume()
    expect(total()).toBe(10_000)
    session.pause()
    clocks.wallNow += HOUR + 5000
    session.resume()
    expect(total()).toBe(15_000)
  })

  it('never pays the same stretch by both clocks', () => {
    const { clocks, session, total, pass } = setup()
    session.start()
    pass(60_000)
    session.tick()
    session.pause()
    clocks.wallNow += 30_000
    session.resume()
    pass(5000)
    session.pause()
    expect(total()).toBe(95_000)
    expect(session.watermark()).toBe(clocks.wallNow)
  })

  it('pays foreground time up to the moment it is paused, and nothing while paused', () => {
    const { clocks, session, total, pass } = setup()
    session.start()
    pass(2500)
    session.pause()
    session.pause()
    clocks.steadyNow += 10_000
    expect(session.tick()).toBe(0)
    expect(total()).toBe(2500)
    expect(session.running()).toBe(false)
  })
})
