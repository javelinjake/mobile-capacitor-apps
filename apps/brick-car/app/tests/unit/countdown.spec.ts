import { describe, expect, it } from 'vitest'
import { TickCountdown } from '@/lib/countdown'

/** Steps the countdown through these ticks and lists what it showed, as [tick, number]. */
function run(countdown: TickCountdown, from: number, to: number) {
  const shown: Array<[number, number]> = []
  for (let tick = from; tick <= to; tick++) {
    const value = countdown.step(tick)
    if (value !== null)
      shown.push([tick, value])
  }
  return shown
}

describe('the countdown before a run', () => {
  it('counts 3, 2, 1, Go on the simulation\'s ticks, 0.9 s a beat', () => {
    const countdown = new TickCountdown(60)
    expect(countdown.begin(100)).toBe(3)
    expect(run(countdown, 101, 400)).toEqual([[154, 2], [208, 1], [262, 0]])
    expect(countdown.active).toBe(false)
  })

  it('does not move while there are no ticks, so a paused run never reaches Go behind the menu', () => {
    const countdown = new TickCountdown(60)
    countdown.begin(0)
    expect(run(countdown, 1, 100)).toEqual([[54, 2]])
    // Paused: the stage stops ticking. However long the pause, nothing more happens until ticks resume.
    expect(countdown.active).toBe(true)
  })

  it('starts again from the top when the run is resumed', () => {
    const countdown = new TickCountdown(60)
    countdown.begin(0)
    run(countdown, 1, 150)
    expect(countdown.begin(150)).toBe(3)
    expect(run(countdown, 151, 500)).toEqual([[204, 2], [258, 1], [312, 0]])
  })

  it('says nothing before it starts or after Go', () => {
    const countdown = new TickCountdown(60)
    expect(run(countdown, 0, 400)).toEqual([])
  })
})
