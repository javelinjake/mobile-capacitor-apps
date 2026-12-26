import type { Direction } from '@ld/little-fixing-core'
import type { Box } from '@/lib/layout'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Pair } from '@/features/buttons/Pair'
import { WalkPad } from '@/features/buttons/WalkPad'
import { haptics } from '@/lib/feedback'
import { PAD } from '@/lib/layout'
import { FingerEvent } from './finger-event'
import { choices, half, isIn, NONE, placedOn, rightOf, screens } from './sideways'

describe('the quiet corners', () => {
  it.each(screens)('go from 32 points inside each set of buttons out to the edges of %s', (_, phone) => {
    // 1. Set up: this phone on its side, with every size of button, and A and B on either side

    // 2. Do one thing: ask how far each corner goes past its buttons on the inner side and the top, and how far short of the screen it stops
    const gaps = choices.flatMap(({ size, isSwapped }) => Object.values(placedOn(phone, size, isSwapped)).map(({ buttons, corner, isOnTheLeft }) => [
      isOnTheLeft ? rightOf(corner) - rightOf(buttons) : buttons.left - corner.left,
      buttons.top - corner.top,
      isOnTheLeft ? corner.left : phone.width - rightOf(corner),
      phone.height - corner.top - corner.height,
    ].map(Math.round)))

    // 3. Check: 32 and 32, and all the way to the side and the bottom
    expect(gaps).toHaveLength(12)
    expect(gaps.filter(gap => `${gap.map(Math.abs)}` !== '32,32,0,0')).toEqual([])
  })

  it.each(screens)('have every near miss of the arrows in them on %s, so none of them is a tap on the village', (_, phone) => {
    // 1. Set up: places 1, 10 and 31 points outside each arrow, and the middle of the pad's four empty corners
    const misses = ({ left, top, width, height }: Box) => {
      const [x, y] = [left + width / 2, top + height / 2]
      const outside = [1, 10, 31].flatMap(off => [[left - off, y], [left + width + off, y], [x, top - off], [x, top + height + off]] as const)
      const between = [1 / 6, 5 / 6].flatMap(across => [1 / 6, 5 / 6].map(down => [left + width * across, top + height * down] as const))
      return [...outside, ...between].filter(([across, down]) => across > 0 && across < phone.width && down < phone.height)
    }

    // 2. Do one thing: look for any that is not in the corner
    const loose = choices.flatMap(({ size, isSwapped }) => {
      const { buttons, corner } = placedOn(phone, size, isSwapped).walk
      return misses(buttons).filter(([x, y]) => !isIn(corner, x, y))
    })

    // 3. Check: none
    expect(loose).toEqual([])
  })

  it('leave a clear way through the middle for tapping the village', () => {
    // 1. Set up: the four sizes of screen in the plan, with nothing cut out of them
    const sizes = [[667, 375], [844, 390], [932, 430], [1180, 820]] as const

    // 2. Do one thing: measure between the two corners
    const clear = sizes.map(([width, height]) => {
      const { walk, press } = placedOn({ width, height, density: 2, safe: NONE }, 'medium', false)
      return Math.round(press.corner.left - rightOf(walk.corner))
    })

    // 3. Check: a third of the smallest, and more of the rest
    expect(clear).toEqual([219, 336, 424, 672])
  })

  it('meet half way when the two sets nearly touch, in half of a split screen', () => {
    // 1. Set up: the top half of an Android phone
    const [, screen] = half

    // 2. Do one thing: place them
    const { walk, press } = placedOn(screen, 'medium', false)

    // 3. Check: one ends where the other starts, so neither lies over the other's buttons
    expect(rightOf(walk.corner)).toBeCloseTo(press.corner.left, 6)
    expect(rightOf(walk.corner)).toBeGreaterThanOrEqual(rightOf(walk.buttons) - 0.001)
    expect(press.corner.left).toBeLessThanOrEqual(press.buttons.left + 0.001)
  })

  it.each([322, 360, 412, 568])('never lie over the other buttons, however large, on a screen %s points across', (width) => {
    // 1. Set up: a screen this wide, on its side or split in two
    const phone = { ...half[1], width, height: 320 }

    // 2. Do one thing: place both sets, at every size and on either side, and look for a corner that goes past the edge of the other set
    const over = choices.filter(({ size, isSwapped }) => {
      const { walk, press } = placedOn(phone, size, isSwapped)
      const [first, second] = isSwapped ? [press, walk] : [walk, press]
      return rightOf(first.corner) > second.buttons.left + 0.001 || second.corner.left < rightOf(first.buttons) - 0.001
    })

    // 3. Check: none
    expect(over).toEqual([])
  })
})

/** Where each thing is drawn on the page, for a test page that draws nothing. The pad is 162 across from 100, 100. */
const PLACES = { pad: new DOMRect(100, 100, PAD, PAD), A: new DOMRect(676, 264, 98, 98), B: new DOMRect(600, 200, 66, 66) }
let places = PLACES
const ANY = { left: 0, top: 0, width: 0, height: 0 }

