import type { Direction, Screen } from '@ld/little-fixing-core'
import type { Box } from '@/lib/layout'
import type { Size } from '@/lib/prefs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Pair } from '@/features/buttons/Pair'
import { WalkPad } from '@/features/buttons/WalkPad'
import { haptics } from '@/lib/feedback'
import { drawnAt, layoutFor, PAD, PAIR, quietCorners } from '@/lib/layout'
import { scaleOf, SIZES } from '@/lib/prefs'
import { FingerEvent } from './finger-event'

const NONE = { top: 0, bottom: 0, left: 0, right: 0 }
const screens: [string, Screen][] = [
  ['a small phone', { width: 667, height: 375, density: 2, safe: NONE }],
  ['an iPhone', { width: 844, height: 390, density: 3, safe: { top: 0, bottom: 21, left: 47, right: 47 } }],
  ['a large phone with its camera on one side', { width: 932, height: 430, density: 3, safe: { ...NONE, left: 60 } }],
  ['a tablet', { width: 1180, height: 820, density: 2, safe: { ...NONE, top: 24, bottom: 20 } }],
]
/** Every size, with A and B on either side. */
const choices = SIZES.flatMap(size => [false, true].map(isSwapped => ({ size, isSwapped })))

interface Placed { buttons: Box, corner: Box, isOnTheLeft: boolean }

/** Both sets of buttons and the corners they lie in, in points on the screen, placed as the page places them. */
function placedOn({ width, height, ...phone }: Screen, size: Size, isSwapped: boolean): { walk: Placed, press: Placed } {
  const layout = layoutFor({ width, height, ...phone })
  const { edge } = layout
  const drawn = drawnAt(layout, scaleOf(size, 'sideways'))
  const quiet = quietCorners(layout, scaleOf(size, 'sideways'), isSwapped)
  const place = (across: number, box: Box, isOnTheLeft: boolean): Placed => {
    const left = isOnTheLeft ? edge.left : width - edge.right - across * drawn
    const top = height - edge.bottom - PAD * drawn
    const buttons = { left, top, width: across * drawn, height: PAD * drawn }
    return { isOnTheLeft, buttons, corner: { left: left + box.left * drawn, top: top + box.top * drawn, width: box.width * drawn, height: box.height * drawn } }
  }
  return { walk: place(PAD, quiet.walk, !isSwapped), press: place(PAIR, quiet.press, isSwapped) }
}

const isIn = ({ left, top, width, height }: Box, x: number, y: number) => x > left && x < left + width && y > top && y < top + height
const rightOf = ({ left, width }: Box) => left + width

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
    const half: Screen = { width: 360, height: 386, density: 3, safe: { ...NONE, top: 28 } }

    // 2. Do one thing: place them
    const { walk, press } = placedOn(half, 'medium', false)

    // 3. Check: one ends where the other starts, so neither lies over the other's buttons
    expect(rightOf(walk.corner)).toBeCloseTo(press.corner.left, 6)
    expect(rightOf(walk.corner)).toBeGreaterThanOrEqual(rightOf(walk.buttons) - 0.001)
    expect(press.corner.left).toBeLessThanOrEqual(press.buttons.left + 0.001)
  })
})

/** Where each thing is drawn on the page, for a test page that draws nothing. The pad is 162 across from 100, 100. */
const PLACES = { pad: new DOMRect(100, 100, PAD, PAD), A: new DOMRect(676, 264, 98, 98), B: new DOMRect(600, 200, 66, 66) }
const ANY = { left: 0, top: 0, width: 0, height: 0 }

describe('a thumb that just misses', () => {
  beforeEach(() => {
    vi.stubGlobal('PointerEvent', FingerEvent)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(PAD)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(PAD)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return PLACES[this.textContent as 'A' | 'B'] ?? PLACES.pad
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

  function pair() {
    const pressed: string[] = []
    render(<Pair isSwapped={false} isGlass quiet={ANY} hint={null} onA={() => pressed.push('A')} onB={() => pressed.push('B')} />)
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

  it('a shows A going down, until it lifts', () => {
    // 1. Set up: A and B
    pair()
    const isDown = () => screen.getByRole('button', { name: 'A' }).dataset.held !== undefined

    // 2. Do one thing: come down 10 points under A, and lift
    const seen = [isDown()]
    land(725, 372)
    seen.push(isDown())
    lift()
    seen.push(isDown())

    // 3. Check: up, down, up
    expect(seen).toEqual([false, true, false])
  })
})
