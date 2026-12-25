import { describe, expect, it, vi } from 'vitest'
import { createFingers, SWIPE } from '@/features/play/fingers'

const everywhere = () => true
const nowhere = () => false

function fingers(isTapping = false) {
  const onTouch = vi.fn()
  return { onTouch, ...createFingers({ isTapping, onTouch }) }
}

describe('three fingers', () => {
  it('follows each finger by its own id', () => {
    const { onTouch, down, up } = fingers()
    down('jack', { id: 7, x: 0, y: 0, at: 10 })
    down('gun', { id: 3, x: 0, y: 0, at: 20 })
    up(7, 30)
    up(3, 40)
    expect(onTouch.mock.calls).toEqual([['jack', 'down', 10], ['gun', 'down', 20], ['jack', 'up', 30], ['gun', 'up', 40]])
  })

  it('counts two thumbs on one pad as one press, until both have gone', () => {
    const { onTouch, down, up } = fingers()
    down('jack', { id: 1, x: 0, y: 0, at: 10 })
    down('jack', { id: 2, x: 0, y: 0, at: 20 })
    up(1, 30)
    expect(onTouch.mock.calls).toEqual([['jack', 'down', 10]])
    up(2, 40)
    expect(onTouch).toHaveBeenLastCalledWith('jack', 'up', 40)
  })

  it('lets go of a pad when the thumb slides off it, once', () => {
    const { onTouch, down, move, up } = fingers()
    down('gun', { id: 1, x: 0, y: 0, at: 10 })
    move({ id: 1, x: 5, y: 5, at: 20 }, everywhere)
    expect(onTouch).toHaveBeenCalledTimes(1)
    move({ id: 1, x: 500, y: 5, at: 30 }, nowhere)
    up(1, 40)
    expect(onTouch.mock.calls).toEqual([['gun', 'down', 10], ['gun', 'up', 30]])
  })

  it('swipes the tyre whichever way the finger went, once to a touch', () => {
    const { onTouch, down, move, up } = fingers()
    down('tyre', { id: 1, x: 100, y: 100, at: 10 })
    move({ id: 1, x: 100, y: 100 - SWIPE + 1, at: 15 }, everywhere)
    expect(onTouch).not.toHaveBeenCalled()
    move({ id: 1, x: 100, y: 100 - SWIPE, at: 20 }, everywhere)
    move({ id: 1, x: 100, y: 0, at: 25 }, everywhere)
    up(1, 30)
    expect(onTouch.mock.calls).toEqual([['tyre', 'swipe', 20, { x: 0, y: -1 }]])
  })

  it('takes nothing from a tap on the tyre, or from a finger it never saw come down', () => {
    const { onTouch, down, move, up } = fingers()
    down('tyre', { id: 1, x: 100, y: 100, at: 10 })
    up(1, 20)
    move({ id: 9, x: 100, y: 100, at: 30 }, nowhere)
    up(9, 40)
    expect(onTouch).not.toHaveBeenCalled()
  })

  it('lets go of everything when the phone takes the screen away', () => {
    const { onTouch, down, hold, letGoOfEverything } = fingers()
    down('jack', { id: 1, x: 0, y: 0, at: 10 })
    hold('gun', 20)
    letGoOfEverything(30)
    expect(onTouch.mock.calls.slice(2)).toEqual([['jack', 'up', 30], ['gun', 'up', 30]])
  })
})

describe('one finger at a time', () => {
  it('holds a pad from one tap to the next, whatever the finger does in between', () => {
    const { onTouch, down, move, up } = fingers(true)
    down('jack', { id: 1, x: 0, y: 0, at: 10 })
    move({ id: 1, x: 500, y: 0, at: 15 }, nowhere)
    up(1, 20)
    down('gun', { id: 2, x: 0, y: 0, at: 30 })
    up(2, 40)
    expect(onTouch.mock.calls).toEqual([['jack', 'down', 10], ['gun', 'down', 30]])
    down('jack', { id: 3, x: 0, y: 0, at: 50 })
    expect(onTouch).toHaveBeenLastCalledWith('jack', 'up', 50)
  })

  it('takes a tap on the tyre as a swipe', () => {
    const { onTouch, down } = fingers(true)
    down('tyre', { id: 1, x: 0, y: 0, at: 10 })
    expect(onTouch).toHaveBeenCalledWith('tyre', 'swipe', 10, { x: 1, y: 0 })
  })
})
