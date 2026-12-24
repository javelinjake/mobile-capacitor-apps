import type { Wants } from '@ld/half-time-core'
import { findDay, openUp } from '@ld/half-time-core'
import { describe, expect, it } from 'vitest'
import { createPlayLoop } from '@/features/play/play-loop'

const cupFinal = findDay('cup-final')!
const MINUTE = 60_000

/** Plays a minute on a screen that draws this many times a second, changing the same things at the same moments. */
function aMinuteAt(framesASecond: number, asks: { second: number, change: Partial<Wants> }[]) {
  const loop = createPlayLoop(cupFinal, openUp(cupFinal, 'the same wind'))
  const waiting = [...asks]
  // A hair over, because sixtieths of a second do not add up to exactly a minute.
  const frames = Math.ceil(framesASecond * MINUTE / 1000) + 1
  for (let frame = 0; frame < frames; frame++) {
    loop.pass(1000 / framesASecond)
    while (waiting[0] && loop.getEvening().grid.second >= waiting[0].second)
      loop.ask(waiting.shift()!.change)
  }
  return loop.getEvening()
}

describe('keeping time', () => {
  // Without this, the game would run faster on a better phone.
  it('gives the same grid after a minute at 60 and at 120 frames a second', () => {
    const asks = [
      { second: 12, change: { gas: 8.2 } },
      { second: 40, change: { gas: 9.6, imports: 1 } },
      { second: 46, change: { hydro: true } },
      { second: 52, change: { hydro: false } },
    ]
    const slow = aMinuteAt(60, asks)
    expect(slow.grid.second).toBe(60)
    expect(aMinuteAt(120, asks)).toEqual(slow)
    expect(aMinuteAt(30, asks)).toEqual(slow)
  })

  it('plays half a second at most after a phone call', () => {
    const loop = createPlayLoop(cupFinal, openUp(cupFinal, 'wind'))
    loop.pass(10_000)
    expect(loop.getEvening().grid.second).toBe(0.5)
  })

  it('tells the screen only when something has changed', () => {
    const loop = createPlayLoop(cupFinal, openUp(cupFinal, 'wind'))
    let times = 0
    loop.subscribe(() => times++)
    loop.pass(50)
    loop.ask({ hydro: false })
    expect(times).toBe(0)
    loop.pass(50)
    loop.ask({ hydro: true })
    expect(times).toBe(2)
  })

  it('stops at the end of the day', () => {
    const loop = createPlayLoop(cupFinal, openUp(cupFinal, 'wind'))
    for (let count = 0; count < 300; count++)
      loop.pass(500)
    expect(loop.isOver()).toBe(true)
    expect(loop.getEvening().grid.second).toBe(cupFinal.seconds)
  })
})