describe('a thumb that just misses', () => {
  beforeEach(() => {
    places = { ...PLACES }
    vi.stubGlobal('PointerEvent', FingerEvent)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(PAD)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(PAD)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return places[this.textContent as 'A' | 'B'] ?? places.pad
    })
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  const land = (x: number, y: number) => fireEvent.pointerDown(screen.getByTestId('quiet'), { clientX: x, clientY: y, pointerId: 1 })
  const slide = (x: number, y: number) => fireEvent.pointerMove(screen.getByTestId('quiet'), { clientX: x, clientY: y, pointerId: 1 })
  const lift = () => fireEvent.pointerUp(screen.getByTestId('quiet'), { pointerId: 1 })

  function pad(walk: 'arrows' | 'joystick') {
    const held: (Direction | null)[] = []
    render(<WalkPad walk={walk} isGlass quiet={ANY} hold={(_, direction) => held.push(direction)} />)
    return held
  }

  function pair(onMiss?: (x: number, y: number, isNear: boolean) => boolean) {
    const pressed: string[] = []
    render(<Pair isSwapped={false} isGlass quiet={ANY} hint={null} onA={() => pressed.push('A')} onB={() => pressed.push('B')} onMiss={onMiss} />)
    return pressed
  }

  it.each(['arrows', 'joystick'] as const)('the %s walks the way it missed, and can slide to another', (walk) => {
    // 1. Set up: the pad, with the ground round it
    const held = pad(walk)

    // 2. Do one thing: come down 20 points to the right of it, slide round underneath, and lift
    land(100 + PAD + 20, 181)
    slide(181, 100 + PAD + 60)
    lift()

    // 3. Check: right, down, then nothing held
    expect(held).toEqual(['right', 'down', null])
  })

  it('the arrows ticks once as it lands, like one that hits', () => {
    // 1. Set up: the arrows, and a phone that counts its ticks
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    pad('arrows')

    // 2. Do one thing: miss an arrow by 20 points, then hit it, and slide off each time
    land(100 + PAD + 20, 181)
    slide(181, 100 + PAD + 60)
    lift()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Walk right' }), { clientX: 240, clientY: 181, pointerId: 1 })

    // 3. Check: one each
    expect(tick).toHaveBeenCalledTimes(2)
  })

  it.each([0.85, 1, 1.15])('the arrows by up to 24 points of the screen steers, when they are drawn at %s', (scale) => {
    // 1. Set up: the arrows, drawn this large
    const across = PAD * scale
    places.pad = new DOMRect(100, 100, across, across)
    const held = pad('arrows')

    // 2. Do one thing: come down 25 points to the right of them, and then 23
    const steered = [25, 23].map((off) => {
      land(100 + across + off, 100 + across / 2)
      lift()
      return held.filter(Boolean).length
    })

    // 3. Check: the first did nothing, and the second walked
    expect(steered).toEqual([0, 1])
  })

  it('the arrows by more than that does nothing, even if it slides on to one', () => {
    // 1. Set up: the arrows
    const held = pad('arrows')

    // 2. Do one thing: come down 26 points to the right, and slide on to the right arrow
    land(100 + PAD + 26, 181)
    slide(240, 181)
    lift()

    // 3. Check: nothing was ever held
    expect(held).toEqual([])
  })

  it('a or B presses the nearer one, once, as it lands', () => {
    // 1. Set up: A and B, with 40 points between them
    const pressed = pair()

    // 2. Do one thing: come down 10 points under A, then between the two, 12 points from B and 28 from A
    land(725, 372)
    lift()
    const [x, y] = [92 / Math.hypot(92, 80), 80 / Math.hypot(92, 80)]
    land(633 + 45 * x, 233 + 45 * y)
    lift()

    // 3. Check: A, then B
    expect(pressed).toEqual(['A', 'B'])
  })

  it('a by enough does nothing', () => {
    // 1. Set up: A and B
    const pressed = pair()

    // 2. Do one thing: come down 16 points under A, and half way between the two
    land(725, 378)
    land(676, 270)

    // 3. Check: neither
    expect(pressed).toEqual([])
  })

  it('a or B asks first whether it was for the village, when tapping is the only way you walk', () => {
    // 1. Set up: A and B, for somebody who chose "Just tap", with a door just under A and nothing else about
    const asked: unknown[] = []
    const pressed = pair((x, y, isNear) => {
      asked.push([x, y, isNear])
      return y === 372 || !isNear
    })

    // 2. Do one thing: come down on the door 10 points under A, then 10 points above it, and then 16 points under it
    for (const [x, y] of [[725, 372], [725, 254], [725, 378]] as const) {
      land(x, y)
      lift()
    }

    // 3. Check: each was asked about, and only the one with nothing behind it was a press of A
    expect(asked).toEqual([[725, 372, true], [725, 254, true], [725, 378, false]])
    expect(pressed).toEqual(['A'])
  })

  it('a shows A going down until it lifts, the same as one that hits', () => {
    // 1. Set up: A and B
    pair()
    const button = screen.getByRole('button', { name: 'A' })
    const isDown = () => button.dataset.held !== undefined

    // 2. Do one thing: come down 10 points under A and lift, and then on it and lift
    const seen = [isDown()]
    land(725, 372)
    seen.push(isDown())
    lift()
    seen.push(isDown())
    fireEvent.pointerDown(button, { clientX: 725, clientY: 313, pointerId: 1 })
    seen.push(isDown())
    fireEvent.pointerUp(button, { pointerId: 1 })
    seen.push(isDown())

    // 3. Check: up, then down and up, twice
    expect(seen).toEqual([false, true, false, true, false])
  })

  it('a leaves nothing held down when the phone takes the thumb away, for a call or a swipe from the edge', () => {
    // 1. Set up: a thumb just beside A, and A down
    pair()
    const button = screen.getByRole('button', { name: 'A' })
    land(725, 372)
    const before = button.dataset.held

    // 2. Do one thing: the phone says the thumb has gone, with no lift
    fireEvent.pointerCancel(screen.getByTestId('quiet'), { pointerId: 1 })

    // 3. Check: it was down, and is up again
    expect([before, button.dataset.held]).toEqual(['true', undefined])
  })
})
