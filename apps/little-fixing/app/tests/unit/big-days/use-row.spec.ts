import { longTableGame } from '@ld/little-fixing-core'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRow } from '@/features/big-days/long-table/use-row'

/** Down to the third table, and up again from there. */
const ROW = [0, -1, -2, -1, 0, 0, 0, 0]
/** The same with four rings under that one, so that it is a hill, and the marble is on the top of it. */
const RAISED = ROW.with(2, 2)

const frames: FrameRequestCallback[] = []
let now = 0

function rowOf(isCalm: boolean) {
  const stopped = vi.fn()
  const hook = renderHook(({ tops, gull }) => useRow(tops, gull, null, isCalm, { marbleStopped: stopped, jugStopped: () => {} }, false), { initialProps: { tops: ROW, gull: 2 } })
  const watch = (seconds: number) => act(() => {
    for (let frame = 0; frame < seconds * 60; frame++)
      frames.splice(0).forEach(run => run(now += 1000 / 60))
  })
  return { ...hook, stopped, watch }
}

beforeEach(() => {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(frame => frames.push(frame))
})
afterEach(() => {
  frames.length = 0
  vi.restoreAllMocks()
})

describe('the row, on the move', () => {
  it('never leaves the marble sitting on a slope with things calm, when a ring goes under it', () => {
    // 1. Set up: the marble let go at the first table, and there at once
    const row = rowOf(true)
    act(() => row.result.current.roll(0))
    const before = row.result.current.marble

    // 2. Do one thing: raise the table it is on
    row.rerender({ tops: RAISED, gull: 1 })

    // 3. Check: it was at the bottom, and it is at the bottom of what there is now
    expect(before).toBe(2)
    expect(row.result.current.marble).toBe(longTableGame.whereItStops(RAISED, 2).at)
    expect(row.result.current.marble).not.toBe(2)
  })

  it('says where the marble set off from this time, and not where it was let go to begin with', () => {
    // 1. Set up: the marble let go at the first table, and watched until it stops
    const row = rowOf(false)
    act(() => row.result.current.roll(0))
    row.watch(8)

    // 2. Do one thing: raise the table it stopped at, and watch again
    row.rerender({ tops: RAISED, gull: 1 })
    row.watch(8)

    // 3. Check: from the first table to the third, and then on from the third
    expect(row.stopped.mock.calls).toEqual([[0, 2], [2, longTableGame.whereItStops(RAISED, 2).at]])
  })

  it('has the gull hop from one head to the next, and there at once with things calm', () => {
    // 1. Set up: two of the same row, one of them calm, with him on the third
    const [lively, calm] = [rowOf(false), rowOf(true)]

    // 2. Do one thing: have him want to be on the sixth, and look at him part of the way there
    for (const row of [lively, calm])
      row.rerender({ tops: ROW, gull: 5 })
    lively.watch(0.15)
    const { along, up } = lively.result.current.gull

    // 3. Check: on his way, and off the ground. The calm one has not moved, it is only somewhere else
    expect(along).toBeGreaterThan(2)
    expect(along).toBeLessThan(5)
    expect(up).toBeGreaterThan(0)
    expect(calm.result.current.gull).toEqual({ along: 5, up: 0 })
  })
})
